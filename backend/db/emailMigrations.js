if (!process.env.DATABASE_URL) {
  require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
}
const { query, getOne, getMany } = require('./index');

const EMAIL_CATEGORIES = [
  'Client Communication',
  'Payment Request',
  'Payment Confirmation',
  'Invoice',
  'Project Proposal',
  'Project Update',
  'Business Communication',
  'Welcome Email',
  'General Email',
];

function classifyHistoricalEmail(subject = '', body = '', sourceType = 'ceo_compose') {
  if (sourceType === 'inquiry_reply') return 'Client Communication';
  const text = `${subject}\n${body}`.toLowerCase();

  if (/payment\s*(received|confirmation)|confirmation\s*of\s*payment|successfully\s*received\s*(your\s*)?payment/.test(text)) {
    return 'Payment Confirmation';
  }
  if (/payment\s*(request|reminder|pending|details)|advance\s*payment|release\s*of.*payment|pending\s*payment/.test(text)) {
    return 'Payment Request';
  }
  if (/\binvoice\b|tax\s*invoice|billing\s*statement/.test(text)) {
    return 'Invoice';
  }
  if (/\bproposal\b|\bquotation\b|\bagreement\b|\bcontract\b/.test(text)) {
    return 'Project Proposal';
  }
  if (/login\s*credentials|login\s*details|dashboard\s*access|portal\s*account|welcome\s*to\s*arvika/.test(text)) {
    return 'Welcome Email';
  }
  if (/kickoff|phase\s*\d|delivery|load\s*testing|progress|milestone|project\s*update|website\s*deliver/.test(text)) {
    return 'Project Update';
  }
  if (/work\s*status|meeting|follow\s*up|greetings|hello|hi\b/.test(text)) {
    return 'Business Communication';
  }
  return 'General Email';
}

let migrationPromise = null;

