export const EMAIL_CATEGORIES = [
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

export const EMAIL_STATUS_META = {
  pending: {
    label: 'Pending',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.3)',
    icon: '⏳',
    description: 'Queued / waiting for provider confirmation',
  },
  sent: {
    label: 'Sent',
    color: '#3b82f6',
    bg: 'rgba(59, 130, 246, 0.12)',
    border: 'rgba(59, 130, 246, 0.3)',
    icon: '📤',
    description: 'Accepted by mail server (awaiting delivery event)',
  },
  delivered: {
    label: 'Delivered',
    color: '#22c55e',
    bg: 'rgba(34, 197, 94, 0.12)',
    border: 'rgba(34, 197, 94, 0.3)',
    icon: '✅',
    description: 'Verified delivered to recipient inbox',
  },
  delivery_delayed: {
    label: 'Delivery Delayed',
    color: '#f97316',
    bg: 'rgba(249, 115, 22, 0.12)',
    border: 'rgba(249, 115, 22, 0.3)',
    icon: '⚠️',
    description: 'Temporary delivery delay reported by recipient server',
  },
  failed: {
    label: 'Failed',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.3)',
    icon: '❌',
    description: 'Sending or delivery failed',
  },
  bounced: {
    label: 'Bounced',
    color: '#e11d48',
    bg: 'rgba(225, 29, 72, 0.12)',
    border: 'rgba(225, 29, 72, 0.3)',
    icon: '↩️',
    description: 'Rejected / bounced by recipient mail server',
  },
  complained: {
    label: 'Complained',
    color: '#a855f7',
    bg: 'rgba(168, 85, 247, 0.12)',
    border: 'rgba(168, 85, 247, 0.3)',
    icon: '🚫',
    description: 'Recipient marked message as spam',
  },
};

export function getStatusMeta(status) {
  const key = String(status || 'sent').toLowerCase();
  return EMAIL_STATUS_META[key] || {
    label: key.toUpperCase(),
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.3)',
    icon: '📧',
    description: '',
  };
}

export const CATEGORY_COLORS = {
  'Client Communication': '#3b82f6',
  'Payment Request': '#f59e0b',
  'Payment Confirmation': '#22c55e',
  Invoice: '#10b981',
  'Project Proposal': '#a855f7',
  'Project Update': '#06b6d4',
  'Business Communication': '#6366f1',
  'Welcome Email': '#ec4899',
  'General Email': '#64748b',
};

export function escapeHtmlClient(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeEmailHtml(html = '') {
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

export function formatShortDateTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatExactDateTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatFileSize(bytes) {
  const n = Number(bytes || 0);
  if (!n) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function buildLegacyDisplayHtml(email) {
  const senderName = escapeHtmlClient(email?.sender_name || 'Kumar Abhinash');
  const fromEmail = escapeHtmlClient(email?.from_email || 'noreply@mail.sajanedu.online');
  const toName = escapeHtmlClient(email?.to_name || '');
  const bodyHtml = email?.body
    ? escapeHtmlClient(email.body).replace(/\r?\n/g, '<br/>')
    : '<em style="color:#64748b;">Original email body is unavailable in database.</em>';

  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:18px;background:#f8fafc;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
    <div style="background:linear-gradient(135deg,#b45309,#ea580c);padding:22px 26px;text-align:center;">
      <div style="color:#ffffff;font-size:20px;font-weight:900;letter-spacing:0.08em;font-family:Georgia,serif;">ARVIKA TECH</div>
      <div style="color:rgba(255,255,255,0.82);font-size:11px;margin-top:4px;letter-spacing:0.15em;">EMPOWERING BHARAT</div>
    </div>
    <div style="padding:26px;font-size:14.5px;line-height:1.75;color:#1e293b;">
      ${toName ? `<div style="margin-bottom:12px;color:#475569;">Recipient: <strong>${toName}</strong></div>` : ''}
      <div>${bodyHtml}</div>
    </div>
    <div style="background:#f8fafc;padding:16px 26px;border-top:1px solid #e2e8f0;text-align:center;">
      <div style="color:#475569;font-size:12px;font-weight:700;">${senderName} — ARVIKA Tech</div>
      <div style="color:#94a3b8;font-size:11px;margin-top:4px;">From: ${fromEmail}</div>
    </div>
  </div>
</body>
</html>`;
}

export function printEmailRecord(email) {
  if (!email) return;
  const ccList = Array.isArray(email.cc_emails) ? email.cc_emails : [];
  const bccList = Array.isArray(email.bcc_emails) ? email.bcc_emails : [];
  const attachments = Array.isArray(email.attachments) ? email.attachments : [];
  const statusMeta = getStatusMeta(email.status);
  const bodySection = email.html_body
    ? sanitizeEmailHtml(email.html_body)
    : `<div style="white-space:pre-wrap;line-height:1.7;font-size:14px;color:#1e293b;">${escapeHtmlClient(
        email.body || 'Original email body is unavailable.'
      )}</div>`;

  const printHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtmlClient(email.subject || 'Email Record')}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 28px; }
    .meta { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px 20px; margin-bottom: 20px; font-size: 13px; }
    .meta-row { display: flex; gap: 12px; margin-bottom: 6px; }
    .meta-label { width: 110px; font-weight: 700; color: #64748b; flex-shrink: 0; }
    .subject { font-size: 20px; font-weight: 800; margin: 0 0 14px; color: #0f172a; }
    .body-box { border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
    .att { margin-top: 18px; font-size: 12.5px; color: #475569; }
    @media print { body { margin: 12px; } }
  </style>
</head>
<body>
  <h1 class="subject">${escapeHtmlClient(email.subject || '(No Subject)')}</h1>
  <div class="meta">
    <div class="meta-row"><span class="meta-label">From:</span><span>${escapeHtmlClient(email.sender_name || 'ARVIKA Tech')} &lt;${escapeHtmlClient(email.from_email || 'noreply@mail.sajanedu.online')}&gt;</span></div>
    <div class="meta-row"><span class="meta-label">To:</span><span>${escapeHtmlClient(email.to_name || '')} &lt;${escapeHtmlClient(email.to_email || '')}&gt;</span></div>
    ${ccList.length ? `<div class="meta-row"><span class="meta-label">CC:</span><span>${escapeHtmlClient(ccList.join(', '))}</span></div>` : ''}
    ${bccList.length ? `<div class="meta-row"><span class="meta-label">BCC:</span><span>${escapeHtmlClient(bccList.join(', '))}</span></div>` : ''}
    <div class="meta-row"><span class="meta-label">Sent At:</span><span>${escapeHtmlClient(formatExactDateTime(email.sent_at || email.created_at))}</span></div>
    <div class="meta-row"><span class="meta-label">Category:</span><span>${escapeHtmlClient(email.category || 'General Email')}</span></div>
    <div class="meta-row"><span class="meta-label">Status:</span><span>${escapeHtmlClient(statusMeta.label)}</span></div>
    <div class="meta-row"><span class="meta-label">Resend ID:</span><span>${escapeHtmlClient(email.resend_id || 'N/A (Legacy record)')}</span></div>
  </div>
  <div class="body-box">${bodySection}</div>
  ${
    attachments.length
      ? `<div class="att"><strong>Attachments (${attachments.length}):</strong><ul>${attachments
          .map((a) => `<li>${escapeHtmlClient(a.name || 'Attachment')} (${escapeHtmlClient(a.url || '')})</li>`)
          .join('')}</ul></div>`
      : ''
  }
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(printHtml);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => {
      document.body.removeChild(iframe);
    }, 1000);
  }, 250);
}

