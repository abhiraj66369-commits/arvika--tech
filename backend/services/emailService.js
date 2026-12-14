const { v4: uuidv4 } = require('uuid');
const { Resend } = require('resend');
const PDFDocument = require('pdfkit');
const { query, getOne } = require('../db');
const { EMAIL_CATEGORIES, ensureEmailSchemaAndBackfill } = require('../db/emailMigrations');

const resend = new Resend(process.env.RESEND_API_KEY || 're_unconfigured');

const ALLOWED_STATUSES = [
  'pending',
  'sent',
  'delivered',
  'delivery_delayed',
  'failed',
  'bounced',
  'complained',
];

const STATUS_RANK = {
  pending: 1,
  sent: 2,
  delivery_delayed: 3,
  delivered: 4,
  failed: 5,
  bounced: 5,
  complained: 6,
};

const RESEND_EVENT_STATUS_MAP = {
  'email.sent': 'sent',
  'email.delivered': 'delivered',
  'email.delivery_delayed': 'delivery_delayed',
  'email.failed': 'failed',
  'email.bounced': 'bounced',
  'email.complained': 'complained',
};

function getDefaultFromEmail() {
  return process.env.EMAIL_FROM || 'noreply@mail.sajanedu.online';
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHtml(html = '') {
  if (!html) return '';
  return String(html)
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^>]*>/gi, '')
    .replace(/<form\b[^<]*(?:(?!<\/form>)<[^<]*)*<\/form>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html):[^"']*\2/gi, '$1="#"');
}