async function ensureEmailSchemaAndBackfill() {
  if (migrationPromise) return migrationPromise;

  migrationPromise = (async () => {
    const defaultFrom = process.env.EMAIL_FROM || 'noreply@mail.sajanedu.online';
    const inquiryFrom = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@mail.sajanedu.online';

    // 1. Ensure base emails table exists (non-destructive)
    await query(`
      CREATE TABLE IF NOT EXISTS emails (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
        sender_name VARCHAR(200),
        to_email VARCHAR(200) NOT NULL,
        to_name VARCHAR(200),
        to_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        subject VARCHAR(500) NOT NULL,
        body TEXT NOT NULL,
        attachments JSONB DEFAULT '[]',
        status VARCHAR(40) DEFAULT 'pending',
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // 2. Non-destructive column additions
    const alterStatements = [
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS from_email VARCHAR(255)`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS cc_emails JSONB DEFAULT '[]'`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS bcc_emails JSONB DEFAULT '[]'`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS html_body TEXT`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS category VARCHAR(80) DEFAULT 'General Email'`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS resend_id VARCHAR(255)`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS error_message TEXT`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS is_sensitive BOOLEAN DEFAULT false`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS source_type VARCHAR(50) DEFAULT 'ceo_compose'`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS source_id UUID`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS parent_email_id UUID REFERENCES emails(id) ON DELETE SET NULL`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128)`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS is_legacy BOOLEAN DEFAULT false`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS provider VARCHAR(50) DEFAULT 'resend'`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS last_event_type VARCHAR(80)`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS last_event_at TIMESTAMPTZ`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ`,
      `ALTER TABLE emails ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW()`,
      `ALTER TABLE emails ALTER COLUMN status TYPE VARCHAR(40)`,
    ];

    for (const sql of alterStatements) {
      await query(sql);
    }

    // 3. Create email_events table for Resend webhook tracking & idempotency
    await query(`
      CREATE TABLE IF NOT EXISTS email_events (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email_id UUID REFERENCES emails(id) ON DELETE CASCADE,
        resend_id VARCHAR(255),
        svix_id VARCHAR(255) UNIQUE,
        event_type VARCHAR(100) NOT NULL,
        payload JSONB DEFAULT '{}',
        occurred_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // 4. Safe indexes for fast search, filtering, deduplication, and webhooks
    const indexStatements = [
      `CREATE INDEX IF NOT EXISTS idx_emails_created_at ON emails(created_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_emails_sent_at ON emails(sent_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_emails_status ON emails(status)`,
      `CREATE INDEX IF NOT EXISTS idx_emails_category ON emails(category)`,
      `CREATE INDEX IF NOT EXISTS idx_emails_to_email ON emails(LOWER(to_email))`,
      `CREATE INDEX IF NOT EXISTS idx_emails_resend_id ON emails(resend_id) WHERE resend_id IS NOT NULL`,
      `CREATE UNIQUE INDEX IF NOT EXISTS idx_emails_idempotency_key ON emails(idempotency_key) WHERE idempotency_key IS NOT NULL`,
      `CREATE UNIQUE INDEX IF NOT EXISTS idx_emails_source_unique ON emails(source_type, source_id) WHERE source_id IS NOT NULL`,
      `CREATE INDEX IF NOT EXISTS idx_email_events_email_id ON email_events(email_id)`,
      `CREATE INDEX IF NOT EXISTS idx_email_events_resend_id ON email_events(resend_id)`,
    ];

    for (const sql of indexStatements) {
      await query(sql);
    }

    // 5. Backfill missing metadata on existing historical rows in emails (non-destructive)
    await query(
      `UPDATE emails
       SET from_email = COALESCE(NULLIF(from_email, ''), $1),
           source_type = COALESCE(NULLIF(source_type, ''), 'ceo_compose'),
           sent_at = COALESCE(sent_at, CASE WHEN status IN ('sent','delivered','delivery_delayed','bounced','complained') THEN created_at ELSE NULL END),
           updated_at = COALESCE(updated_at, created_at),
           is_legacy = CASE WHEN html_body IS NULL THEN true ELSE is_legacy END
       WHERE from_email IS NULL
          OR from_email = ''
          OR source_type IS NULL
          OR updated_at IS NULL
          OR (sent_at IS NULL AND status IN ('sent','delivered','delivery_delayed','bounced','complained'))
          OR (html_body IS NULL AND is_legacy = false)`,
      [defaultFrom]
    );

    // 6. Classify existing rows that do not yet have a category
    const uncategorized = await getMany(
      `SELECT id, subject, body, source_type FROM emails WHERE category IS NULL OR category = '' OR category = 'General Email'`
    );
    for (const row of uncategorized) {
      const cat = classifyHistoricalEmail(row.subject, row.body, row.source_type);
      if (cat !== 'General Email') {
        await query(`UPDATE emails SET category = $1 WHERE id = $2`, [cat, row.id]);
      } else {
        await query(`UPDATE emails SET category = COALESCE(NULLIF(category, ''), 'General Email') WHERE id = $1`, [row.id]);
      }
    }

    // 7. Recover historical inquiry reply emails from inquiry_replies + inquiries
    const tableCheck = await getOne(
      `SELECT to_regclass('public.inquiry_replies') AS ir_table, to_regclass('public.inquiries') AS i_table`
    );
    if (tableCheck?.ir_table && tableCheck?.i_table) {
      const legacyReplies = await getMany(`
        SELECT ir.id, ir.sender_id, ir.sender_name, ir.message, ir.created_at,
               i.name AS client_name, i.email AS client_email, i.service
        FROM inquiry_replies ir
        INNER JOIN inquiries i ON i.id = ir.inquiry_id
        WHERE TRIM(COALESCE(i.email, '')) <> ''
      `);

      for (const r of legacyReplies) {
        const subject = `Re: Your Inquiry — ${r.service || 'ARVIKA Tech'}`;
        const matchedUser = await getOne(`SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`, [r.client_email]);
        await query(
          `INSERT INTO emails (
             sender_id, sender_name, from_email, to_email, to_name, to_user_id,
             cc_emails, bcc_emails, subject, body, html_body, attachments,
             category, status, source_type, source_id, is_legacy, provider,
             sent_at, created_at, updated_at
           )
           VALUES (
             $1, $2, $3, $4, $5, $6,
             '[]'::jsonb, '[]'::jsonb, $7, $8, NULL, '[]'::jsonb,
             'Client Communication', 'sent', 'inquiry_reply', $9, true, 'nodemailer_legacy',
             $10, $10, $10
           )
           ON CONFLICT (source_type, source_id) WHERE source_id IS NOT NULL DO NOTHING`,
          [
            r.sender_id || null,
            r.sender_name || 'ARVIKA Tech',
            process.env.EMAIL_USER || inquiryFrom,
            r.client_email.trim(),
            r.client_name || '',
            matchedUser?.id || null,
            subject,
            r.message || '',
            r.id,
            r.created_at,
          ]
        );
      }
    }
  })().catch((err) => {
    migrationPromise = null;
    console.error('Email migration error:', err.message);
    throw err;
  });

  return migrationPromise;
}

if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
  const { pool } = require('./index');
  ensureEmailSchemaAndBackfill()
    .then(async () => {
      const cnt = await getOne(`SELECT COUNT(*) AS total FROM emails`);
      console.log(`✅ Email migration & historical recovery complete. Total emails: ${cnt.total}`);
    })
    .catch((err) => {
      console.error('❌ Email migration failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}

module.exports = {
  EMAIL_CATEGORIES,
  classifyHistoricalEmail,
  ensureEmailSchemaAndBackfill,
};
