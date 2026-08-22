const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { query, getOne, getMany } = require('../db');
const { auth, isCEO } = require('../middleware/auth');
const { uploadDeliverable } = require('../config/cloudinary');
const nodemailer = require('nodemailer');

// ── EMAIL TRANSPORTER ──
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

async function sendEmail(to, subject, html) {
  if (!process.env.EMAIL_USER) return; // skip if not configured
  try {
    await transporter.sendMail({ from: `"ARVIKA Tech" <${process.env.EMAIL_USER}>`, to, subject, html });
  } catch(err) { console.error('Email error:', err.message); }
}

// ── DELIVERABLES ──
router.post('/deliverables', auth, uploadDeliverable.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const { projectId, note } = req.body;
    if (!projectId) return res.status(400).json({ error: 'projectId required' });
    const fileUrl = req.file.path;
    const fileType = req.file.mimetype.startsWith('video/') ? 'video' : req.file.mimetype === 'application/pdf' ? 'pdf' : 'image';
    const row = await getOne(
      `INSERT INTO deliverables (id,project_id,uploaded_by,uploader_name,file_url,file_name,file_type,file_size,note,approval_status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'PENDING') RETURNING *`,
      [uuidv4(), projectId, req.user.id, req.user.name, fileUrl, req.file.originalname||'file', fileType, req.file.size||0, note||'']
    );
    const ceo = await getOne(`SELECT id FROM users WHERE role='CEO' LIMIT 1`);
    if (ceo) {
      const proj = await getOne(`SELECT title FROM projects WHERE id=$1`, [projectId]);
      await query(`INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'deliverable',$3,$4)`,
        [uuidv4(), ceo.id, `New Deliverable: ${proj?.title||'Project'}`, `Uploaded by ${req.user.name}`]);
    }
    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

router.get('/deliverables/:projectId', auth, async (req, res) => {
  try {
    const rows = await getMany(`SELECT * FROM deliverables WHERE project_id=$1 ORDER BY created_at DESC`, [req.params.projectId]);
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

router.patch('/deliverables/:id', auth, isCEO, async (req, res) => {
  try {
    const { approvalStatus, ceoNote } = req.body;
    const row = await getOne(`UPDATE deliverables SET approval_status=$1, ceo_note=$2 WHERE id=$3 RETURNING *`, [approvalStatus, ceoNote||'', req.params.id]);
    if (!row) return res.status(404).json({ error: 'Not found' });
    await query(`INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'deliverable',$3,$4)`,
      [uuidv4(), row.uploaded_by, 'Deliverable Review', `Your deliverable has been ${approvalStatus} by CEO`]);
    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// ── NOTIFICATIONS ──
router.get('/notifications', auth, async (req, res) => {
  try {
    const rows = await getMany(`SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50`, [req.user.id]);
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

router.patch('/notifications/:id/read', auth, async (req, res) => {
  try {
    await query(`UPDATE notifications SET read=true WHERE id=$1 AND user_id=$2`, [req.params.id, req.user.id]);
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

router.patch('/notifications/read-all', auth, async (req, res) => {
  try {
    await query(`UPDATE notifications SET read=true WHERE user_id=$1`, [req.user.id]);
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// ── INQUIRIES ──
router.post('/inquiry', async (req, res) => {
  try {
    const { name, email, phone, company, service, budget, message, source } = req.body;
    if (!name || !phone || !message) return res.status(400).json({ error: 'name, phone & message required' });
    const row = await getOne(
      `INSERT INTO inquiries (id,name,email,phone,company,service,budget,message,source,status,read)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'NEW',false) RETURNING *`,
      [uuidv4(), name, email||'', phone, company||'', service||'', budget||'', message, source||'website']
    );
    const ceo = await getOne(`SELECT id FROM users WHERE role='CEO' LIMIT 1`);
    if (ceo) {
      await query(`INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'inquiry',$3,$4)`,
        [uuidv4(), ceo.id, `📩 New Inquiry: ${name}`, `${service||'General'} | ${phone}`]);
    }
    res.json({ success: true, id: row.id });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET ALL INQUIRIES — CEO + TEAM access
router.get('/inquiries', auth, async (req, res) => {
  try {
    if (!['CEO','TEAM','HR'].includes(req.user.role)) return res.status(403).json({ error: 'Not authorized' });
    const rows = await getMany(`
      SELECT i.*, 
        COALESCE(json_agg(ir ORDER BY ir.created_at ASC) FILTER (WHERE ir.id IS NOT NULL), '[]') as replies
      FROM inquiries i
      LEFT JOIN inquiry_replies ir ON ir.inquiry_id = i.id
      GROUP BY i.id
      ORDER BY i.created_at DESC LIMIT 200
    `);
    res.json(rows);
  } catch(err) { 
    // Table might not exist yet, return empty
    res.json([]);
  }
});

// UPDATE INQUIRY STATUS / READ / NOTES
router.patch('/inquiries/:id', auth, async (req, res) => {
  try {
    if (!['CEO','TEAM','HR'].includes(req.user.role)) return res.status(403).json({ error: 'Not authorized' });
    const { status, read, notes } = req.body;
    const sets = []; const vals = []; let i = 1;
    if (status !== undefined) { sets.push(`status=$${i++}`); vals.push(status); }
    if (read !== undefined) { sets.push(`read=$${i++}`); vals.push(read); }
    if (notes !== undefined) { sets.push(`notes=$${i++}`); vals.push(notes); }
    if (!sets.length) return res.status(400).json({ error: 'Nothing to update' });
    vals.push(req.params.id);
    const row = await getOne(`UPDATE inquiries SET ${sets.join(',')} WHERE id=$${i} RETURNING *`, vals);
    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// REPLY TO INQUIRY — sends email + stores in DB
router.post('/inquiries/:id/reply', auth, async (req, res) => {
  try {
    if (!['CEO','TEAM','HR'].includes(req.user.role)) return res.status(403).json({ error: 'Not authorized' });
    const { message } = req.body;
    if (!message?.trim()) return res.status(400).json({ error: 'Message required' });

    // Get inquiry
    const inq = await getOne(`SELECT * FROM inquiries WHERE id=$1`, [req.params.id]);
    if (!inq) return res.status(404).json({ error: 'Inquiry not found' });

    // Store reply
    const reply = await getOne(
      `INSERT INTO inquiry_replies (id,inquiry_id,sender_id,sender_name,sender_role,message)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [uuidv4(), req.params.id, req.user.id, req.user.name, req.user.role, message.trim()]
    );

    // Update inquiry status
    await query(`UPDATE inquiries SET status='REPLIED', read=true WHERE id=$1`, [req.params.id]);

    // Send email if client has email
    if (inq.email) {
      const html = `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0">
          <div style="background:linear-gradient(135deg,#b45309,#ea580c);padding:24px;text-align:center">
            <h1 style="color:#fff;margin:0;font-size:1.3rem">ARVIKA Tech</h1>
            <p style="color:rgba(255,255,255,0.8);margin:6px 0 0;font-size:0.85rem">Reply to your inquiry</p>
          </div>
          <div style="padding:28px">
            <p style="color:#475569;font-size:0.85rem;margin-bottom:6px">Hello <strong>${inq.name}</strong>,</p>
            <p style="color:#475569;font-size:0.85rem;margin-bottom:20px">Thank you for reaching out. Here is our response to your inquiry:</p>
            <div style="background:#f8fafc;border-left:4px solid #f59e0b;padding:16px;border-radius:8px;margin-bottom:20px">
              <p style="color:#0f172a;font-size:0.9rem;margin:0;line-height:1.7">${message.trim().replace(/\n/g,'<br>')}</p>
            </div>
            <p style="color:#94a3b8;font-size:0.78rem">Replied by: <strong style="color:#475569">${req.user.name}</strong> (${req.user.role === 'CEO' ? 'Founder & CEO' : req.user.role})</p>
            <p style="color:#94a3b8;font-size:0.78rem">Your original inquiry: "${inq.message?.slice(0,100)}${inq.message?.length>100?'...':''}"</p>
          </div>
          <div style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;text-align:center">
            <p style="color:#94a3b8;font-size:0.75rem;margin:0">ARVIKA Tech · abhiraj66369@gmail.com</p>
            <p style="color:#94a3b8;font-size:0.75rem;margin:4px 0 0">Built in India 🇮🇳 for the World</p>
          </div>
        </div>
      `;
      await sendEmail(inq.email, `Re: Your Inquiry — ${inq.service || 'ARVIKA Tech'}`, html);
    }

    res.json({ success: true, reply });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// ── REVENUE SUMMARY ──
router.get('/revenue', auth, isCEO, async (req, res) => {
  try {
    const [revRow, projRow] = await Promise.all([
      getOne(`SELECT COALESCE(SUM(CASE WHEN p.status='DONE' THEN p.budget ELSE 0 END),0) as revenue FROM projects p`),
      getOne(`SELECT COUNT(*) FILTER(WHERE status='PENDING') as pending, COUNT(*) FILTER(WHERE status='IN_PROGRESS') as in_progress, COUNT(*) FILTER(WHERE status='DONE') as done, COUNT(*) as total FROM projects`)
    ]);
    const salRow = await getOne(`SELECT COALESCE(SUM(amount),0) as total FROM salary_records`);
    const totalRevenue = Number(revRow.revenue);
    const totalSalaryPaid = Number(salRow.total);
    res.json({
      totalRevenue, totalSalaryPaid, profit: totalRevenue - totalSalaryPaid,
      projectStats: { total: Number(projRow.total), pending: Number(projRow.pending), inProgress: Number(projRow.in_progress), done: Number(projRow.done) }
    });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
