const express = require('express');
const router = express.Router();
const { v4: uuidv4, validate: isUuid } = require('uuid');
const { query, getOne, getMany } = require('../db');
const { auth, isCEO } = require('../middleware/auth');
const { uploadEmailAttach } = require('../config/cloudinary');
const { ensureEmailSchemaAndBackfill } = require('../db/emailMigrations');
const {
  EMAIL_CATEGORIES,
  ALLOWED_STATUSES,
  sanitizeHtml,
  sendAndStoreEmail,
  verifyAndProcessResendWebhook,
  buildEmlContent,
  buildEmailPdfBuffer,
} = require('../services/emailService');

const NON_SENSITIVE_CLAUSE = `COALESCE(is_sensitive, false) = false AND COALESCE(category, '') NOT IN ('OTP', 'Password Reset', 'Security Token')`;

async function getEmailStats() {
  const row = await getOne(`
    SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE status = 'sent')::int AS sent,
      COUNT(*) FILTER (WHERE status = 'delivered')::int AS delivered,
      COUNT(*) FILTER (WHERE status = 'failed')::int AS failed,
      COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
      COUNT(*) FILTER (WHERE status = 'bounced')::int AS bounced,
      COUNT(*) FILTER (WHERE status = 'delivery_delayed')::int AS delivery_delayed,
      COUNT(*) FILTER (WHERE status = 'complained')::int AS complained
    FROM emails
    WHERE ${NON_SENSITIVE_CLAUSE}
  `);
  return row || {
    total: 0,
    sent: 0,
    delivered: 0,
    failed: 0,
    pending: 0,
    bounced: 0,
    delivery_delayed: 0,
    complained: 0,
  };
}

function formatEmailSummary(row) {
  const attachments = Array.isArray(row.attachments) ? row.attachments : [];
  const plainBody = String(row.body || '');
  const cleanPreview = plainBody.replace(/\s+/g, ' ').trim();
  return {
    ...row,
    attachments,
    cc_emails: Array.isArray(row.cc_emails) ? row.cc_emails : [],
    bcc_emails: Array.isArray(row.bcc_emails) ? row.bcc_emails : [],
    attachment_count: attachments.length,
    has_attachments: attachments.length > 0,
    preview: cleanPreview ? (cleanPreview.length > 140 ? `${cleanPreview.slice(0, 140)}…` : cleanPreview) : '',
    has_html_snapshot: Boolean(row.html_body),
    html_body: undefined, // keep list payload fast; full HTML is fetched in GET /:id
  };
}

// ── RESEND WEBHOOK (verified by Svix signature, no JWT auth) ──
async function webhookHandler(req, res) {
  try {
    const rawBody = req.rawBody || (typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {}));
    const result = await verifyAndProcessResendWebhook({
      rawBody,
      headers: req.headers,
    });
    res.status(200).json(result);
  } catch (err) {
    console.error('Resend webhook error:', err.message);
    res.status(err.statusCode || 400).json({ error: err.message });
  }
}

router.post('/webhook', webhookHandler);

