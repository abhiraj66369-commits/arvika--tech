import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import API from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Sidebar from '../../components/Sidebar';
import EmailDetailDrawer from '../../components/EmailDetailDrawer';
import toast from 'react-hot-toast';
import {
  EMAIL_CATEGORIES,
  CATEGORY_COLORS,
  getStatusMeta,
  formatShortDateTime,
  formatFileSize,
} from '../../utils/emailHelpers';

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `ceo-${crypto.randomUUID()}`;
  }
  return `ceo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function CEOEmail() {
  const { user } = useAuth();
  const { dark } = useTheme();
  const navigate = useNavigate();
  const { id: routeEmailId } = useParams();

  // Tabs & Drawer
  const [tab, setTab] = useState('history'); // history | compose
  const [selectedEmailId, setSelectedEmailId] = useState(routeEmailId || null);

  // History + Server-side Filters + Pagination + Stats
  const [emails, setEmails] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    sent: 0,
    delivered: 0,
    failed: 0,
    pending: 0,
    bounced: 0,
    delivery_delayed: 0,
    complained: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState('');

  // Filter controls
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortOrder, setSortOrder] = useState('latest');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);

  // Compose state
  const [contacts, setContacts] = useState([]);
  const [customEmail, setCustomEmail] = useState(false);
  const [to, setTo] = useState({ email: '', name: '', userId: '' });
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [category, setCategory] = useState('Client Communication');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [sending, setSending] = useState(false);
  const idempotencyRef = useRef(makeIdempotencyKey());

  // Responsive check for mobile cards vs desktop table
  const [isNarrow, setIsNarrow] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 960 : false
  );
  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 960);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Sync URL param -> drawer
  useEffect(() => {
    setSelectedEmailId(routeEmailId || null);
  }, [routeEmailId]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Theme tokens
  const bg = dark ? '#080912' : '#f1f5f9';
  const card = dark ? '#0f1018' : '#ffffff';
  const card2 = dark ? '#14151f' : '#f8fafc';
  const bdr = dark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.08)';
  const tx = dark ? '#f1f5f9' : '#0f172a';
  const tx2 = dark ? '#94a3b8' : '#64748b';
  const gold = dark ? '#fbbf24' : '#b45309';
  const gBg = dark ? 'rgba(251,191,36,0.08)' : 'rgba(180,83,9,0.05)';
  const gBdr = dark ? 'rgba(251,191,36,0.22)' : 'rgba(180,83,9,0.16)';
  const inp = {
    width: '100%',
    padding: '9px 12px',
    background: card2,
    border: `1.5px solid ${bdr}`,
    borderRadius: 9,
    color: tx,
    fontSize: '0.82rem',
    outline: 'none',
    fontFamily: "'Raleway', sans-serif",
    boxSizing: 'border-box',
  };

  // Load contacts once
  useEffect(() => {
    API.get('/email/contacts')
      .then((res) => setContacts(res.data || []))
      .catch(() => {});
  }, []);

  // Fetch history with server-side search, filters & pagination
  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    setHistoryError('');
    try {
      const res = await API.get('/email/history', {
        params: {
          page,
          limit,
          search: debouncedSearch || undefined,
          status: statusFilter,
          category: categoryFilter,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          sort: sortOrder,
        },
      });
      setEmails(res.data?.emails || []);
      if (res.data?.pagination) setPagination(res.data.pagination);
      if (res.data?.stats) setStats(res.data.stats);
    } catch (err) {
      setHistoryError(err.response?.data?.error || 'Failed to load email history');
    } finally {
      setLoadingHistory(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, categoryFilter, dateFrom, dateTo, sortOrder]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const openDetails = (emailId) => {
    setSelectedEmailId(emailId);
    navigate(`/ceo/email/${emailId}`);
  };

  const closeDetails = () => {
    setSelectedEmailId(null);
    navigate('/ceo/email');
  };

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setCategoryFilter('all');
    setDateFrom('');
    setDateTo('');
    setSortOrder('latest');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    Boolean(dateFrom) ||
    Boolean(dateTo) ||
    sortOrder !== 'latest';

  const send = async (e) => {
    e.preventDefault();
    if (sending) return;
    if (!to.email || !subject.trim() || !body.trim()) {
      return toast.error('Recipient email, subject, and message are required');
    }

    setSending(true);
    try {
      const fd = new FormData();
      fd.append('toEmail', to.email.trim());
      fd.append('toName', to.name || '');
      if (to.userId) fd.append('toUserId', to.userId);
      if (cc.trim()) fd.append('cc', cc.trim());
      if (bcc.trim()) fd.append('bcc', bcc.trim());
      fd.append('category', category);
      fd.append('subject', subject.trim());
      fd.append('body', body);
      fd.append('idempotencyKey', idempotencyRef.current);
      attachments.forEach((f) => fd.append('attachments', f));

      const res = await API.post('/email/send', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(
        res.data?.duplicate
          ? `Email already queued/sent to ${to.email}`
          : `Email sent to ${to.email} (saved permanently)`
      );
      setSubject('');
      setBody('');
      setCc('');
      setBcc('');
      setAttachments([]);
      setTo({ email: '', name: '', userId: '' });
      idempotencyRef.current = makeIdempotencyKey();
      setPage(1);
      setTab('history');
      loadHistory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Send failed — attempt logged in history');
      idempotencyRef.current = makeIdempotencyKey();
      loadHistory();
    } finally {
      setSending(false);
    }
  };

  const statCards = [
    { key: 'all', label: 'Total Emails', value: stats.total || 0, color: gold, icon: '📬' },
    { key: 'sent', label: 'Sent Emails', value: stats.sent || 0, color: '#3b82f6', icon: '📤' },
    { key: 'delivered', label: 'Delivered Emails', value: stats.delivered || 0, color: '#22c55e', icon: '✅' },
    { key: 'failed', label: 'Failed Emails', value: stats.failed || 0, color: '#ef4444', icon: '❌' },
    { key: 'pending', label: 'Pending Emails', value: stats.pending || 0, color: '#f59e0b', icon: '⏳' },
    { key: 'bounced', label: 'Bounced Emails', value: stats.bounced || 0, color: '#e11d48', icon: '↩️' },
  ];

  const startIdx = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endIdx = Math.min(pagination.total, pagination.page * pagination.limit);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: bg }}>
      <Sidebar />
      <div className="dash-main" style={{ overflowY: 'auto' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 22,
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div>
            <div style={{ fontFamily: "'Cinzel', serif", fontWeight: 900, fontSize: '1.5rem', color: gold }}>
              📧 Email Command Center
            </div>
            <div style={{ color: tx2, fontSize: '0.82rem', marginTop: 4, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span>Permanent email archive, delivery analytics &amp; client communications</span>
              <span
                style={{
                  padding: '2px 10px',
                  borderRadius: 999,
                  background: gBg,
                  border: `1px solid ${gBdr}`,
                  color: gold,
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  fontFamily: "'JetBrains Mono', monospace",
                }}
              >
                noreply@mail.sajanedu.online
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              onClick={loadHistory}
              style={{
                padding: '9px 14px',
                borderRadius: 10,
                background: card,
                border: `1px solid ${bdr}`,
                color: tx2,
                cursor: 'pointer',
                fontSize: '0.78rem',
                fontWeight: 700,
              }}
            >
              🔄 Refresh
            </button>

            <div
              style={{
                display: 'flex',
                gap: 5,
                background: card2,
                borderRadius: 11,
                padding: 4,
                border: `1px solid ${bdr}`,
              }}
            >
              {[
                ['history', `📋 Email History (${stats.total || 0})`],
                ['compose', '✍️ Compose Email'],
              ].map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 8,
                    border: 'none',
                    background: tab === k ? 'linear-gradient(135deg,#b45309,#ea580c)' : 'transparent',
                    color: tab === k ? '#fff' : tx2,
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.77rem',
                    transition: 'all 0.18s',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Analytics Summary Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
            gap: 14,
            marginBottom: 22,
          }}
        >
          {statCards.map((s) => {
            const active = tab === 'history' && statusFilter === s.key;
            return (
              <div
                key={s.key}
                onClick={() => {
                  setTab('history');
                  setStatusFilter(s.key);
                  setPage(1);
                }}
                style={{
                  padding: '16px 16px',
                  borderRadius: 14,
                  background: card,
                  border: `1.5px solid ${active ? s.color : bdr}`,
                  borderTop: `3px solid ${s.color}`,
                  cursor: 'pointer',
                  transition: 'all 0.18s',
                  boxShadow: active ? `0 8px 24px ${s.color}22` : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: '1.25rem' }}>{s.icon}</span>
                  {active && (
                    <span style={{ fontSize: '0.62rem', fontWeight: 700, color: s.color }}>ACTIVE</span>
                  )}
                </div>
                <div style={{ fontFamily: "'Cinzel', serif", fontWeight: 900, fontSize: '1.45rem', color: s.color }}>
                  {Number(s.value).toLocaleString('en-IN')}
                </div>
                <div
                  style={{
                    fontSize: '0.66rem',
                    color: tx2,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    marginTop: 3,
                  }}
                >
                  {s.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* ══════════════════ EMAIL HISTORY VIEW ══════════════════ */}
        {tab === 'history' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Search & Filters Toolbar */}
            <div
              style={{
                padding: 16,
                borderRadius: 16,
                background: card,
                border: `1px solid ${bdr}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isNarrow ? '1fr' : '2fr 1fr 1.1fr 0.8fr',
                  gap: 10,
                }}
              >
                <input
                  style={inp}
                  placeholder="🔍 Search recipient, email address, sender, subject, body, or Resend ID..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />

                <select
                  style={inp}
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">⏳ Pending</option>
                  <option value="sent">📤 Sent</option>
                  <option value="delivered">✅ Delivered</option>
                  <option value="delivery_delayed">⚠️ Delivery Delayed</option>
                  <option value="failed">❌ Failed</option>
                  <option value="bounced">↩️ Bounced</option>
                  <option value="complained">🚫 Complained</option>
                </select>

                <select
                  style={inp}
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All Categories</option>
                  {EMAIL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  style={inp}
                  value={sortOrder}
                  onChange={(e) => {
                    setSortOrder(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="latest">↓ Latest First</option>
                  <option value="oldest">↑ Oldest First</option>
                </select>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: 10,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.72rem', color: tx2, fontWeight: 600 }}>From:</span>
                    <input
                      type="date"
                      style={{ ...inp, width: 145, padding: '6px 10px' }}
                      value={dateFrom}
                      onChange={(e) => {
                        setDateFrom(e.target.value);
                        setPage(1);
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.72rem', color: tx2, fontWeight: 600 }}>To:</span>
                    <input
                      type="date"
                      style={{ ...inp, width: 145, padding: '6px 10px' }}
                      value={dateTo}
                      onChange={(e) => {
                        setDateTo(e.target.value);
                        setPage(1);
                      }}
                    />
                  </div>
                  {hasActiveFilters && (
                    <button
                      onClick={resetFilters}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 8,
                        border: `1px solid ${gBdr}`,
                        background: gBg,
                        color: gold,
                        cursor: 'pointer',
                        fontSize: '0.73rem',
                        fontWeight: 700,
                      }}
                    >
                      ✕ Clear Filters
                    </button>
                  )}
                </div>

                <div style={{ fontSize: '0.74rem', color: tx2 }}>
                  Showing <strong style={{ color: tx }}>{startIdx}–{endIdx}</strong> of{' '}
                  <strong style={{ color: tx }}>{pagination.total}</strong> records
                </div>
              </div>
            </div>

            {/* Error Banner */}
            {historyError && (
              <div
                style={{
                  padding: '14px 18px',
                  borderRadius: 14,
                  background: 'rgba(239,68,68,0.09)',
                  border: '1px solid rgba(239,68,68,0.28)',
                  color: '#ef4444',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>⚠️ {historyError}</span>
                <button
                  onClick={loadHistory}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 8,
                    border: '1px solid rgba(239,68,68,0.35)',
                    background: 'transparent',
                    color: '#ef4444',
                    cursor: 'pointer',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                  }}
                >
                  Retry
                </button>
              </div>
            )}

            {/* Email List Container */}
            <div style={{ borderRadius: 16, background: card, border: `1px solid ${bdr}`, overflow: 'hidden' }}>
              {loadingHistory ? (
                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      style={{
                        height: 58,
                        borderRadius: 10,
                        background: card2,
                        border: `1px solid ${bdr}`,
                        opacity: 0.65,
                      }}
                    />
                  ))}
                </div>
              ) : emails.length === 0 ? (
                <div style={{ padding: '48px 24px', textAlign: 'center' }}>
                  <div style={{ fontSize: '2.4rem', marginBottom: 10 }}>📭</div>
                  <div style={{ fontFamily: "'Cinzel', serif", fontWeight: 800, color: tx, fontSize: '1rem', marginBottom: 6 }}>
                    No Emails Found
                  </div>
                  <div style={{ color: tx2, fontSize: '0.82rem', marginBottom: 16 }}>
                    {hasActiveFilters
                      ? 'No stored emails match your current search or filter criteria.'
                      : 'No business emails have been sent yet.'}
                  </div>
                  {hasActiveFilters ? (
                    <button
                      onClick={resetFilters}
                      style={{
                        padding: '9px 18px',
                        borderRadius: 9,
                        border: `1px solid ${gBdr}`,
                        background: gBg,
                        color: gold,
                        cursor: 'pointer',
                        fontWeight: 700,
                        fontSize: '0.78rem',
                      }}
                    >
                      Reset Filters
                    </button>
                  ) : (
                    <button
                      onClick={() => setTab('compose')}
                      style={{
                        padding: '10px 20px',
                        borderRadius: 9,
                        border: 'none',
                        background: 'linear-gradient(135deg,#b45309,#ea580c)',
                        color: '#fff',
                        cursor: 'pointer',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                      }}
                    >
                      ✍️ Compose First Email
                    </button>
                  )}
                </div>
              ) : isNarrow ? (
                /* Mobile / Tablet Card View */
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {emails.map((em) => {
                    const sm = getStatusMeta(em.status);
                    const cc = CATEGORY_COLORS[em.category] || '#64748b';
                    return (
                      <div
                        key={em.id}
                        onClick={() => openDetails(em.id)}
                        style={{
                          padding: 16,
                          borderBottom: `1px solid ${bdr}`,
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 800, fontSize: '0.88rem', color: tx }}>
                              {em.to_name || em.to_email}
                            </div>
                            <div style={{ fontSize: '0.73rem', color: gold }}>{em.to_email}</div>
                            <div style={{ fontSize: '0.69rem', color: tx2, marginTop: 2 }}>
                              From: {em.from_email || 'noreply@mail.sajanedu.online'}
                            </div>
                          </div>
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: 999,
                              fontSize: '0.66rem',
                              fontWeight: 700,
                              background: sm.bg,
                              color: sm.color,
                              border: `1px solid ${sm.border}`,
                              flexShrink: 0,
                            }}
                          >
                            {sm.icon} {sm.label}
                          </span>
                        </div>

                        <div style={{ fontWeight: 700, fontSize: '0.84rem', color: tx }}>
                          {em.subject}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: tx2 }}>
                          {em.preview || 'Original email body unavailable'}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span
                              style={{
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontSize: '0.64rem',
                                fontWeight: 700,
                                background: `${cc}18`,
                                color: cc,
                              }}
                            >
                              {em.category || 'General Email'}
                            </span>
                            {em.has_attachments && (
                              <span style={{ fontSize: '0.7rem', color: '#3b82f6', fontWeight: 700 }}>
                                📎 {em.attachment_count}
                              </span>
                            )}
                            <span style={{ fontSize: '0.69rem', color: tx2 }}>
                              {formatShortDateTime(em.sent_at || em.created_at)}
                            </span>
                          </div>
                          <button
                            onClick={(ev) => {
                              ev.stopPropagation();
                              openDetails(em.id);
                            }}
                            style={{
                              padding: '5px 12px',
                              borderRadius: 8,
                              border: `1px solid ${gBdr}`,
                              background: gBg,
                              color: gold,
                              cursor: 'pointer',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                            }}
                          >
                            View Details →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Desktop Enterprise Inbox Table */
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.025)' }}>
                        {['Recipient', 'Sender', 'Subject & Preview', 'Status', 'Attachments', 'Sent Date & Time', 'Action'].map((h) => (
                          <th
                            key={h}
                            style={{
                              padding: '12px 14px',
                              textAlign: 'left',
                              fontSize: '0.64rem',
                              fontWeight: 800,
                              color: tx2,
                              letterSpacing: '0.08em',
                              textTransform: 'uppercase',
                              borderBottom: `1px solid ${bdr}`,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {emails.map((em) => {
                        const sm = getStatusMeta(em.status);
                        const cc = CATEGORY_COLORS[em.category] || '#64748b';
                        const isSelected = selectedEmailId === em.id;
                        return (
                          <tr
                            key={em.id}
                            onClick={() => openDetails(em.id)}
                            style={{
                              borderBottom: `1px solid ${bdr}`,
                              cursor: 'pointer',
                              background: isSelected ? gBg : 'transparent',
                              transition: 'background 0.14s',
                            }}
                            onMouseEnter={(e) => {
                              if (!isSelected) e.currentTarget.style.background = card2;
                            }}
                            onMouseLeave={(e) => {
                              if (!isSelected) e.currentTarget.style.background = 'transparent';
                            }}
                          >
                            {/* Recipient */}
                            <td style={{ padding: '13px 14px', maxWidth: 210, verticalAlign: 'top' }}>
                              <div
                                style={{
                                  fontWeight: 700,
                                  fontSize: '0.82rem',
                                  color: tx,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {em.to_name || '—'}
                              </div>
                              <div
                                style={{
                                  fontSize: '0.72rem',
                                  color: gold,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  marginTop: 2,
                                }}
                              >
                                {em.to_email}
                              </div>
                            </td>

                            {/* Sender */}
                            <td style={{ padding: '13px 14px', maxWidth: 190, verticalAlign: 'top' }}>
                              <div
                                style={{
                                  fontSize: '0.74rem',
                                  color: tx,
                                  fontWeight: 600,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {em.from_email || 'noreply@mail.sajanedu.online'}
                              </div>
                              <div style={{ fontSize: '0.67rem', color: tx2, marginTop: 2 }}>
                                {em.sender_name || 'ARVIKA Tech'}
                              </div>
                            </td>

                            {/* Subject + Preview + Category */}
                            <td style={{ padding: '13px 14px', maxWidth: 360, verticalAlign: 'top' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                                <span
                                  style={{
                                    padding: '2px 7px',
                                    borderRadius: 999,
                                    fontSize: '0.61rem',
                                    fontWeight: 700,
                                    background: `${cc}18`,
                                    color: cc,
                                    border: `1px solid ${cc}30`,
                                    flexShrink: 0,
                                  }}
                                >
                                  {em.category || 'General Email'}
                                </span>
                                <span
                                  style={{
                                    fontWeight: 700,
                                    fontSize: '0.83rem',
                                    color: tx,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {em.subject}
                                </span>
                              </div>
                              <div
                                style={{
                                  fontSize: '0.73rem',
                                  color: tx2,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {em.preview || 'Original email body unavailable'}
                              </div>
                            </td>

                            {/* Delivery Status */}
                            <td style={{ padding: '13px 14px', whiteSpace: 'nowrap', verticalAlign: 'top' }}>
                              <span
                                title={sm.description}
                                style={{
                                  padding: '3px 10px',
                                  borderRadius: 999,
                                  fontSize: '0.67rem',
                                  fontWeight: 700,
                                  background: sm.bg,
                                  color: sm.color,
                                  border: `1px solid ${sm.border}`,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                }}
                              >
                                {sm.icon} {sm.label}
                              </span>
                            </td>

                            {/* Attachment Indicator */}
                            <td style={{ padding: '13px 14px', whiteSpace: 'nowrap', verticalAlign: 'top' }}>
                              {em.has_attachments ? (
                                <span
                                  style={{
                                    padding: '3px 9px',
                                    borderRadius: 999,
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    background: 'rgba(59,130,246,0.12)',
                                    color: '#3b82f6',
                                    border: '1px solid rgba(59,130,246,0.28)',
                                  }}
                                >
                                  📎 {em.attachment_count}
                                </span>
                              ) : (
                                <span style={{ color: tx2, fontSize: '0.74rem' }}>—</span>
                              )}
                            </td>

                            {/* Sent Date & Time */}
                            <td style={{ padding: '13px 14px', whiteSpace: 'nowrap', verticalAlign: 'top' }}>
                              <div style={{ fontSize: '0.75rem', color: tx, fontWeight: 600 }}>
                                {formatShortDateTime(em.sent_at || em.created_at)}
                              </div>
                            </td>

                            {/* View Details */}
                            <td style={{ padding: '13px 14px', whiteSpace: 'nowrap', verticalAlign: 'top' }}>
                              <button
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  openDetails(em.id);
                                }}
                                style={{
                                  padding: '6px 12px',
                                  borderRadius: 8,
                                  border: `1px solid ${gBdr}`,
                                  background: gBg,
                                  color: gold,
                                  cursor: 'pointer',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                }}
                              >
                                View Details
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Server-Side Pagination Footer */}
              <div
                style={{
                  padding: '12px 18px',
                  borderTop: `1px solid ${bdr}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                  background: card2,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.74rem', color: tx2 }}>
                  <span>Rows per page:</span>
                  <select
                    style={{ ...inp, width: 72, padding: '4px 8px', fontSize: '0.74rem' }}
                    value={limit}
                    onChange={(e) => {
                      setLimit(Number(e.target.value));
                      setPage(1);
                    }}
                  >
                    {[10, 15, 25, 50].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={pagination.page <= 1}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      border: `1px solid ${bdr}`,
                      background: card,
                      color: pagination.page <= 1 ? tx2 : tx,
                      cursor: pagination.page <= 1 ? 'not-allowed' : 'pointer',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      opacity: pagination.page <= 1 ? 0.5 : 1,
                    }}
                  >
                    ← Prev
                  </button>

                  <span style={{ fontSize: '0.76rem', color: tx, fontWeight: 700, padding: '0 8px' }}>
                    Page {pagination.page} of {pagination.totalPages}
                  </span>

                  <button
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    disabled={pagination.page >= pagination.totalPages}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      border: `1px solid ${bdr}`,
                      background: card,
                      color: pagination.page >= pagination.totalPages ? tx2 : tx,
                      cursor: pagination.page >= pagination.totalPages ? 'not-allowed' : 'pointer',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      opacity: pagination.page >= pagination.totalPages ? 0.5 : 1,
                    }}
                  >
                    Next →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════ COMPOSE EMAIL VIEW ══════════════════ */}
        {tab === 'compose' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isNarrow ? '1fr' : '1.35fr 0.9fr',
              gap: 22,
              alignItems: 'start',
            }}
          >
            <form
              onSubmit={send}
              style={{
                padding: 26,
                borderRadius: 18,
                background: card,
                border: `1px solid ${bdr}`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
                <div style={{ fontFamily: "'Cinzel', serif", fontWeight: 700, fontSize: '0.92rem', color: gold }}>
                  ✉️ Compose Official Email
                </div>
                <div style={{ fontSize: '0.72rem', color: tx2 }}>
                  From: <strong style={{ color: tx }}>noreply@mail.sajanedu.online</strong>
                </div>
              </div>

              {/* To */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                  <div style={{ fontSize: '0.64rem', fontWeight: 700, color: tx2, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    To *
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCcBcc((s) => !s)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: gold,
                      cursor: 'pointer',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                    }}
                  >
                    {showCcBcc ? 'Hide CC / BCC' : '+ Add CC / BCC'}
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <button
                    type="button"
                    onClick={() => setCustomEmail(false)}
                    style={{
                      padding: '5px 14px',
                      borderRadius: 999,
                      border: `1.5px solid ${!customEmail ? gold : bdr}`,
                      background: !customEmail ? gBg : 'transparent',
                      color: !customEmail ? gold : tx2,
                      cursor: 'pointer',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                    }}
                  >
                    From Contacts
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomEmail(true)}
                    style={{
                      padding: '5px 14px',
                      borderRadius: 999,
                      border: `1.5px solid ${customEmail ? gold : bdr}`,
                      background: customEmail ? gBg : 'transparent',
                      color: customEmail ? gold : tx2,
                      cursor: 'pointer',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                    }}
                  >
                    Custom Email
                  </button>
                </div>

                {customEmail ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <input
                      type="email"
                      style={inp}
                      placeholder="Email address *"
                      value={to.email}
                      onChange={(e) => setTo((t) => ({ ...t, email: e.target.value }))}
                    />
                    <input
                      style={inp}
                      placeholder="Recipient name"
                      value={to.name}
                      onChange={(e) => setTo((t) => ({ ...t, name: e.target.value }))}
                    />
                  </div>
                ) : (
                  <select
                    style={inp}
                    value={to.userId}
                    onChange={(e) => {
                      const c = contacts.find((item) => item.id === e.target.value);
                      setTo({ email: c?.email || '', name: c?.name || '', userId: c?.id || '' });
                    }}
                  >
                    <option value="">-- Select contact --</option>
                    {['CLIENT', 'CEO', 'TEAM', 'HR'].map((role) => (
                      <optgroup key={role} label={role}>
                        {contacts
                          .filter((c) => c.role === role)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} — {c.email}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                )}
                {to.email && (
                  <div style={{ fontSize: '0.69rem', color: '#22c55e', marginTop: 5 }}>
                    📧 Recipient: {to.name ? `${to.name} (${to.email})` : to.email}
                  </div>
                )}
              </div>

              {/* CC / BCC */}
              {showCcBcc && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                  <div>
                    <div style={{ fontSize: '0.62rem', fontWeight: 700, color: tx2, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 5 }}>
                      CC (comma-separated)
                    </div>
                    <input
                      style={inp}
                      placeholder="cc1@example.com, cc2@example.com"
                      value={cc}
                      onChange={(e) => setCc(e.target.value)}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.62rem', fontWeight: 700, color: tx2, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 5 }}>
                      BCC (comma-separated)
                    </div>
                    <input
                      style={inp}
                      placeholder="bcc@example.com"
                      value={bcc}
                      onChange={(e) => setBcc(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* Category + Subject */}
              <div style={{ display: 'grid', gridTemplateColumns: isNarrow ? '1fr' : '220px 1fr', gap: 10, marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: '0.62rem', fontWeight: 700, color: tx2, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 5 }}>
                    Category
                  </div>
                  <select style={inp} value={category} onChange={(e) => setCategory(e.target.value)}>
                    {EMAIL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div style={{ fontSize: '0.62rem', fontWeight: 700, color: tx2, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 5 }}>
                    Subject *
                  </div>
                  <input
                    style={inp}
                    placeholder="Email subject..."
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>
              </div>

              {/* Body */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: '0.62rem', fontWeight: 700, color: tx2, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 5 }}>
                  Message *
                </div>
                <textarea
                  style={{ ...inp, minHeight: 190, resize: 'vertical', lineHeight: 1.65 }}
                  placeholder="Write your email message here...&#10;&#10;The exact rendered HTML & plain-text email will be archived permanently in your database."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </div>

              {/* Attachments */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: '0.62rem', fontWeight: 700, color: tx2, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 7 }}>
                  Attachments (optional)
                </div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '11px 14px',
                    borderRadius: 9,
                    border: `2px dashed ${attachments.length ? gold : bdr}`,
                    cursor: 'pointer',
                    background: attachments.length ? gBg : 'transparent',
                    transition: 'all 0.18s',
                  }}
                >
                  <span style={{ fontSize: '1.2rem' }}>📎</span>
                  <div>
                    <div style={{ fontSize: '0.78rem', color: attachments.length ? gold : tx2, fontWeight: 600 }}>
                      {attachments.length ? `${attachments.length} file(s) attached` : 'Attach files'}
                    </div>
                    <div style={{ fontSize: '0.63rem', color: tx2 }}>
                      Images, PDF, Word, Excel, Zip, Video, TXT — max 25MB each
                    </div>
                  </div>
                  <input
                    type="file"
                    multiple
                    accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip,.txt,video/*"
                    style={{ display: 'none' }}
                    onChange={(e) => setAttachments([...e.target.files])}
                  />
                </label>

                {attachments.length > 0 && (
                  <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {attachments.map((f, idx) => (
                      <span
                        key={`${f.name}-${idx}`}
                        style={{
                          padding: '3px 10px',
                          borderRadius: 999,
                          background: gBg,
                          border: `1px solid ${gBdr}`,
                          color: gold,
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        📎 {f.name} {f.size ? `(${formatFileSize(f.size)})` : ''}
                        <button
                          type="button"
                          onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                            fontWeight: 800,
                            padding: 0,
                          }}
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={sending || !to.email || !subject.trim() || !body.trim()}
                style={{
                  width: '100%',
                  padding: '13px',
                  borderRadius: 12,
                  background: to.email && subject.trim() && body.trim() ? 'linear-gradient(135deg,#b45309,#ea580c)' : card2,
                  color: to.email && subject.trim() && body.trim() ? '#fff' : tx2,
                  border: 'none',
                  cursor: to.email && subject.trim() && body.trim() && !sending ? 'pointer' : 'not-allowed',
                  fontFamily: "'Cinzel', serif",
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  letterSpacing: '0.06em',
                  opacity: sending ? 0.7 : 1,
                  boxShadow: to.email && subject.trim() && body.trim() ? '0 6px 20px rgba(180,83,9,0.3)' : 'none',
                }}
              >
                {sending ? '⏳ Sending & Archiving...' : '📤 Send Email'}
              </button>
            </form>

            {/* Live Branded Email Preview */}
            <div style={{ padding: 22, borderRadius: 18, background: card, border: `1px solid ${bdr}` }}>
              <div style={{ fontFamily: "'Cinzel', serif", fontWeight: 700, fontSize: '0.86rem', color: gold, marginBottom: 14 }}>
                👁 Live Email Preview
              </div>
              <div style={{ borderRadius: 12, overflow: 'hidden', border: `1px solid ${bdr}` }}>
                <div style={{ background: 'linear-gradient(135deg,#b45309,#ea580c)', padding: '18px 16px', textAlign: 'center' }}>
                  <img
                    src="/logo.png"
                    alt="ARVIKA TECH"
                    style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'cover', marginBottom: 6 }}
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                  <div style={{ color: '#fff', fontWeight: 900, fontSize: '1rem', letterSpacing: '0.08em', fontFamily: 'Georgia, serif' }}>
                    ARVIKA TECH
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.62rem', marginTop: 3, letterSpacing: '0.14em' }}>
                    EMPOWERING BHARAT
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <span style={{ padding: '2px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.18)', color: '#fff', fontSize: '0.62rem', fontWeight: 700 }}>
                      {category}
                    </span>
                  </div>
                </div>
                <div style={{ padding: 18, background: '#ffffff', color: '#1e293b' }}>
                  {to.name && (
                    <div style={{ fontSize: '0.8rem', color: '#475569', marginBottom: 10 }}>
                      Hello <strong style={{ color: '#0f172a' }}>{to.name}</strong>,
                    </div>
                  )}
                  <div style={{ fontSize: '0.8rem', color: '#1e293b', lineHeight: 1.75, whiteSpace: 'pre-wrap', minHeight: 80 }}>
                    {body || <span style={{ opacity: 0.45, fontStyle: 'italic' }}>Your message will appear here...</span>}
                  </div>
                </div>
                <div style={{ padding: '14px 16px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.74rem', color: '#0f172a', fontWeight: 700 }}>
                    {user?.name || 'Kumar Abhinash'} — Founder &amp; CEO, ARVIKA Tech
                  </div>
                  <div style={{ fontSize: '0.66rem', color: '#64748b', marginTop: 4 }}>
                    noreply@mail.sajanedu.online · abhiraj66369@gmail.com
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 9, background: gBg, border: `1px solid ${gBdr}` }}>
                <div style={{ fontSize: '0.68rem', color: gold, fontWeight: 700, marginBottom: 4 }}>
                  🛡️ Permanent Storage Guarantee
                </div>
                <div style={{ fontSize: '0.67rem', color: tx2, lineHeight: 1.6 }}>
                  Every email is saved with its exact rendered HTML, plain text, headers, and attachments in PostgreSQL before sending and updated automatically via Resend webhooks.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Gmail-Style Email Details Drawer */}
      {selectedEmailId && (
        <EmailDetailDrawer
          emailId={selectedEmailId}
          dark={dark}
          onClose={closeDetails}
          onDeleted={() => {
            closeDetails();
            loadHistory();
          }}
          onResent={(newEmail) => {
            loadHistory();
            if (newEmail?.id) openDetails(newEmail.id);
          }}
        />
      )}
    </div>
  );
}
