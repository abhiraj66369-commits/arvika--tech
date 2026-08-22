import React, { useState, useEffect, useRef } from 'react'
import Sidebar from '../../components/Sidebar'
import API from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import toast from 'react-hot-toast'

const STATUS_COLORS = {
  NEW: '#3b82f6', REPLIED: '#22c55e', CLOSED: '#94a3b8',
  IN_PROGRESS: '#f59e0b', SPAM: '#ef4444'
}

export default function TeamInquiries() {
  const { user } = useAuth()
  const { dark } = useTheme()
  const [inquiries, setInquiries] = useState([])
  const [selected, setSelected] = useState(null)
  const [reply, setReply] = useState('')
  const [notes, setNotes] = useState('')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const chatEndRef = useRef()

  const T = {
    bg: dark ? '#0a0b12' : '#f1f5f9',
    card: dark ? '#0f1018' : '#ffffff',
    card2: dark ? '#14151f' : '#f8fafc',
    border: dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)',
    text: dark ? '#f1f5f9' : '#0f172a',
    text2: dark ? '#94a3b8' : '#64748b',
    text3: dark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)',
    gold: dark ? '#fbbf24' : '#b45309',
    goldBg: dark ? 'rgba(251,191,36,0.08)' : 'rgba(180,83,9,0.05)',
    goldBorder: dark ? 'rgba(251,191,36,0.2)' : 'rgba(180,83,9,0.15)',
    inp: {
      width: '100%', padding: '9px 12px',
      background: dark ? 'rgba(255,255,255,0.05)' : '#f8fafc',
      border: `1.5px solid ${dark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`,
      borderRadius: 9, color: dark ? '#f1f5f9' : '#0f172a',
      fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box',
      fontFamily: "'Raleway',sans-serif",
    }
  }

  useEffect(() => { load() }, [])
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [selected])

  const load = async () => {
    setLoading(true)
    try {
      const r = await API.get('/inquiries')
      setInquiries(r.data)
    } catch { toast.error('Failed to load') }
    setLoading(false)
  }

  const select = async (inq) => {
    setSelected(inq)
    setNotes(inq.notes || '')
    setReply('')
    // Mark as read
    if (!inq.read) {
      try { await API.patch(`/inquiries/${inq.id}`, { read: true }); load() } catch {}
    }
  }

  const sendReply = async (e) => {
    e.preventDefault()
    if (!reply.trim() || !selected) return
    setSending(true)
    try {
      await API.post(`/inquiries/${selected.id}/reply`, { message: reply.trim() })
      toast.success(`✅ Reply sent${selected.email ? ' to ' + selected.email : ''}!`)
      setReply('')
      await load()
      // Refresh selected
      const updated = inquiries.find(i => i.id === selected.id)
      if (updated) setSelected(updated)
    } catch (e) { toast.error(e.response?.data?.error || 'Failed') }
    setSending(false)
  }

  const saveNotes = async () => {
    if (!selected) return
    try {
      await API.patch(`/inquiries/${selected.id}`, { notes })
      toast.success('Notes saved!')
      load()
    } catch { toast.error('Failed') }
  }

  const updateStatus = async (status) => {
    if (!selected) return
    try {
      await API.patch(`/inquiries/${selected.id}`, { status })
      toast.success(`Status → ${status}`)
      setSelected(prev => ({ ...prev, status }))
      load()
    } catch { toast.error('Failed') }
  }

  const filtered = inquiries.filter(i => {
    const matchFilter = filter === 'all' || i.status === filter || (filter === 'unread' && !i.read)
    const matchSearch = !search || i.name?.toLowerCase().includes(search.toLowerCase()) || i.email?.toLowerCase().includes(search.toLowerCase()) || i.phone?.includes(search) || i.service?.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  const unreadCount = inquiries.filter(i => !i.read).length

  return (
    <div style={{ display: 'flex', height: '100vh', background: T.bg, overflow: 'hidden' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', marginLeft: 220, height: '100vh', overflow: 'hidden' }}>

        {/* LEFT — Inquiry List */}
        <div style={{ width: 320, borderRight: `1px solid ${T.border}`, display: 'flex', flexDirection: 'column', background: T.card, flexShrink: 0, height: '100vh', overflow: 'hidden' }}>

          {/* Header */}
          <div style={{ padding: '16px 16px 10px', borderBottom: `1px solid ${T.border}`, flexShrink: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ fontFamily: "'Cinzel',serif", fontWeight: 900, fontSize: '0.95rem', color: T.gold }}>📩 Inquiries</div>
              {unreadCount > 0 && <span style={{ padding: '2px 9px', borderRadius: 999, background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '0.65rem', fontWeight: 700, border: '1px solid rgba(239,68,68,0.25)' }}>{unreadCount} new</span>}
            </div>
            <input placeholder="Search name, email, phone..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ ...T.inp, fontSize: '0.78rem', marginBottom: 8 }} />
            {/* Filter tabs */}
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {[['all', 'All'], ['unread', '🔴 Unread'], ['NEW', '🆕'], ['REPLIED', '✅'], ['IN_PROGRESS', '⚡'], ['CLOSED', '🔒']].map(([v, l]) => (
                <button key={v} onClick={() => setFilter(v)} style={{ padding: '3px 9px', borderRadius: 999, border: `1px solid ${filter === v ? T.gold : T.border}`, background: filter === v ? T.goldBg : 'transparent', color: filter === v ? T.gold : T.text2, cursor: 'pointer', fontSize: '0.62rem', fontWeight: 700, transition: 'all 0.15s' }}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          {/* List — scrollable */}
          <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
            {loading && <div style={{ padding: 20, textAlign: 'center', color: T.text2, fontSize: '0.8rem' }}>Loading...</div>}
            {!loading && filtered.length === 0 && <div style={{ padding: 24, textAlign: 'center', color: T.text2, fontSize: '0.8rem' }}>No inquiries found</div>}
            {filtered.map(inq => (
              <div key={inq.id} onClick={() => select(inq)}
                style={{ padding: '12px 14px', borderBottom: `1px solid ${T.border}`, cursor: 'pointer', background: selected?.id === inq.id ? (dark ? 'rgba(245,158,11,0.08)' : 'rgba(180,83,9,0.05)') : 'transparent', borderLeft: selected?.id === inq.id ? `3px solid ${T.gold}` : '3px solid transparent', transition: 'all 0.15s' }}
                onMouseEnter={e => { if (selected?.id !== inq.id) e.currentTarget.style.background = dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.025)' }}
                onMouseLeave={e => { if (selected?.id !== inq.id) e.currentTarget.style.background = 'transparent' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.83rem', color: T.text, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {!inq.read && <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#3b82f6', boxShadow: '0 0 5px #3b82f6', flexShrink: 0 }}/>}
                    {inq.name}
                  </div>
                  <span style={{ padding: '1px 7px', borderRadius: 999, fontSize: '0.58rem', fontWeight: 700, background: `${STATUS_COLORS[inq.status]||'#94a3b8'}18`, color: STATUS_COLORS[inq.status]||'#94a3b8', flexShrink: 0, border: `1px solid ${STATUS_COLORS[inq.status]||'#94a3b8'}25` }}>
                    {inq.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.7rem', color: T.text2, marginBottom: 3 }}>📞 {inq.phone}{inq.email ? ` · 📧 ${inq.email}` : ''}</div>
                {inq.service && <span style={{ fontSize: '0.62rem', color: '#3b82f6', fontWeight: 700, background: 'rgba(59,130,246,0.1)', padding: '1px 7px', borderRadius: 999, border: '1px solid rgba(59,130,246,0.2)' }}>{inq.service}</span>}
                <div style={{ fontSize: '0.68rem', color: T.text2, marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inq.message?.slice(0, 60)}{inq.message?.length > 60 ? '...' : ''}</div>
                <div style={{ fontSize: '0.6rem', color: T.text3, marginTop: 4 }}>{new Date(inq.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })}</div>
                {inq.replies?.length > 0 && <div style={{ fontSize: '0.6rem', color: '#22c55e', marginTop: 3 }}>💬 {inq.replies.length} repl{inq.replies.length === 1 ? 'y' : 'ies'}</div>}
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT — Detail + Chat */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
          {!selected ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: T.text2 }}>
              <div style={{ fontSize: '3.5rem', marginBottom: 16 }}>📩</div>
              <div style={{ fontFamily: "'Cinzel',serif", fontWeight: 700, fontSize: '1rem', color: T.text, marginBottom: 8 }}>Select an Inquiry</div>
              <div style={{ fontSize: '0.82rem' }}>Click any inquiry from the left panel</div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div style={{ padding: '14px 20px', borderBottom: `1px solid ${T.border}`, background: T.card, flexShrink: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: '1rem', color: T.text, marginBottom: 3 }}>{selected.name}</div>
                    <div style={{ fontSize: '0.74rem', color: T.text2, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      {selected.phone && <span>📞 {selected.phone}</span>}
                      {selected.email && <span>📧 {selected.email}</span>}
                      {selected.company && <span>🏢 {selected.company}</span>}
                      {selected.service && <span style={{ color: '#3b82f6', fontWeight: 700 }}>🔧 {selected.service}</span>}
                      {selected.budget && <span style={{ color: T.gold, fontWeight: 700 }}>💰 {selected.budget}</span>}
                    </div>
                  </div>
                  {/* Status buttons */}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {['NEW', 'IN_PROGRESS', 'REPLIED', 'CLOSED'].map(s => (
                      <button key={s} onClick={() => updateStatus(s)} style={{ padding: '4px 10px', borderRadius: 7, border: `1.5px solid ${selected.status === s ? STATUS_COLORS[s] : T.border}`, background: selected.status === s ? `${STATUS_COLORS[s]}18` : 'transparent', color: selected.status === s ? STATUS_COLORS[s] : T.text2, cursor: 'pointer', fontSize: '0.65rem', fontWeight: 700, transition: 'all 0.15s' }}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Main content — scrollable */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>

                {/* Original message */}
                <div style={{ padding: '14px 16px', borderRadius: 12, background: T.card2, border: `1px solid ${T.border}` }}>
                  <div style={{ fontSize: '0.62rem', fontWeight: 700, color: T.text2, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>Original Inquiry · {new Date(selected.created_at).toLocaleString('en-IN')}</div>
                  <p style={{ fontSize: '0.85rem', color: T.text, lineHeight: 1.75, margin: 0 }}>{selected.message}</p>
                </div>

                {/* Replies / Chat history */}
                {selected.replies?.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.62rem', fontWeight: 700, color: T.text2, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 8 }}>💬 Chat History ({selected.replies.length})</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {selected.replies.map((r, i) => (
                        <div key={r.id || i} style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <div style={{ maxWidth: '75%' }}>
                            <div style={{ fontSize: '0.62rem', color: T.text2, marginBottom: 3, textAlign: 'right' }}>
                              <strong style={{ color: r.sender_role === 'CEO' ? '#f59e0b' : '#3b82f6' }}>{r.sender_name}</strong>
                              <span style={{ marginLeft: 6, opacity: 0.7 }}>({r.sender_role})</span>
                            </div>
                            <div style={{ padding: '10px 14px', borderRadius: '14px 14px 4px 14px', background: 'linear-gradient(135deg,#b45309,#ea580c)', color: '#fff', fontSize: '0.84rem', lineHeight: 1.6, boxShadow: '0 4px 12px rgba(180,83,9,0.25)' }}>
                              {r.message}
                            </div>
                            <div style={{ fontSize: '0.6rem', color: T.text3, textAlign: 'right', marginTop: 3 }}>
                              {new Date(r.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notes section */}
                <div style={{ padding: '14px 16px', borderRadius: 12, background: T.card, border: `1px solid ${T.goldBorder}` }}>
                  <div style={{ fontSize: '0.62rem', fontWeight: 700, color: T.gold, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>📝 Internal Notes (Only visible to team)</div>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Add internal notes, remarks, follow-up reminders..."
                    style={{ ...T.inp, minHeight: 80, resize: 'vertical', background: T.card2 }}
                  />
                  <button onClick={saveNotes} style={{ marginTop: 8, padding: '7px 18px', borderRadius: 8, background: T.goldBg, border: `1px solid ${T.goldBorder}`, color: T.gold, cursor: 'pointer', fontSize: '0.74rem', fontWeight: 700 }}>
                    💾 Save Notes
                  </button>
                </div>

                <div ref={chatEndRef} />
              </div>

              {/* Reply input */}
              <div style={{ padding: '12px 16px', borderTop: `1px solid ${T.border}`, background: T.card, flexShrink: 0 }}>
                {selected.email && (
                  <div style={{ fontSize: '0.68rem', color: '#22c55e', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>✉️</span>
                    Reply will be sent to: <strong>{selected.email}</strong> &nbsp;·&nbsp; stored in chat history
                  </div>
                )}
                {!selected.email && (
                  <div style={{ fontSize: '0.68rem', color: T.text2, marginBottom: 8 }}>
                    ⚠️ No email registered — reply will be stored in chat history only
                  </div>
                )}
                <form onSubmit={sendReply} style={{ display: 'flex', gap: 10 }}>
                  <textarea
                    value={reply}
                    onChange={e => setReply(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) sendReply(e) }}
                    placeholder="Type your reply... (Ctrl+Enter to send)"
                    rows={2}
                    style={{ ...T.inp, flex: 1, resize: 'none' }}
                  />
                  <button type="submit" disabled={sending || !reply.trim()} style={{ padding: '0 20px', borderRadius: 10, background: reply.trim() ? 'linear-gradient(135deg,#b45309,#ea580c)' : T.card2, border: 'none', cursor: reply.trim() ? 'pointer' : 'not-allowed', color: '#fff', fontFamily: "'Cinzel',serif", fontWeight: 700, fontSize: '0.76rem', letterSpacing: '0.05em', transition: 'all 0.2s', boxShadow: reply.trim() ? '0 4px 14px rgba(180,83,9,0.3)' : 'none', minWidth: 90, flexShrink: 0 }}>
                    {sending ? '⏳' : '➤ Send'}
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