// ── SEND EMAIL (CEO only) ──
router.post('/send', auth, isCEO, uploadEmailAttach.array('attachments', 10), async (req, res) => {
  try {
    const {
      toEmail,
      toName,
      toUserId,
      cc,
      bcc,
      subject,
      body,
      category,
      idempotencyKey,
    } = req.body;

    if (!toEmail || !subject || !body) {
      return res.status(400).json({ error: 'toEmail, subject, and body are required' });
    }

    const attachments = (req.files || []).map((f) => ({
      url: f.path,
      name: f.originalname,
      type: f.mimetype,
      size: f.size,
      publicId: f.filename || null,
    }));

    const result = await sendAndStoreEmail({
      senderId: req.user.id,
      senderName: req.user.name,
      toEmail,
      toName: toName || '',
      toUserId: toUserId || null,
      cc,
      bcc,
      subject,
      body,
      attachments,
      category: category || 'General Email',
      idempotencyKey: idempotencyKey || null,
      sourceType: 'ceo_compose',
    });

    res.json({
      success: true,
      duplicate: result.duplicate,
      email: {
        ...result.email,
        html_body: sanitizeHtml(result.email.html_body || ''),
      },
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({
      error: err.message,
      email: err.email || null,
    });
  }
});

// ── GET EMAIL HISTORY WITH SERVER-SIDE SEARCH, FILTERS, SORT & PAGINATION ──
router.get('/history', auth, isCEO, async (req, res) => {
  try {
    await ensureEmailSchemaAndBackfill();

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const offset = (page - 1) * limit;

    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || 'all').trim().toLowerCase();
    const category = String(req.query.category || 'all').trim();
    const dateFrom = String(req.query.dateFrom || '').trim();
    const dateTo = String(req.query.dateTo || '').trim();
    const sort = String(req.query.sort || 'latest').toLowerCase() === 'oldest' ? 'ASC' : 'DESC';

    const where = [NON_SENSITIVE_CLAUSE];
    const params = [];
    let idx = 1;

    if (search) {
      where.push(`(
        COALESCE(to_name, '') ILIKE $${idx} OR
        COALESCE(to_email, '') ILIKE $${idx} OR
        COALESCE(from_email, '') ILIKE $${idx} OR
        COALESCE(sender_name, '') ILIKE $${idx} OR
        COALESCE(subject, '') ILIKE $${idx} OR
        COALESCE(body, '') ILIKE $${idx} OR
        COALESCE(resend_id, '') ILIKE $${idx}
      )`);
      params.push(`%${search}%`);
      idx++;
    }

    if (status && status !== 'all' && ALLOWED_STATUSES.includes(status)) {
      where.push(`status = $${idx}`);
      params.push(status);
      idx++;
    }

    if (category && category !== 'all') {
      where.push(`category = $${idx}`);
      params.push(category);
      idx++;
    }

    if (dateFrom) {
      where.push(`COALESCE(sent_at, created_at) >= $${idx}::date`);
      params.push(dateFrom);
      idx++;
    }

    if (dateTo) {
      where.push(`COALESCE(sent_at, created_at) < ($${idx}::date + INTERVAL '1 day')`);
      params.push(dateTo);
      idx++;
    }

    const whereSql = where.join(' AND ');

    const [countRow, rows, stats] = await Promise.all([
      getOne(`SELECT COUNT(*)::int AS total FROM emails WHERE ${whereSql}`, params),
      getMany(
        `SELECT *
         FROM emails
         WHERE ${whereSql}
         ORDER BY COALESCE(sent_at, created_at) ${sort}, created_at ${sort}
         LIMIT $${idx} OFFSET $${idx + 1}`,
        [...params, limit, offset]
      ),
      getEmailStats(),
    ]);

    const total = countRow?.total || 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    res.json({
      emails: rows.map(formatEmailSummary),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
      stats,
      categories: EMAIL_CATEGORIES,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET EMAIL ANALYTICS STATS ──
router.get('/stats', auth, isCEO, async (req, res) => {
  try {
    await ensureEmailSchemaAndBackfill();
    const [stats, byCategory] = await Promise.all([
      getEmailStats(),
      getMany(`
        SELECT COALESCE(category, 'General Email') AS category, COUNT(*)::int AS count
        FROM emails
        WHERE ${NON_SENSITIVE_CLAUSE}
        GROUP BY COALESCE(category, 'General Email')
        ORDER BY count DESC
      `),
    ]);
    res.json({ stats, byCategory, categories: EMAIL_CATEGORIES });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET CATEGORIES ──
router.get('/categories', auth, isCEO, (req, res) => {
  res.json(EMAIL_CATEGORIES);
});

// ── GET CONTACTS (users with email) ──
router.get('/contacts', auth, isCEO, async (req, res) => {
  try {
    const rows = await getMany(
      `SELECT id, name, email, role, designation FROM users WHERE active = true ORDER BY name`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DOWNLOAD ORIGINAL .EML ──
router.get('/:id/eml', auth, isCEO, async (req, res) => {
  try {
    await ensureEmailSchemaAndBackfill();
    if (!isUuid(req.params.id)) return res.status(404).json({ error: 'Email not found' });

    const email = await getOne(
      `SELECT * FROM emails WHERE id = $1 AND ${NON_SENSITIVE_CLAUSE}`,
      [req.params.id]
    );
    if (!email) return res.status(404).json({ error: 'Email not found' });

    const eml = buildEmlContent(email);
    const safeSlug = String(email.subject || 'email')
      .replace(/[^a-z0-9-_]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'email';

    res.setHeader('Content-Type', 'message/rfc822; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="arvika-${safeSlug}-${email.id.slice(0, 8)}.eml"`);
    res.send(eml);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DOWNLOAD EMAIL AS PDF ──
router.get('/:id/pdf', auth, isCEO, async (req, res) => {
  try {
    await ensureEmailSchemaAndBackfill();
    if (!isUuid(req.params.id)) return res.status(404).json({ error: 'Email not found' });

    const email = await getOne(
      `SELECT * FROM emails WHERE id = $1 AND ${NON_SENSITIVE_CLAUSE}`,
      [req.params.id]
    );
    if (!email) return res.status(404).json({ error: 'Email not found' });

    const pdfBuffer = await buildEmailPdfBuffer(email);
    const safeSlug = String(email.subject || 'email')
      .replace(/[^a-z0-9-_]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'email';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="arvika-${safeSlug}-${email.id.slice(0, 8)}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── RESEND EXISTING EMAIL (creates a new record, preserves original) ──
router.post('/:id/resend', auth, isCEO, async (req, res) => {
  try {
    await ensureEmailSchemaAndBackfill();
    if (!isUuid(req.params.id)) return res.status(404).json({ error: 'Email not found' });

    const original = await getOne(
      `SELECT * FROM emails WHERE id = $1 AND ${NON_SENSITIVE_CLAUSE}`,
      [req.params.id]
    );
    if (!original) return res.status(404).json({ error: 'Original email not found' });
    if (!original.body || !original.body.trim()) {
      return res.status(400).json({ error: 'Original email body is unavailable and cannot be resent' });
    }

    const { idempotencyKey } = req.body || {};
    const result = await sendAndStoreEmail({
      senderId: req.user.id,
      senderName: req.user.name,
      toEmail: original.to_email,
      toName: original.to_name || '',
      toUserId: original.to_user_id || null,
      cc: Array.isArray(original.cc_emails) ? original.cc_emails : [],
      bcc: Array.isArray(original.bcc_emails) ? original.bcc_emails : [],
      subject: original.subject,
      body: original.body,
      htmlBody: original.html_body || null,
      attachments: Array.isArray(original.attachments) ? original.attachments : [],
      category: original.category || 'General Email',
      idempotencyKey: idempotencyKey || `resend-${original.id}-${uuidv4()}`,
      sourceType: 'resend',
      parentEmailId: original.id,
    });

    res.json({
      success: true,
      duplicate: result.duplicate,
      email: {
        ...result.email,
        html_body: sanitizeHtml(result.email.html_body || ''),
      },
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({
      error: err.message,
      email: err.email || null,
    });
  }
});

// ── GET INDIVIDUAL EMAIL DETAILS ──
router.get('/:id', auth, isCEO, async (req, res) => {
  try {
    await ensureEmailSchemaAndBackfill();
    if (!isUuid(req.params.id)) return res.status(404).json({ error: 'Email not found' });

    const email = await getOne(
      `SELECT * FROM emails WHERE id = $1 AND ${NON_SENSITIVE_CLAUSE}`,
      [req.params.id]
    );
    if (!email) return res.status(404).json({ error: 'Email not found' });

    const events = await getMany(
      `SELECT id, event_type, resend_id, occurred_at, created_at, payload
       FROM email_events
       WHERE email_id = $1
       ORDER BY COALESCE(occurred_at, created_at) ASC, created_at ASC`,
      [email.id]
    );

    res.json({
      ...email,
      attachments: Array.isArray(email.attachments) ? email.attachments : [],
      cc_emails: Array.isArray(email.cc_emails) ? email.cc_emails : [],
      bcc_emails: Array.isArray(email.bcc_emails) ? email.bcc_emails : [],
      html_body: email.html_body ? sanitizeHtml(email.html_body) : null,
      has_html_snapshot: Boolean(email.html_body),
      events,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE EMAIL FROM HISTORY (CEO only) ──
router.delete('/:id', auth, isCEO, async (req, res) => {
  try {
    if (!isUuid(req.params.id)) return res.status(404).json({ error: 'Email not found' });
    const deleted = await getOne(`DELETE FROM emails WHERE id = $1 RETURNING id`, [req.params.id]);
    if (!deleted) return res.status(404).json({ error: 'Email not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.webhookHandler = webhookHandler;
module.exports = router;