function normalizeEmailList(input) {
  if (!input) return [];
  let items = [];
  if (Array.isArray(input)) {
    items = input;
  } else if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        items = Array.isArray(parsed) ? parsed : [trimmed];
      } catch {
        items = trimmed.split(/[,;\n]+/);
      }
    } else {
      items = trimmed.split(/[,;\n]+/);
    }
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const raw = typeof item === 'string' ? item : item?.email || '';
    const clean = raw.trim().toLowerCase();
    if (clean && emailRegex.test(clean) && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

function normalizeCategory(category) {
  if (category && EMAIL_CATEGORIES.includes(category)) return category;
  return 'General Email';
}

function renderEmailTemplate({
  body = '',
  senderName = 'Kumar Abhinash',
  toName = '',
  category = 'General Email',
  fromEmail = getDefaultFromEmail(),
}) {
  const logoUrl = process.env.BRAND_LOGO_URL || 'https://arvika-tech.vercel.app/logo.png';
  const websiteUrl = process.env.BRAND_WEBSITE_URL || 'https://arvika-tech.vercel.app';
  const safeBody = escapeHtml(body).replace(/\r?\n/g, '<br/>');
  const safeSender = escapeHtml(senderName || 'Kumar Abhinash');
  const safeToName = escapeHtml(toName || '');
  const safeCategory = escapeHtml(normalizeCategory(category));
  const safeFrom = escapeHtml(fromEmail);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 8px 30px rgba(15,23,42,0.06);">
    <div style="background:linear-gradient(135deg,#b45309,#ea580c);padding:28px 32px;text-align:center;">
      <div style="margin:0 auto 10px;width:54px;height:54px;border-radius:14px;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.28);display:inline-block;overflow:hidden;vertical-align:middle;">
        <img src="${logoUrl}" alt="ARVIKA TECH" width="54" height="54" style="display:block;width:54px;height:54px;object-fit:cover;border-radius:14px;" />
      </div>
      <div style="color:#ffffff;font-size:22px;font-weight:900;letter-spacing:0.1em;font-family:Georgia,serif;">ARVIKA TECH</div>
      <div style="color:rgba(255,255,255,0.85);font-size:11px;margin-top:4px;letter-spacing:0.18em;text-transform:uppercase;">EMPOWERING BHARAT</div>
      <div style="margin-top:12px;">
        <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,0.18);color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.06em;">${safeCategory}</span>
      </div>
    </div>

    <div style="padding:32px;font-size:15px;line-height:1.75;color:#1e293b;">
      ${safeToName ? `<p style="margin:0 0 16px;color:#475569;">Hello <strong style="color:#0f172a;">${safeToName}</strong>,</p>` : ''}
      <div style="color:#1e293b;">${safeBody}</div>
    </div>

    <div style="background:#f8fafc;padding:22px 32px;border-top:1px solid #e2e8f0;text-align:center;">
      <div style="color:#0f172a;font-size:13px;font-weight:700;">${safeSender} — Founder &amp; CEO, ARVIKA Tech</div>
      <div style="color:#64748b;font-size:12px;margin-top:6px;">
        📧 ${safeFrom} &nbsp;·&nbsp; ✉️ abhiraj66369@gmail.com &nbsp;·&nbsp; 🌐 <a href="${websiteUrl}" style="color:#b45309;text-decoration:none;">arvika-tech.vercel.app</a>
      </div>
      <div style="color:#94a3b8;font-size:11px;margin-top:8px;">Built in India 🇮🇳 for the World</div>
    </div>
  </div>
</body>
</html>`;
}

async function sendAndStoreEmail({
  senderId = null,
  senderName = 'Kumar Abhinash',
  fromEmail = getDefaultFromEmail(),
  toEmail,
  toName = '',
  toUserId = null,
  cc = [],
  bcc = [],
  subject,
  body,
  htmlBody = null,
  attachments = [],
  category = 'General Email',
  idempotencyKey = null,
  sourceType = 'ceo_compose',
  sourceId = null,
  parentEmailId = null,
  isSensitive = false,
}) {
  await ensureEmailSchemaAndBackfill();

  const cleanTo = String(toEmail || '').trim();
  const cleanSubject = String(subject || '').trim();
  const cleanBody = String(body || '');
  if (!cleanTo || !cleanSubject || !cleanBody.trim()) {
    const err = new Error('toEmail, subject, and body are required');
    err.statusCode = 400;
    throw err;
  }

  const cleanIdempotency = idempotencyKey ? String(idempotencyKey).trim().slice(0, 128) : null;
  if (cleanIdempotency) {
    const existing = await getOne(`SELECT * FROM emails WHERE idempotency_key = $1 LIMIT 1`, [cleanIdempotency]);
    if (existing) {
      return { email: existing, duplicate: true };
    }
  }

  const ccList = normalizeEmailList(cc);
  const bccList = normalizeEmailList(bcc);
  const finalFrom = String(fromEmail || getDefaultFromEmail()).trim();
  const finalCategory = normalizeCategory(category);
  const finalHtml = sanitizeHtml(
    htmlBody ||
      renderEmailTemplate({
        body: cleanBody,
        senderName,
        toName,
        subject: cleanSubject,
        category: finalCategory,
        fromEmail: finalFrom,
      })
  );

  const storedAttachments = (attachments || []).map((a) => ({
    url: a.url || a.path || '',
    name: a.name || a.filename || 'attachment',
    type: a.type || a.mimetype || 'application/octet-stream',
    size: Number(a.size || 0),
    publicId: a.publicId || a.filenameId || null,
  }));

  const emailId = uuidv4();

  // Create permanent DB record BEFORE attempting provider send
  let record;
  try {
    record = await getOne(
      `INSERT INTO emails (
         id, sender_id, sender_name, from_email, to_email, to_name, to_user_id,
         cc_emails, bcc_emails, subject, body, html_body, attachments,
         category, status, is_sensitive, source_type, source_id, parent_email_id,
         idempotency_key, is_legacy, provider, created_at, updated_at
       )
       VALUES (
         $1, $2, $3, $4, $5, $6, $7,
         $8::jsonb, $9::jsonb, $10, $11, $12, $13::jsonb,
         $14, 'pending', $15, $16, $17, $18,
         $19, false, 'resend', NOW(), NOW()
       )
       RETURNING *`,
      [
        emailId,
        senderId || null,
        senderName || 'Kumar Abhinash',
        finalFrom,
        cleanTo,
        toName || '',
        toUserId || null,
        JSON.stringify(ccList),
        JSON.stringify(bccList),
        cleanSubject,
        cleanBody,
        finalHtml,
        JSON.stringify(storedAttachments),
        finalCategory,
        Boolean(isSensitive),
        sourceType || 'ceo_compose',
        sourceId || null,
        parentEmailId || null,
        cleanIdempotency,
      ]
    );
  } catch (dbErr) {
    if (cleanIdempotency && dbErr.code === '23505') {
      const existing = await getOne(`SELECT * FROM emails WHERE idempotency_key = $1 LIMIT 1`, [cleanIdempotency]);
      if (existing) return { email: existing, duplicate: true };
    }
    throw dbErr;
  }

  // Attempt provider send via Resend
  try {
    if (!process.env.RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY is not configured');
    }

    const resendPayload = {
      from: `ARVIKA Tech <${finalFrom}>`,
      to: [cleanTo],
      subject: cleanSubject,
      html: finalHtml,
      text: cleanBody,
    };

    if (ccList.length) resendPayload.cc = ccList;
    if (bccList.length) resendPayload.bcc = bccList;

    const resendAttachments = storedAttachments
      .filter((a) => a.url)
      .map((a) => ({ filename: a.name, path: a.url }));
    if (resendAttachments.length) resendPayload.attachments = resendAttachments;

    const { data: resendData, error: resendError } = await resend.emails.send(
      resendPayload,
      cleanIdempotency ? { idempotencyKey: cleanIdempotency } : undefined
    );

    if (resendError) {
      throw new Error(resendError.message || 'Resend email failed');
    }

    const resendId = resendData?.id || null;
    // Note: API acceptance means 'sent', NOT 'delivered' — 'delivered' arrives via verified Resend webhook.
    const updated = await getOne(
      `UPDATE emails
       SET status = 'sent',
           resend_id = $1,
           sent_at = NOW(),
           last_event_type = 'email.sent',
           last_event_at = NOW(),
           error_message = NULL,
           updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [resendId, record.id]
    );

    await query(
      `INSERT INTO email_events (id, email_id, resend_id, svix_id, event_type, payload, occurred_at)
       VALUES ($1, $2, $3, NULL, 'email.api_accepted', $4::jsonb, NOW())`,
      [uuidv4(), record.id, resendId, JSON.stringify({ resendId, from: finalFrom, to: cleanTo })]
    );

    return { email: updated, duplicate: false };
  } catch (sendErr) {
    const failed = await getOne(
      `UPDATE emails
       SET status = 'failed',
           error_message = $1,
           last_event_type = 'email.send_error',
           last_event_at = NOW(),
           updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [sendErr.message || 'Send failed', record.id]
    );

    await query(
      `INSERT INTO email_events (id, email_id, resend_id, svix_id, event_type, payload, occurred_at)
       VALUES ($1, $2, NULL, NULL, 'email.send_error', $3::jsonb, NOW())`,
      [uuidv4(), record.id, JSON.stringify({ error: sendErr.message })]
    );

    sendErr.email = failed;
    throw sendErr;
  }
}

async function verifyAndProcessResendWebhook({ rawBody, headers }) {
  await ensureEmailSchemaAndBackfill();

  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!webhookSecret) {
    const err = new Error('RESEND_WEBHOOK_SECRET is not configured');
    err.statusCode = 503;
    throw err;
  }

  const svixId = headers['svix-id'];
  const svixTimestamp = headers['svix-timestamp'];
  const svixSignature = headers['svix-signature'];

  if (!svixId || !svixTimestamp || !svixSignature || !rawBody) {
    const err = new Error('Missing Resend webhook signature headers or payload');
    err.statusCode = 400;
    throw err;
  }

  let event;
  try {
    event = resend.webhooks.verify({
      payload: rawBody,
      headers: {
        id: svixId,
        timestamp: svixTimestamp,
        signature: svixSignature,
      },
      webhookSecret,
    });
  } catch (verifyErr) {
    const err = new Error(`Invalid webhook signature: ${verifyErr.message}`);
    err.statusCode = 401;
    throw err;
  }

  const eventType = event?.type;
  const resendEmailId = event?.data?.email_id || null;
  const occurredAt = event?.created_at ? new Date(event.created_at) : new Date();

  const targetEmail = resendEmailId
    ? await getOne(`SELECT * FROM emails WHERE resend_id = $1 LIMIT 1`, [resendEmailId])
    : null;

  // Deduplicate webhook delivery by svix_id
  const insertedEvent = await getOne(
    `INSERT INTO email_events (id, email_id, resend_id, svix_id, event_type, payload, occurred_at)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
     ON CONFLICT (svix_id) DO NOTHING
     RETURNING *`,
    [
      uuidv4(),
      targetEmail?.id || null,
      resendEmailId,
      svixId,
      eventType || 'unknown',
      JSON.stringify(event || {}),
      occurredAt,
    ]
  );

  if (!insertedEvent) {
    return { received: true, duplicate: true, eventType };
  }

  const mappedStatus = RESEND_EVENT_STATUS_MAP[eventType];
  if (targetEmail && mappedStatus) {
    const currentRank = STATUS_RANK[targetEmail.status] || 0;
    const nextRank = STATUS_RANK[mappedStatus] || 0;
    const shouldUpdateStatus =
      nextRank >= currentRank ||
      ['failed', 'bounced', 'complained'].includes(mappedStatus);

    const errReason =
      event?.data?.bounce?.message ||
      event?.data?.failed?.reason ||
      event?.data?.reason ||
      (mappedStatus === 'bounced' ? 'Email bounced by recipient server' : null) ||
      (mappedStatus === 'complained' ? 'Recipient marked email as spam/complaint' : null) ||
      (mappedStatus === 'failed' ? 'Delivery failed' : null) ||
      (mappedStatus === 'delivery_delayed' ? 'Delivery temporarily delayed' : null);

    await query(
      `UPDATE emails
       SET status = CASE WHEN $1 THEN $2 ELSE status END,
           delivered_at = CASE WHEN $2 = 'delivered' THEN COALESCE(delivered_at, $3) ELSE delivered_at END,
           sent_at = CASE WHEN $2 = 'sent' THEN COALESCE(sent_at, $3) ELSE sent_at END,
           error_message = CASE WHEN $4::text IS NOT NULL THEN $4 ELSE error_message END,
           last_event_type = $5,
           last_event_at = $3,
           updated_at = NOW()
       WHERE id = $6`,
      [
        shouldUpdateStatus,
        mappedStatus,
        occurredAt,
        ['failed', 'bounced', 'complained', 'delivery_delayed'].includes(mappedStatus) ? errReason : null,
        eventType,
        targetEmail.id,
      ]
    );
  }

  return {
    received: true,
    duplicate: false,
    eventType,
    emailId: targetEmail?.id || null,
    status: mappedStatus || null,
  };
}

function buildEmlContent(email) {
  const boundary = `----=_ArvikaPart_${String(email.id || uuidv4()).replace(/[^a-zA-Z0-9]/g, '')}`;
  const fromEmail = email.from_email || getDefaultFromEmail();
  const senderName = (email.sender_name || 'ARVIKA Tech').replace(/"/g, '\\"');
  const toName = (email.to_name || '').replace(/"/g, '\\"');
  const toHeader = toName ? `"${toName}" <${email.to_email}>` : `<${email.to_email}>`;
  const ccList = Array.isArray(email.cc_emails) ? email.cc_emails : [];
  const sentDate = new Date(email.sent_at || email.created_at || Date.now()).toUTCString();
  const messageId = email.resend_id
    ? `<${email.resend_id}@mail.sajanedu.online>`
    : `<${email.id}@mail.sajanedu.online>`;

  const plainBody = email.body || '';
  const htmlBody =
    email.html_body ||
    `<html><body><pre style="font-family:sans-serif;white-space:pre-wrap;">${escapeHtml(plainBody)}</pre></body></html>`;

  const attachments = Array.isArray(email.attachments) ? email.attachments : [];
  const attachText = attachments.length
    ? `\r\n\r\n--- Stored Attachments ---\r\n${attachments.map((a) => `- ${a.name || 'file'}: ${a.url || ''}`).join('\r\n')}`
    : '';

  const lines = [
    `From: "${senderName}" <${fromEmail}>`,
    `To: ${toHeader}`,
  ];
  if (ccList.length) {
    lines.push(`Cc: ${ccList.join(', ')}`);
  }
  lines.push(
    `Subject: ${String(email.subject || '(No Subject)').replace(/[\r\n]+/g, ' ')}`,
    `Date: ${sentDate}`,
    `Message-ID: ${messageId}`,
    `X-Arvika-Email-ID: ${email.id}`,
    `X-Arvika-Category: ${email.category || 'General Email'}`,
    `X-Arvika-Status: ${email.status || 'sent'}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    ``,
    `--${boundary}`,
    `Content-Type: text/plain; charset="UTF-8"`,
    `Content-Transfer-Encoding: 8bit`,
    ``,
    `${plainBody}${attachText}`,
    ``,
    `--${boundary}`,
    `Content-Type: text/html; charset="UTF-8"`,
    `Content-Transfer-Encoding: 8bit`,
    ``,
    htmlBody,
    ``,
    `--${boundary}--`,
    ``
  );

  return lines.join('\r\n');
}

