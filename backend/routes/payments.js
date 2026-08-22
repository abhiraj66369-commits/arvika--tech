const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');
const { query, getOne, getMany } = require('../db');
const { auth, isCEO } = require('../middleware/auth');
const { uploadPaymentProof } = require('../config/cloudinary');

// ── Allowed values ──
const ALLOWED_TYPES   = ['project', 'salary', 'expense', 'milestone', 'extra', 'other'];
const ALLOWED_STATUS  = ['pending', 'paid', 'failed', 'under_review'];

// Helper: sanitize type value
const safeType   = (t) => ALLOWED_TYPES.includes(t)  ? t  : 'project';
const safeStatus = (s) => ALLOWED_STATUS.includes(s) ? s  : 'pending';

// Helper: human-readable DB error
const friendlyError = (err) => {
  const msg = err.message || '';
  if (msg.includes('payments_type_check'))   return 'Invalid payment type. Allowed: project, salary, expense, milestone, extra, other.';
  if (msg.includes('payments_status_check')) return 'Invalid payment status. Allowed: pending, paid, failed, under_review.';
  if (msg.includes('not-null'))              return 'Required field is missing.';
  if (msg.includes('foreign key'))           return 'Referenced record (client/project) not found.';
  return msg;
};

// ══════════════════════════════════════════════
// STATIC ROUTES — must come BEFORE /:id routes
// ══════════════════════════════════════════════

// GET ALL
router.get('/', auth, async (req, res) => {
  try {
    const rows = req.user.role === 'CEO'
      ? await getMany(`SELECT * FROM payments ORDER BY created_at DESC`)
      : await getMany(`SELECT * FROM payments WHERE client_id=$1 ORDER BY created_at DESC`, [req.user.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: friendlyError(err) }); }
});

// ANALYTICS SUMMARY
router.get('/analytics/summary', auth, isCEO, async (req, res) => {
  try {
    const r = await getOne(`
      SELECT
        COALESCE(SUM(CASE WHEN status='paid' AND type NOT IN ('expense','salary') THEN amount ELSE 0 END),0) as "totalRevenue",
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as "totalExpense",
        COALESCE(SUM(CASE WHEN status='pending' THEN amount ELSE 0 END),0) as pending,
        COALESCE(SUM(CASE WHEN status='paid' AND type NOT IN ('expense','salary')
          AND DATE_TRUNC('month',paid_at)=DATE_TRUNC('month',NOW()) THEN amount ELSE 0 END),0) as "monthRevenue",
        COUNT(*) as count
      FROM payments
    `);
    const salRow    = await getOne(`SELECT COALESCE(SUM(amount),0) as total FROM salary_records`);
    const salaryPaid    = Number(salRow.total || 0);
    const totalRevenue  = Number(r.totalRevenue);
    const totalExpense  = Number(r.totalExpense) + salaryPaid;
    res.json({
      totalRevenue, totalExpense,
      profit: totalRevenue - totalExpense,
      salaryPaid, pending: Number(r.pending),
      monthRevenue: Number(r.monthRevenue), count: Number(r.count)
    });
  } catch (err) { res.status(500).json({ error: friendlyError(err) }); }
});

// SUBMIT PROOF (Client uploads payment screenshot)
router.post('/submit-proof', auth, uploadPaymentProof.single('proof'), async (req, res) => {
  try {
    const { projectId, projectName, amount, milestoneLabel, milestoneName } = req.body;
    const label = milestoneLabel || milestoneName || 'Payment';

    if (!amount) return res.status(400).json({ error: 'Amount is required' });
    if (!req.file) return res.status(400).json({ error: 'Please select a payment proof image or PDF' });

    const proj = projectId
      ? await getOne(`SELECT title FROM projects WHERE id=$1`, [projectId])
      : null;

    // ✅ type = 'project' — safe value always in constraint
    // ✅ status = 'under_review' — also in constraint
    const paymentRow = await getOne(
      `INSERT INTO payments
         (id, client_id, client_name, project_id, project_name,
          amount, type, status, milestone_name, upi_id,
          proof_url, proof_name, note, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,'project','under_review',$7,'arvikatech@upi',$8,$9,$10,$11)
       RETURNING *`,
      [
        uuidv4(),
        req.user.id,
        req.user.name,
        projectId || null,
        proj?.title || projectName || '',
        Number(amount) || 0,
        label,
        req.file.path,          // Cloudinary URL
        req.file.originalname,  // original file name
        `Payment proof for: ${label}`,
        req.user.id
      ]
    );

    // Notify CEO
    const ceo = await getOne(`SELECT id FROM users WHERE role='CEO' LIMIT 1`);
    if (ceo) {
      await query(
        `INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'payment',$3,$4)`,
        [
          uuidv4(), ceo.id,
          `💳 Payment Proof: ${req.user.name}`,
          `₹${amount} for "${label}" — Please verify in Payments tab.`
        ]
      );
    }

    res.json({
      success: true,
      payment: paymentRow,
      message: 'Payment proof submitted successfully! CEO will verify shortly.',
      proofUrl: req.file.path
    });

  } catch (err) {
    console.error('submit-proof error:', err.message);
    res.status(500).json({ error: friendlyError(err) });
  }
});

