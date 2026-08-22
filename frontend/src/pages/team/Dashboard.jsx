import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Sidebar from '../../components/Sidebar'
import API from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import toast from 'react-hot-toast'

export default function TeamDashboard() {
  const { user } = useAuth()
  const { dark } = useTheme()
  const [projects, setProjects]   = useState([])
  const [salary, setSalary]       = useState(null)
  const [attendance, setAttendance] = useState([])
  const [notifs, setNotifs]       = useState([])
  const [loading, setLoading]     = useState(true)
  const [marking, setMarking]     = useState(false)

  useEffect(() => { load() }, [user?.id])

  const load = async () => {
    setLoading(true)
    try {
      const [p, sal, att, nt] = await Promise.all([
        API.get('/projects'),
        API.get('/salary/my/summary').catch(() => API.get('/salary/my').catch(() => ({ data: null }))),
        API.get('/attendance/my').catch(() => ({ data: [] })),
        API.get('/notifications').catch(() => ({ data: [] })),
      ])
      setProjects(p.data || [])
      setSalary(sal.data)
      setAttendance(att.data || [])
      setNotifs((nt.data || []).filter(n => !n.read).slice(0, 5))
    } catch { toast.error('Failed to load') }
    setLoading(false)
  }

  // Supabase returns assigned_to (snake_case), old JSON used assignedTo
  const myProjects = projects.filter(p => {
    const arr = p.assigned_to || p.assignedTo || []
    return Array.isArray(arr) && arr.includes(user?.id)
  })

  const today = new Date().toISOString().split('T')[0]

  // Check today's attendance - handle Date objects and strings
  const todayRec = attendance.find(a => {
    if (!a.date) return false
    const d = typeof a.date === 'string' ? a.date.slice(0, 10) : new Date(a.date).toISOString().slice(0, 10)
    return d === today
  })
  const presentToday = todayRec?.status === 'PRESENT' || todayRec?.status === 'LATE' || todayRec?.status === 'HALF_DAY'
  const todayStatus = todayRec?.status || 'NOT_MARKED'

  const attendanceRate = attendance.length
    ? Math.round((attendance.filter(a => a.status === 'PRESENT').length / attendance.length) * 100)
    : 0

  const completedProjects = myProjects.filter(p => p.status === 'DONE').length
  const inProgressProjects = myProjects.filter(p => p.status === 'IN_PROGRESS').length

  const markAttendance = async (status) => {
    if (todayRec) return toast.error('Attendance already marked today!')
    setMarking(true)
    try {
      const now = new Date()
      const checkIn = status === 'PRESENT' || status === 'LATE'
        ? now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })
        : null
      await API.post('/attendance', { status, date: today, checkIn })
      toast.success(status === 'PRESENT' ? `✅ Marked Present! ${checkIn ? 'Check-in: ' + checkIn : ''}` : '🌗 Marked!')
      const r = await API.get('/attendance/my')
      setAttendance(r.data || [])
    } catch (e) { toast.error(e.response?.data?.error || 'Failed') }
    setMarking(false)
  }

  const monthlySalary = salary?.salary || user?.salary || 0
  const nextDate = salary?.nextDate || '1st of next month'

  const statusColor = { PENDING: '#f59e0b', IN_PROGRESS: '#3b82f6', DONE: '#22c55e', CANCELLED: '#ef4444' }

  const todayStatusStyle = {
    PRESENT:    { color: '#22c55e', label: '✅ Present' },
    LATE:       { color: '#f97316', label: '⏰ Late' },
    HALF_DAY:   { color: '#f59e0b', label: '🌗 Half Day' },
    ABSENT:     { color: '#ef4444', label: '❌ Absent' },
    LEAVE:      { color: '#a855f7', label: '🏖 Leave' },
    NOT_MARKED: { color: '#94a3b8', label: '— Not Marked' },
  }

  const fmtDate = (v) => {
    if (!v) return '—'
    try {
      const d = new Date(v)
      if (isNaN(d.getTime())) return '—'
      return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit', hour12: true })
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
            <div className="dash-title">👨‍💻 My Dashboard</div>
            <div style={{ color: 'var(--text3)', fontSize: '0.82rem', marginTop: 4 }}>
              Welcome, <strong style={{ color: 'var(--gold2)' }}>{user?.name}</strong> — {user?.designation || user?.role}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <Link to="/team/chat" style={{ padding: '9px 18px', borderRadius: 9, background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)', color: '#a855f7', textDecoration: 'none', fontSize: '0.78rem', fontWeight: 700 }}>
              💬 Messages
            </Link>
            {!todayRec && (
              <>
                <button onClick={() => markAttendance('PRESENT')} disabled={marking} style={{ padding: '9px 16px', borderRadius: 9, background: 'linear-gradient(135deg,#15803d,#16a34a)', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: "'Cinzel',serif", fontWeight: 700, fontSize: '0.74rem', opacity: marking ? 0.7 : 1 }}>
                  ✅ Present
                </button>
                <button onClick={() => markAttendance('LEAVE')} disabled={marking} style={{ padding: '9px 14px', borderRadius: 9, background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.25)', color: '#a855f7', cursor: 'pointer', fontFamily: "'Cinzel',serif", fontWeight: 700, fontSize: '0.74rem' }}>
                  🏖 Leave
                </button>
              </>
            )}
          </div>
        </div>

        {/* Stats - Real data */}
        <div className="stat-grid">
          {[
            { label: 'My Projects',     val: myProjects.length,       icon: '📋', color: '#3b82f6' },
            { label: 'Completed',       val: completedProjects,        icon: '✅', color: '#22c55e' },
            { label: 'In Progress',     val: inProgressProjects,       icon: '⚡', color: '#f59e0b' },
            { label: 'Attendance',      val: attendanceRate + '%',     icon: '📅', color: '#a855f7' },
            { label: 'Monthly Salary',  val: `₹${monthlySalary.toLocaleString('en-IN')}`, icon: '💰', color: '#b45309' },
            {
              label: 'Today Status',
              val: todayStatusStyle[todayStatus]?.label || todayStatus,
              icon: todayStatusStyle[todayStatus]?.label?.split(' ')[0] || '—',
              color: todayStatusStyle[todayStatus]?.color || '#94a3b8'
            },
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
              <Link to="/team/projects" style={{ color: 'var(--gold2)', fontSize: '0.78rem', textDecoration: 'none', fontWeight: 600 }}>View All →</Link>
            </div>
            {myProjects.slice(0, 6).map(p => (
              <div key={p.id} style={{ padding: '11px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 10 }}>
                    {p.title || p.name}
                  </div>
                  <span style={{ padding: '2px 9px', borderRadius: 999, fontSize: '0.62rem', fontWeight: 700, background: `${statusColor[p.status] || '#64748b'}18`, color: statusColor[p.status] || '#64748b', flexShrink: 0 }}>
                    {p.status?.replace('_', ' ')}
                  </span>
                </div>
                <div className="progress-bar" style={{ flex: 1 }}>
                  <div className="progress-fill" style={{ width: `${p.progress || 0}%` }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, fontSize: '0.65rem', color: 'var(--text3)' }}>
                  <span>{p.progress || 0}%</span>
                  {p.client_name && <span>🤝 {p.client_name}</span>}
                </div>
              </div>
            ))}
            {myProjects.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text3)', fontSize: '0.84rem', padding: '20px 0' }}>
                No projects assigned yet
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Salary */}
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)' }}>💰 Salary Info</h3>
                <Link to="/team/salary" style={{ color: 'var(--gold2)', fontSize: '0.78rem', textDecoration: 'none', fontWeight: 600 }}>Details →</Link>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ padding: '14px', borderRadius: 12, background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', textAlign: 'center' }}>
                  <div style={{ fontFamily: "'Cinzel',serif", fontWeight: 900, fontSize: '1.1rem', color: '#22c55e' }}>₹{monthlySalary.toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: '0.64rem', color: 'var(--text3)', fontWeight: 700, textTransform: 'uppercase', marginTop: 3 }}>Monthly</div>
                </div>
                <div style={{ padding: '14px', borderRadius: 12, background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', textAlign: 'center' }}>
                  <div style={{ fontFamily: "'Cinzel',serif", fontWeight: 700, fontSize: '0.75rem', color: '#f59e0b' }}>{nextDate}</div>
                  <div style={{ fontSize: '0.64rem', color: 'var(--text3)', fontWeight: 700, textTransform: 'uppercase', marginTop: 3 }}>Next Pay</div>
                </div>
              </div>
            </div>

            {/* Notifications */}
            <div className="card" style={{ padding: 24, flex: 1 }}>
              <h3 style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)', marginBottom: 16 }}>🔔 Notifications</h3>
              {notifs.map(n => (
                <div key={n.id} style={{ display: 'flex', gap: 10, padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', flexShrink: 0, marginTop: 5, animation: 'blink 1.5s infinite' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text)' }}>{n.title || n.message}</div>
                    {n.body && <div style={{ fontSize: '0.7rem', color: 'var(--text3)', marginTop: 2 }}>{n.body}</div>}
                    <div style={{ fontSize: '0.65rem', color: 'var(--text3)', marginTop: 2 }}>{fmtDate(n.created_at || n.createdAt)}</div>
                  </div>
                </div>
              ))}
              {notifs.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text3)', fontSize: '0.82rem', padding: '16px 0' }}>All caught up! ✓</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