function buildEmailPdfBuffer(email) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 48, size: 'A4' });
      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header bar
      doc.rect(0, 0, doc.page.width, 84).fill('#b45309');
      doc.fillColor('#ffffff').fontSize(20).font('Helvetica-Bold').text('ARVIKA TECH', 48, 24);
      doc.fontSize(9).font('Helvetica').text('EMPOWERING BHARAT  |  OFFICIAL EMAIL RECORD', 48, 50);

      doc.moveDown(2.2);
      doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text(email.subject || '(No Subject)', 48, 106);

      doc.moveDown(0.8);
      const metaY = doc.y;
      doc.fontSize(9.5).font('Helvetica');

      const ccList = Array.isArray(email.cc_emails) ? email.cc_emails : [];
      const bccList = Array.isArray(email.bcc_emails) ? email.bcc_emails : [];
      const metaRows = [
        ['From:', `${email.sender_name || 'ARVIKA Tech'} <${email.from_email || getDefaultFromEmail()}>`],
        ['To:', `${email.to_name ? email.to_name + ' ' : ''}<${email.to_email}>`],
        ...(ccList.length ? [['CC:', ccList.join(', ')]] : []),
        ...(bccList.length ? [['BCC:', bccList.join(', ')]] : []),
        ['Category:', email.category || 'General Email'],
        ['Status:', String(email.status || 'sent').toUpperCase()],
        ['Sent At:', new Date(email.sent_at || email.created_at).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'medium' })],
        ['Resend ID:', email.resend_id || 'N/A (Legacy / Pre-tracking record)'],
      ];

      let y = metaY;
      for (const [label, val] of metaRows) {
        doc.font('Helvetica-Bold').fillColor('#64748b').text(label, 48, y, { width: 80 });
        doc.font('Helvetica').fillColor('#0f172a').text(String(val || '—'), 132, y, { width: doc.page.width - 180 });
        y = Math.max(doc.y + 4, y + 16);
      }

      doc.moveTo(48, y + 6).lineTo(doc.page.width - 48, y + 6).strokeColor('#cbd5e1').stroke();

      doc.fontSize(11).font('Helvetica').fillColor('#1e293b').text(
        email.body || '(Original email body unavailable)',
        48,
        y + 20,
        { width: doc.page.width - 96, lineGap: 4 }
      );

      const attachments = Array.isArray(email.attachments) ? email.attachments : [];
      if (attachments.length) {
        doc.moveDown(1.5);
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#b45309').text(`Attachments (${attachments.length}):`);
        doc.moveDown(0.3);
        doc.fontSize(9).font('Helvetica').fillColor('#334155');
        for (const att of attachments) {
          doc.text(`• ${att.name || 'Attachment'} (${att.type || 'file'}) — ${att.url || ''}`);
        }
      }

      doc.moveDown(2);
      doc.fontSize(8.5).fillColor('#94a3b8').text(
        `Archived permanently in ARVIKA Tech CEO Dashboard · Email ID: ${email.id}`,
        48,
        doc.y,
        { align: 'center', width: doc.page.width - 96 }
      );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  EMAIL_CATEGORIES,
  ALLOWED_STATUSES,
  getDefaultFromEmail,
  escapeHtml,
  sanitizeHtml,
  normalizeEmailList,
  normalizeCategory,
  renderEmailTemplate,
  sendAndStoreEmail,
  verifyAndProcessResendWebhook,
  buildEmlContent,
  buildEmailPdfBuffer,
};

