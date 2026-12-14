import React, { useState, useEffect } from 'react';
import API from '../utils/api';
import toast from 'react-hot-toast';
import {
  getStatusMeta,
  CATEGORY_COLORS,
  sanitizeEmailHtml,
  buildLegacyDisplayHtml,
  formatExactDateTime,
  formatFileSize,
  printEmailRecord,
} from '../utils/emailHelpers';

export default function EmailDetailDrawer({
  emailId,
  dark,
  onClose,
  onDeleted,
  onResent,
}) {
  const [email, setEmail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('html'); // html | text | timeline
  const [expanded, setExpanded] = useState(false);
  const [showResendConfirm, setShowResendConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [resending, setResending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState('');

  const bg = dark ? '#0b0d17' : '#ffffff';
  const card = dark ? '#111424' : '#f8fafc';
  const bdr = dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.09)';
  const tx = dark ? '#f1f5f9' : '#0f172a';
  const tx2 = dark ? '#94a3b8' : '#64748b';
  const gold = dark ? '#fbbf24' : '#b45309';
  const gBg = dark ? 'rgba(251,191,36,0.08)' : 'rgba(180,83,9,0.06)';
  const gBdr = dark ? 'rgba(251,191,36,0.22)' : 'rgba(180,83,9,0.18)';

  const loadDetail = async () => {
    if (!emailId) return;
    setLoading(true);
    setError('');
    try {
      const res = await API.get(`/email/${emailId}`);
      setEmail(res.data);
      setViewMode(res.data?.body || res.data?.html_body ? 'html' : 'text');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load email details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [emailId]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (showResendConfirm) setShowResendConfirm(false);
        else if (showDeleteConfirm) setShowDeleteConfirm(false);
        else onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showResendConfirm, showDeleteConfirm, onClose]);

  const copyText = async (val, label) => {
    try {
      await navigator.clipboard.writeText(val || '');
      toast.success(`${label} copied`);
    } catch {
      toast.error('Clipboard permission denied');
    }
  };

  const downloadAuthenticatedFile = async (endpoint, filename, kind) => {
    setDownloading(kind);
    try {
      const res = await API.get(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Downloaded ${kind.toUpperCase()}`);
    } catch (err) {
      toast.error(err.response?.data?.error || `Failed to download ${kind.toUpperCase()}`);
    } finally {
      setDownloading('');
    }
  };

  const handleResend = async () => {
    if (!email) return;
    setResending(true);
    try {
      const res = await API.post(`/email/${email.id}/resend`, {
        idempotencyKey: `resend-${email.id}-${Date.now()}`,
      });
      toast.success(`Email resent to ${email.to_email} (new record created)`);
      setShowResendConfirm(false);
      onResent?.(res.data?.email);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Resend failed');
      onResent?.(err.response?.data?.email || null);
    } finally {
      setResending(false);
    }
  };

  const handleDelete = async () => {
    if (!email) return;
    setDeleting(true);
    try {
      await API.delete(`/email/${email.id}`);
      toast.success('Email record deleted');
      setShowDeleteConfirm(false);
      onDeleted?.(email.id);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete email');
    } finally {
      setDeleting(false);
    }
  };

  if (!emailId) return null;

  const statusMeta = getStatusMeta(email?.status);
  const catColor = CATEGORY_COLORS[email?.category] || '#64748b';
  const ccList = Array.isArray(email?.cc_emails) ? email.cc_emails : [];
  const bccList = Array.isArray(email?.bcc_emails) ? email.bcc_emails : [];
  const attachments = Array.isArray(email?.attachments) ? email.attachments : [];
  const events = Array.isArray(email?.events) ? email.events : [];

  const safeIframeHtml = email
    ? email.html_body
      ? sanitizeEmailHtml(email.html_body)
      : buildLegacyDisplayHtml(email)
    : '';

  const btnStyle = {
    padding: '7px 12px',
    borderRadius: 8,
    border: `1px solid ${bdr}`,
    background: card,
    color: tx,
    cursor: 'pointer',
    fontSize: '0.73rem',
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        background: 'rgba(2, 6, 23, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: expanded ? '100vw' : 'min(920px, 100vw)',
          height: '100vh',
          background: bg,
          borderLeft: `1px solid ${bdr}`,
          boxShadow: '-16px 0 48px rgba(0,0,0,0.35)',
          display: 'flex',
          flexDirection: 'column',
          animation: 'slideIn 0.22s ease-out',
        }}
      >
        {/* Top Accent Bar */}
        <div
          style={{
            height: 3,
            background: 'linear-gradient(90deg, #b45309, #ea580c, #fbbf24)',
            flexShrink: 0,
          }}
        />

        {/* Top Navigation & Actions Bar */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: `1px solid ${bdr}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            flexShrink: 0,
            background: bg,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={onClose} style={{ ...btnStyle, color: gold, borderColor: gBdr, background: gBg }}>
              ← Back to Email History
            </button>
            <button
              onClick={() => setExpanded((e) => !e)}
              title={expanded ? 'Restore drawer width' : 'Expand full screen'}
              style={btnStyle}
            >
              {expanded ? '🗗 Compact' : '⛶ Expand'}
            </button>
          </div>

          {email && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <button
                onClick={() => copyText(email.body || '', 'Email content')}
                style={btnStyle}
              >
                📋 Copy Content
              </button>
              <button
                onClick={() => copyText(email.to_email || '', 'Recipient address')}
                style={btnStyle}
              >
                📧 Copy Recipient
              </button>
              <button onClick={() => printEmailRecord(email)} style={btnStyle}>
                🖨️ Print
              </button>
              <button
                onClick={() =>
                  downloadAuthenticatedFile(
                    `/email/${email.id}/pdf`,
                    `arvika-email-${email.id.slice(0, 8)}.pdf`,
                    'pdf'
                  )
                }
                disabled={downloading === 'pdf'}
                style={btnStyle}
              >
                {downloading === 'pdf' ? '⏳ PDF...' : '📄 Download PDF'}
              </button>
              <button
                onClick={() =>
                  downloadAuthenticatedFile(
                    `/email/${email.id}/eml`,
                    `arvika-email-${email.id.slice(0, 8)}.eml`,
                    'eml'
                  )
                }
                disabled={downloading === 'eml'}
                style={btnStyle}
              >
                {downloading === 'eml' ? '⏳ .eml...' : '📥 Download .eml'}
              </button>
              <button
                onClick={() => setShowResendConfirm(true)}
                disabled={!email.body?.trim()}
                style={{
                  ...btnStyle,
                  background: 'linear-gradient(135deg,#b45309,#ea580c)',
                  color: '#fff',
                  border: 'none',
                  opacity: email.body?.trim() ? 1 : 0.5,
                }}
              >
                🔁 Resend
              </button>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                style={{
                  ...btnStyle,
                  color: '#ef4444',
                  borderColor: 'rgba(239,68,68,0.28)',
                  background: 'rgba(239,68,68,0.08)',
                }}
              >
                🗑 Delete
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '22px 24px' }}>
          {loading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  style={{
                    height: n === 3 ? 280 : 72,
                    borderRadius: 14,
                    background: card,
                    border: `1px solid ${bdr}`,
                    opacity: 0.65,
                  }}
                />
              ))}
            </div>
          )}

          {!loading && error && (
            <div
              style={{
                padding: 28,
                borderRadius: 14,
                background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.25)',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>⚠️</div>
              <div style={{ fontWeight: 700, color: '#ef4444', marginBottom: 8 }}>{error}</div>
              <button onClick={loadDetail} style={btnStyle}>
                🔄 Retry
              </button>
            </div>
          )}

          {!loading && !error && email && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Subject + Badges */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  <span
                    style={{
                      padding: '4px 11px',
                      borderRadius: 999,
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      background: statusMeta.bg,
                      color: statusMeta.color,
                      border: `1px solid ${statusMeta.border}`,
                    }}
                  >
                    {statusMeta.icon} {statusMeta.label}
                  </span>
                  <span
                    style={{
                      padding: '4px 11px',
                      borderRadius: 999,
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      background: `${catColor}18`,
                      color: catColor,
                      border: `1px solid ${catColor}35`,
                    }}
                  >
                    🏷️ {email.category || 'General Email'}
                  </span>
                  {email.source_type === 'inquiry_reply' && (
                    <span
                      style={{
                        padding: '4px 11px',
                        borderRadius: 999,
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        background: gBg,
                        color: gold,
                        border: `1px solid ${gBdr}`,
                      }}
                    >
                      📩 Recovered Inquiry Reply
                    </span>
                  )}
                  {email.parent_email_id && (
                    <span
                      style={{
                        padding: '4px 11px',
                        borderRadius: 999,
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        background: 'rgba(99,102,241,0.12)',
                        color: '#6366f1',
                        border: '1px solid rgba(99,102,241,0.3)',
                      }}
                    >
                      🔁 Resent Copy
                    </span>
                  )}
                </div>

                <h2
                  style={{
                    fontFamily: "'Cinzel', serif",
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    color: tx,
                    lineHeight: 1.35,
                    margin: 0,
                  }}
                >
                  {email.subject || '(No Subject)'}
                </h2>
              </div>

              {/* Metadata Header Card */}
              <div
                style={{
                  padding: '16px 18px',
                  borderRadius: 14,
                  background: card,
                  border: `1px solid ${bdr}`,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '10px 20px',
                  fontSize: '0.8rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.64rem', fontWeight: 700, color: tx2, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    From
                  </div>
                  <div style={{ color: tx, fontWeight: 700, marginTop: 2 }}>
                    {email.sender_name || 'ARVIKA Tech'}{' '}
                    <span style={{ color: tx2, fontWeight: 500 }}>
                      &lt;{email.from_email || 'noreply@mail.sajanedu.online'}&gt;
                    </span>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.64rem', fontWeight: 700, color: tx2, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    To
                  </div>
                  <div style={{ color: tx, fontWeight: 700, marginTop: 2 }}>
                    {email.to_name ? `${email.to_name} ` : ''}
                    <span style={{ color: gold, fontWeight: 600 }}>&lt;{email.to_email}&gt;</span>
                  </div>
                </div>

                {ccList.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.64rem', fontWeight: 700, color: tx2, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      CC
                    </div>
                    <div style={{ color: tx, marginTop: 2 }}>{ccList.join(', ')}</div>
                  </div>
                )}

                {bccList.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.64rem', fontWeight: 700, color: tx2, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      BCC
                    </div>
                    <div style={{ color: tx, marginTop: 2 }}>{bccList.join(', ')}</div>
                  </div>
                )}

                <div>
                  <div style={{ fontSize: '0.64rem', fontWeight: 700, color: tx2, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Sent Date & Exact Time
                  </div>
                  <div style={{ color: tx, marginTop: 2, fontWeight: 600 }}>
                    {formatExactDateTime(email.sent_at || email.created_at)}
                  </div>
                </div>

                {email.delivered_at && (
                  <div>
                    <div style={{ fontSize: '0.64rem', fontWeight: 700, color: tx2, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      Delivered Timestamp
                    </div>
                    <div style={{ color: '#22c55e', marginTop: 2, fontWeight: 600 }}>
                      {formatExactDateTime(email.delivered_at)}
                    </div>
                  </div>
                )}

                <div>
                  <div style={{ fontSize: '0.64rem', fontWeight: 700, color: tx2, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Resend Message ID
                  </div>
                  <div
                    style={{
                      color: email.resend_id ? tx : tx2,
                      marginTop: 2,
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '0.74rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span>{email.resend_id || 'Unavailable (pre-tracking record)'}</span>
                    {email.resend_id && (
                      <button
                        onClick={() => copyText(email.resend_id, 'Resend Message ID')}
                        style={{
                          padding: '2px 7px',
                          borderRadius: 6,
                          border: `1px solid ${bdr}`,
                          background: bg,
                          color: tx2,
                          cursor: 'pointer',
                          fontSize: '0.65rem',
                        }}
                      >
                        Copy
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.64rem', fontWeight: 700, color: tx2, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Database Record ID
                  </div>
                  <div style={{ color: tx2, marginTop: 2, fontFamily: "'JetBrains Mono', monospace", fontSize: '0.72rem' }}>
                    {email.id}
                  </div>
                </div>
              </div>

              {/* Error / Bounce Alert */}
              {email.error_message && (
                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: 12,
                    background: 'rgba(239,68,68,0.09)',
                    border: '1px solid rgba(239,68,68,0.28)',
                    color: '#ef4444',
                    fontSize: '0.8rem',
                  }}
                >
                  <strong>Delivery Diagnostic:</strong> {email.error_message}
                </div>
              )}

              {/* Legacy Snapshot Notice */}
              {!email.html_body && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: gBg,
                    border: `1px solid ${gBdr}`,
                    color: gold,
                    fontSize: '0.76rem',
                  }}
                >
                  {email.body
                    ? 'ℹ️ Legacy archive record: Raw HTML snapshot was not captured before this upgrade; showing the exact original message text stored in your database.'
                    : '⚠️ Original email body is unavailable in the database for this legacy record.'}
                </div>
              )}

              {/* Body View Mode Switcher */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[
                  ['html', '✨ Rendered Email'],
                  ['text', '📝 Original Text'],
                  ['timeline', `📡 Delivery Timeline (${events.length})`],
                ].map(([k, label]) => (
                  <button
                    key={k}
                    onClick={() => setViewMode(k)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 9,
                      border: `1px solid ${viewMode === k ? gold : bdr}`,
                      background: viewMode === k ? gBg : card,
                      color: viewMode === k ? gold : tx2,
                      cursor: 'pointer',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Sandboxed HTML Preview (scripts disabled) */}
              {viewMode === 'html' && (
                <div
                  style={{
                    borderRadius: 14,
                    border: `1px solid ${bdr}`,
                    overflow: 'hidden',
                    background: '#ffffff',
                  }}
                >
                  <iframe
                    title={`Email preview ${email.id}`}
                    sandbox="allow-popups"
                    srcDoc={safeIframeHtml}
                    style={{
                      width: '100%',
                      minHeight: 540,
                      border: 'none',
                      display: 'block',
                      background: '#ffffff',
                    }}
                  />
                </div>
              )}

              {/* Plain Text View */}
              {viewMode === 'text' && (
                <div
                  style={{
                    padding: '20px 22px',
                    borderRadius: 14,
                    background: card,
                    border: `1px solid ${bdr}`,
                    color: tx,
                    fontSize: '0.88rem',
                    lineHeight: 1.75,
                    whiteSpace: 'pre-wrap',
                    fontFamily: "'Raleway', sans-serif",
                  }}
                >
                  {email.body || 'Original email body is unavailable in database.'}
                </div>
              )}

              {/* Delivery Timeline */}
              {viewMode === 'timeline' && (
                <div
                  style={{
                    padding: '18px 20px',
                    borderRadius: 14,
                    background: card,
                    border: `1px solid ${bdr}`,
                  }}
                >
                  {events.length === 0 ? (
                    <div style={{ color: tx2, fontSize: '0.82rem' }}>
                      No provider webhook events recorded for this email yet.
                      {email.status === 'sent' &&
                        ' Status updates automatically when Resend delivers webhook events (sent → delivered / delayed / bounced).'}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {events.map((ev) => (
                        <div
                          key={ev.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 12,
                            padding: '10px 14px',
                            borderRadius: 10,
                            background: bg,
                            border: `1px solid ${bdr}`,
                            flexWrap: 'wrap',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.8rem', color: tx }}>
                              {ev.event_type}
                            </div>
                            {ev.resend_id && (
                              <div
                                style={{
                                  fontSize: '0.7rem',
                                  color: tx2,
                                  fontFamily: "'JetBrains Mono', monospace",
                                }}
                              >
                                Resend ID: {ev.resend_id}
                              </div>
                            )}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: tx2 }}>
                            {formatExactDateTime(ev.occurred_at || ev.created_at)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Attachments */}
              {attachments.length > 0 && (
                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: 14,
                    background: card,
                    border: `1px solid ${bdr}`,
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'Cinzel', serif",
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: gold,
                      marginBottom: 12,
                    }}
                  >
                    📎 Stored Attachments ({attachments.length})
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
                    {attachments.map((att, idx) => {
                      const isImage = String(att.type || '').startsWith('image/');
                      return (
                        <div
                          key={`${att.name}-${idx}`}
                          style={{
                            padding: 12,
                            borderRadius: 12,
                            background: bg,
                            border: `1px solid ${bdr}`,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                          }}
                        >
                          {isImage && att.url && (
                            <a href={att.url} target="_blank" rel="noreferrer">
                              <img
                                src={att.url}
                                alt={att.name}
                                style={{
                                  width: '100%',
                                  height: 120,
                                  objectFit: 'cover',
                                  borderRadius: 8,
                                  border: `1px solid ${bdr}`,
                                }}
                              />
                            </a>
                          )}
                          <div style={{ fontWeight: 700, fontSize: '0.78rem', color: tx, wordBreak: 'break-word' }}>
                            {att.name || `Attachment ${idx + 1}`}
                          </div>
                          <div style={{ fontSize: '0.68rem', color: tx2 }}>
                            {att.type || 'file'} {att.size ? `· ${formatFileSize(att.size)}` : ''}
                          </div>
                          {att.url && (
                            <a
                              href={att.url}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                textDecoration: 'none',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                color: gold,
                              }}
                            >
                              ↗ Open / Download
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Resend Explicit Confirmation Modal */}
      {showResendConfirm && email && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
          onClick={() => !resending && setShowResendConfirm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 460,
              background: bg,
              borderRadius: 18,
              border: `1px solid ${bdr}`,
              padding: 26,
              boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            }}
          >
            <h3 style={{ fontFamily: "'Cinzel', serif", color: gold, margin: '0 0 10px', fontSize: '1.05rem' }}>
              🔁 Confirm Resend Email
            </h3>
            <p style={{ color: tx2, fontSize: '0.83rem', lineHeight: 1.6, margin: '0 0 14px' }}>
              This will send a fresh copy via <strong>noreply@mail.sajanedu.online</strong> and create a{' '}
              <strong>new permanent email record</strong> while preserving the original record untouched.
            </p>
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: card,
                border: `1px solid ${bdr}`,
                fontSize: '0.78rem',
                color: tx,
                marginBottom: 18,
              }}
            >
              <div>
                <strong>To:</strong> {email.to_name ? `${email.to_name} ` : ''}&lt;{email.to_email}&gt;
              </div>
              <div style={{ marginTop: 4 }}>
                <strong>Subject:</strong> {email.subject}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowResendConfirm(false)}
                disabled={resending}
                style={btnStyle}
              >
                Cancel
              </button>
              <button
                onClick={handleResend}
                disabled={resending}
                style={{
                  ...btnStyle,
                  background: 'linear-gradient(135deg,#b45309,#ea580c)',
                  color: '#fff',
                  border: 'none',
                }}
              >
                {resending ? '⏳ Resending...' : '✅ Confirm & Resend'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Explicit Confirmation Modal */}
      {showDeleteConfirm && email && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
          onClick={() => !deleting && setShowDeleteConfirm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 440,
              background: bg,
              borderRadius: 18,
              border: '1px solid rgba(239,68,68,0.35)',
              padding: 26,
              boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            }}
          >
            <h3 style={{ fontFamily: "'Cinzel', serif", color: '#ef4444', margin: '0 0 10px', fontSize: '1.05rem' }}>
              🗑 Delete Email Record?
            </h3>
            <p style={{ color: tx2, fontSize: '0.83rem', lineHeight: 1.6, margin: '0 0 18px' }}>
              Are you sure you want to permanently remove <strong>"{email.subject}"</strong> sent to{' '}
              <strong>{email.to_email}</strong> from your archive? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                style={btnStyle}
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                style={{
                  ...btnStyle,
                  background: '#dc2626',
                  color: '#fff',
                  border: 'none',
                }}
              >
                {deleting ? '⏳ Deleting...' : '🗑 Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