// ADD PAYMENT (CEO only)
router.post('/', auth, isCEO, async (req, res) => {
  try {
    const { clientId, clientName, projectId, projectName, amount, type, status, note, upiId, reason, milestoneName } = req.body;
    if (!amount || !clientId) return res.status(400).json({ error: 'Client and amount are required' });

    const safeT = safeType(type);
    const safeS = safeStatus(status);
    const proj  = projectId ? await getOne(`SELECT title FROM projects WHERE id=$1`, [projectId]) : null;
    const pName = projectName || proj?.title || '';

    const row = await getOne(
      `INSERT INTO payments
         (id,client_id,client_name,project_id,project_name,amount,type,status,
          upi_id,note,reason,milestone_name,paid_at,created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
      [
        uuidv4(), clientId, clientName || '', projectId || null, pName,
        Number(amount), safeT, safeS,
        upiId || 'arvikatech@upi', note || '', reason || '', milestoneName || '',
        safeS === 'paid' ? new Date() : null,
        req.user.id
      ]
    );

    if (clientId) {
      await query(
        `INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'payment',$3,$4)`,
        [uuidv4(), clientId,
         safeS === 'paid' ? '✅ Payment Received' : '⏳ Payment Pending',
         `₹${amount} for: ${pName || 'General'}`]
      );
    }
    res.json(row);
  } catch (err) {
    console.error('add-payment error:', err.message);
    res.status(500).json({ error: friendlyError(err) });
  }
});

// ══════════════════════════════════════════════
// /:id ROUTES — come AFTER static routes
// ══════════════════════════════════════════════

// Upload proof for specific payment ID
router.post('/:id/proof', auth, uploadPaymentProof.single('proof'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const payment = await getOne(`SELECT * FROM payments WHERE id=$1`, [req.params.id]);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    if (payment.client_id !== req.user.id && req.user.role !== 'CEO')
      return res.status(403).json({ error: 'Not authorized' });

    const row = await getOne(
      `UPDATE payments SET proof_url=$1, proof_name=$2, status='under_review', updated_at=NOW() WHERE id=$3 RETURNING *`,
      [req.file.path, req.file.originalname, req.params.id]
    );
    const ceo = await getOne(`SELECT id FROM users WHERE role='CEO' LIMIT 1`);
    if (ceo) {
      await query(
        `INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'payment',$3,$4)`,
        [uuidv4(), ceo.id, '📤 Payment Proof Submitted',
         `${req.user.name} uploaded proof for ₹${payment.amount}`]
      );
    }
    res.json(row);
  } catch (err) { res.status(500).json({ error: friendlyError(err) }); }
});

// Verify payment proof (CEO)
router.patch('/:id/verify', auth, isCEO, async (req, res) => {
  try {
    const { action } = req.body;
    const newStatus = action === 'accept' ? 'paid' : 'failed';
    const row = await getOne(
      `UPDATE payments SET status=$1, verified_by=$2, paid_at=$3, updated_at=NOW() WHERE id=$4 RETURNING *`,
      [newStatus, req.user.id, action === 'accept' ? new Date() : null, req.params.id]
    );
    if (!row) return res.status(404).json({ error: 'Payment not found' });
    if (row.client_id) {
      await query(
        `INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'payment',$3,$4)`,
        [uuidv4(), row.client_id,
         action === 'accept' ? '✅ Payment Verified!' : '❌ Payment Rejected',
         action === 'accept'
           ? `Your payment of ₹${row.amount} has been accepted. Thank you!`
           : `Your payment proof for ₹${row.amount} was rejected. Please resubmit.`]
      );
    }
    res.json(row);
  } catch (err) { res.status(500).json({ error: friendlyError(err) }); }
});

// Update status/fields (CEO)
router.patch('/:id', auth, isCEO, async (req, res) => {
  try {
    const { status, note, upiId, amount, reason } = req.body;
    const safeS = status ? safeStatus(status) : null;
    const row = await getOne(
      `UPDATE payments SET
        status=COALESCE($1,status), note=COALESCE($2,note),
        upi_id=COALESCE($3,upi_id), amount=COALESCE($4,amount),
        reason=COALESCE($5,reason),
        paid_at=CASE WHEN $1='paid' THEN NOW() ELSE paid_at END,
        updated_at=NOW()
       WHERE id=$6 RETURNING *`,
      [safeS, note || null, upiId || null,
       amount ? Number(amount) : null, reason || null, req.params.id]
    );
    if (!row) return res.status(404).json({ error: 'Payment not found' });
    res.json(row);
  } catch (err) { res.status(500).json({ error: friendlyError(err) }); }
});

// Delete (CEO)
router.delete('/:id', auth, isCEO, async (req, res) => {
  try {
    await query(`DELETE FROM payments WHERE id=$1`, [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: friendlyError(err) }); }
});

module.exports = router;
