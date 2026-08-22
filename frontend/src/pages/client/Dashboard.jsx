import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Sidebar from '../../components/Sidebar'
import API from '../../utils/api'
import { useAuth } from '../../context/AuthContext'

const UPI_ID = 'arvikatech@upi'

export default function ClientDashboard() {
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [payments, setPayments] = useState([])
  const [notifs,   setNotifs]   = useState([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    Promise.all([
      API.get('/projects').then(r => setProjects(r.data || [])),
      API.get('/payments').then(r => setPayments(r.data || [])).catch(() => {}),
      API.get('/notifications').then(r => setNotifs((r.data || []).filter(n => !n.read).slice(0, 6))),
    ]).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const getAmt = (p) => Number(p.amount || 0)
  const getUpi = (p) => p.upi_id || p.upiId || UPI_ID

  const totalPaid    = payments.filter(p => p.status === 'paid').reduce((s, p) => s + getAmt(p), 0)
  const totalPending = payments.filter(p => p.status === 'pending' || p.status === 'under_review').reduce((s, p) => s + getAmt(p), 0)
  const activeProj   = projects.filter(p => p.status === 'IN_PROGRESS').length
  const doneProj     = projects.filter(p => p.status === 'DONE').length
  const upiId        = payments.length > 0 ? getUpi(payments[0]) : UPI_ID

  const statusColor  = { PENDING: '#f59e0b', IN_PROGRESS: '#3b82f6', DONE: '#22c55e', CANCELLED: '#ef4444' }

  // Format date properly
  const fmtDate = (v) => {
    if (!v) return '—'
    try {
      const d = new Date(v)
      if (isNaN(d.getTime())) return '—'
      return d.toLocaleString('en-IN', {
        day: 'numeric', month: 'short', year: '2-digit',
        hour: '2-digit', minute: '2-digit', hour12: true
      })
    } catch { return '—' }
  }

  if (loading) return (
    <div className="dash-layout">
      <Sidebar />
      <div className="dash-main" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" />
      </div>
    </div>
  )

  return (
    <div className="dash-layout">
      <Sidebar />
      <div className="dash-main">
        <div className="dash-header">
          <div>
            <div className="dash-title">🤝 Client Dashboard</div>
            <div style={{ color: 'var(--text3)', fontSize: '0.82rem', marginTop: 4 }}>
              Welcome, <strong style={{ color: 'var(--gold2)' }}>{user?.name}</strong> — Track your projects & payments
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/client/chat" style={{ padding: '9px 18px', borderRadius: 9, background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)', color: '#a855f7', textDecoration: 'none', fontSize: '0.78rem', fontWeight: 700 }}>
              💬 Chat with Team
            </Link>
          </div>
        </div>

        {/* Stats - Real data */}
        <div className="stat-grid">
          {[
            { label: 'My Projects',   val: projects.length,                               icon: '📋', color: '#3b82f6' },
            { label: 'Active',        val: activeProj,                                    icon: '⚡', color: '#f59e0b' },
            { label: 'Completed',     val: doneProj,                                      icon: '✅', color: '#22c55e' },
            { label: 'Total Paid',    val: `₹${totalPaid.toLocaleString('en-IN')}`,       icon: '💰', color: '#22c55e' },
            { label: 'Pending',       val: `₹${totalPending.toLocaleString('en-IN')}`,    icon: '⏳', color: '#f59e0b' },
            { label: 'Transactions',  val: payments.length,                               icon: '📄', color: '#a855f7' },
          ].map((s, i) => (
            <div key={i} className="stat-card" style={{ borderTop: `3px solid ${s.color}` }}>
              <div style={{ fontSize: '1.5rem', marginBottom: 6 }}>{s.icon}</div>
              <div className="stat-num" style={{ color: s.color, fontSize: '1.2rem' }}>{s.val}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

          {/* My Projects */}
          <div className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h3 style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)' }}>📋 My Projects</h3>
              <Link to="/client/projects" style={{ color: 'var(--gold2)', fontSize: '0.78rem', textDecoration: 'none', fontWeight: 600 }}>View All →</Link>
            </div>
            {projects.slice(0, 5).map(p => (
              <div key={p.id} style={{ padding: '11px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 10 }}>
                    {p.title || p.name}
                  </div>
                  <span style={{ padding: '2px 9px', borderRadius: 999, fontSize: '0.62rem', fontWeight: 700, background: `${statusColor[p.status] || '#64748b'}18`, color: statusColor[p.status] || '#64748b', flexShrink: 0 }}>
                    {p.status?.replace('_', ' ')}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <div className="progress-bar" style={{ flex: 1 }}>
                    <div className="progress-fill" style={{ width: `${p.progress || 0}%` }} />
                  </div>
                  <span style={{ fontSize: '0.64rem', color: 'var(--text3)', flexShrink: 0 }}>{p.progress || 0}%</span>
                </div>
                {p.deadline && (
                  <div style={{ fontSize: '0.65rem', color: 'var(--text3)' }}>
                    📅 Due: {new Date(p.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                  </div>
                )}
              </div>
            ))}
            {projects.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text3)', fontSize: '0.84rem', padding: '20px 0' }}>
                No projects yet. Contact CEO to get started!
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* UPI Payment Card - ALWAYS SHOW */}
            <div className="card" style={{ padding: 24, border: '1.5px solid rgba(245,158,11,0.3)' }}>
              <h3 style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text)', marginBottom: 16 }}>💳 Payment</h3>

              {totalPending > 0 && (
                <div style={{ padding: '14px', borderRadius: 12, background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', marginBottom: 12 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text3)', marginBottom: 4 }}>Pending Amount</div>
                  <div style={{ fontFamily: "'Cinzel',serif", fontWeight: 900, fontSize: '1.4rem', color: '#f59e0b' }}>
                    ₹{totalPending.toLocaleString('en-IN')}
                  </div>
                </div>
              )}

              {/* UPI ID - always visible */}
              <div style={{ padding: '12px 14px', borderRadius: 10, background: 'rgba(180,83,9,0.05)', border: '1px solid rgba(180,83,9,0.15)', marginBottom: 12 }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--text3)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 5 }}>UPI ID</div>
                <div style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.95rem', color: 'var(--gold2)', userSelect: 'all' }}>{upiId}</div>
              </div>

              {/* QR Code */}
              <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 12 }}>
                <img src="/upi-qr.png" alt="UPI QR"
                  style={{ width: 90, height: 90, borderRadius: 10, border: '1px solid var(--border)', objectFit: 'contain', background: '#fff', padding: 4, flexShrink: 0 }}
                  onError={e => {
                    e.target.style.display = 'none'
                    const d = document.createElement('div')
                    d.style.cssText = 'width:90px;height:90px;borderRadius:10px;border:2px dashed var(--border);display:flex;alignItems:center;justifyContent:center;color:var(--text3);fontSize:0.65rem;textAlign:center;padding:8px;boxSizing:border-box'
                    d.textContent = 'Add upi-qr.png in public/'
                    e.target.parentNode.insertBefore(d, e.target)
                  }}
                />
                <div style={{ fontSize: '0.76rem', color: 'var(--text3)', lineHeight: 1.6 }}>
                  Scan QR or use UPI ID to pay.<br />
                  After payment, go to <strong>My Projects</strong> → Payment Plan → Upload Screenshot
                </div>
              </div>

              {totalPending > 0 && (
                <a href={`upi://pay?pa=${upiId}&am=${totalPending}&cu=INR&tn=ARVIKA+Tech+Payment`}
                  style={{ display: 'block', padding: '11px', borderRadius: 10, background: 'linear-gradient(135deg,#b45309,#ea580c)', color: '#fff', textDecoration: 'none', textAlign: 'center', fontFamily: "'Cinzel',serif", fontWeight: 700, fontSize: '0.76rem', boxShadow: '0 4px 14px rgba(180,83,9,0.3)', letterSpacing: '0.05em', marginBottom: 8 }}>
                  💳 Pay ₹{totalPending.toLocaleString('en-IN')} via UPI
                </a>
              )}
              <Link to="/client/payments" style={{ display: 'block', textAlign: 'center', color: 'var(--gold2)', fontSize: '0.76rem', textDecoration: 'none', fontWeight: 600 }}>
                View Full Payment History →
              </Link>
            </div>

            {/* Notifications - with proper date */}
            <div className="card" style={{ padding: 24, flex: 1 }}>
              <h3 style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)', marginBottom: 16 }}>🔔 Updates</h3>
              {notifs.map(n => (
                <div key={n.id} style={{ display: 'flex', gap: 10, padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b82f6', flexShrink: 0, marginTop: 5 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text)' }}>{n.title || n.message}</div>
                    {n.body && <div style={{ fontSize: '0.72rem', color: 'var(--text3)', marginTop: 2 }}>{n.body}</div>}
                    <div style={{ fontSize: '0.65rem', color: 'var(--text3)', marginTop: 3 }}>
                      {fmtDate(n.created_at || n.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
              {notifs.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text3)', fontSize: '0.82rem', padding: '16px 0' }}>
                  No new updates
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
