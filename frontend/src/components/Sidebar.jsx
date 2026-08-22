import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const CEO_LINKS = [
  { to:'/ceo',            icon:'📊', label:'Dashboard' },
  { to:'/ceo/projects',   icon:'📋', label:'Projects' },
  { to:'/ceo/team',       icon:'👥', label:'Team' },
  { to:'/ceo/clients',    icon:'🤝', label:'Clients' },
  { to:'/ceo/salary',     icon:'💰', label:'Salary' },
  { to:'/ceo/payments',   icon:'💳', label:'Payments' },
  { to:'/ceo/attendance', icon:'🕐', label:'Attendance' },
  { to:'/ceo/inquiries',  icon:'📩', label:'Inquiries' },
  { to:'/ceo/chat',       icon:'💬', label:'Messages' },
  { to:'/ceo/estimator',  icon:'🤖', label:'AI Estimator' },
  { to:'/ceo/email',      icon:'📧', label:'Email System' },
]

const TEAM_LINKS = [
  { to:'/team',            icon:'📊', label:'Dashboard' },
  { to:'/team/projects',   icon:'📋', label:'My Projects' },
  { to:'/team/attendance', icon:'🕐', label:'Attendance' },
  { to:'/team/salary',     icon:'💰', label:'My Salary' },
  { to:'/team/chat',       icon:'💬', label:'Messages' },
  { to:'/team/inquiries',  icon:'📩', label:'Inquiries' },
]

const CLIENT_LINKS = [
  { to:'/client',          icon:'📊', label:'Dashboard' },
  { to:'/client/projects', icon:'📋', label:'My Projects' },
  { to:'/client/payments', icon:'💳', label:'Payments' },
  { to:'/client/chat',     icon:'💬', label:'Messages' },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const { pathname } = useLocation()

  const links = user?.role === 'CEO' ? CEO_LINKS : user?.role === 'CLIENT' ? CLIENT_LINKS : TEAM_LINKS
  const roleLabel = { CEO:'👑 Founder & CEO', CLIENT:'🤝 Client', TEAM:'👨‍💻 Team Member', HR:'👥 HR Manager' }
  const roleColor = { CEO:'#f59e0b', CLIENT:'#10b981', TEAM:'#3b82f6', HR:'#a855f7' }
  const clr = roleColor[user?.role] || '#94a3b8'
  const bg = dark ? '#0a0f1e' : '#ffffff'
  const border = dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'
  const textMuted = dark ? 'rgba(255,255,255,0.45)' : 'rgba(15,23,42,0.45)'
  const textNav = dark ? 'rgba(255,255,255,0.6)' : 'rgba(15,23,42,0.6)'

  return (
    <aside style={{
      width: 220,
      height: '100vh',
      position: 'fixed',
      top: 0,
      left: 0,
      zIndex: 100,
      background: bg,
      borderRight: `1px solid ${border}`,
      display: 'flex',
      flexDirection: 'column',
      boxShadow: dark ? '4px 0 24px rgba(0,0,0,0.4)' : '4px 0 24px rgba(0,0,0,0.06)',
      overflow: 'hidden',
    }}>

      {/* Top gradient bar */}
      <div style={{ height: 3, background: 'linear-gradient(90deg,#f59e0b,#ea580c,#a855f7)', flexShrink: 0 }}/>

      {/* Logo */}
      <div style={{ padding: '14px 16px 10px', flexShrink: 0 }}>
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: 'linear-gradient(135deg,#ea580c,#0f172a)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '2px solid rgba(180,83,9,0.3)', flexShrink: 0 }}>
            <img src="/logo.png" alt="AR" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => { e.target.style.display = 'none'; e.target.parentNode.innerHTML = '<span style="color:#fbbf24;font-weight:900;font-size:0.8rem">AR</span>' }}/>
          </div>
          <div>
            <div style={{ fontFamily: "'Cinzel',serif", fontWeight: 900, fontSize: '0.82rem', letterSpacing: '0.05em', color: dark ? '#fbbf24' : '#92400e', lineHeight: 1 }}>ARVIKA TECH</div>
            <div style={{ fontSize: '0.42rem', letterSpacing: '0.12em', color: dark ? 'rgba(251,191,36,0.4)' : 'rgba(146,64,14,0.4)', fontWeight: 600, marginTop: 2 }}>EMPOWERING BHARAT</div>
          </div>
        </Link>
      </div>

      {/* User card */}
      <div style={{ margin: '0 10px 10px', padding: '10px 12px', borderRadius: 10, background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)', border: `1px solid ${border}`, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: `${clr}20`, border: `2px solid ${clr}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem', flexShrink: 0, fontWeight: 700, color: clr }}>
            {user?.avatar
              ? <img src={user.avatar} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} onError={e => e.target.style.display = 'none'}/>
              : user?.name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.78rem', color: dark ? '#f1f5f9' : '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
            <div style={{ fontSize: '0.58rem', color: clr, fontWeight: 700, marginTop: 1 }}>{roleLabel[user?.role] || user?.role}</div>
          </div>
        </div>
      </div>

      {/* Navigation — SCROLLABLE */}
      <nav style={{ flex: 1, padding: '0 8px', overflowY: 'auto', overflowX: 'hidden', minHeight: 0 }}>
        <div style={{ fontSize: '0.52rem', fontWeight: 700, color: dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.28)', letterSpacing: '0.16em', textTransform: 'uppercase', padding: '0 8px', marginBottom: 6 }}>Menu</div>
        {links.map(l => {
          const active = pathname === l.to || (l.to !== '/ceo' && l.to !== '/team' && l.to !== '/client' && pathname.startsWith(l.to))
          return (
            <Link key={l.to} to={l.to} style={{
              display: 'flex', alignItems: 'center', gap: 9, padding: '9px 10px', borderRadius: 9, textDecoration: 'none', marginBottom: 2,
              background: active ? (dark ? 'linear-gradient(135deg,rgba(180,83,9,0.18),rgba(234,88,12,0.1))' : 'linear-gradient(135deg,rgba(180,83,9,0.1),rgba(234,88,12,0.05))') : 'transparent',
              border: active ? '1px solid rgba(217,119,6,0.28)' : '1px solid transparent',
              color: active ? (dark ? '#fbbf24' : '#92400e') : textNav,
              transition: 'all 0.18s',
            }}
              onMouseEnter={e => { if (!active) { e.currentTarget.style.background = dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'; e.currentTarget.style.color = dark ? 'rgba(255,255,255,0.9)' : 'rgba(15,23,42,0.9)' } }}
              onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = textNav } }}>
              <span style={{ fontSize: '0.95rem', width: 20, flexShrink: 0, textAlign: 'center' }}>{l.icon}</span>
              <span style={{ fontFamily: "'Raleway',sans-serif", fontWeight: active ? 700 : 600, fontSize: '0.8rem', flex: 1 }}>{l.label}</span>
              {l.label === 'Messages' && <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 5px #22c55e', animation: 'blink 1.5s infinite', flexShrink: 0 }}/>}
            </Link>
          )
        })}
      </nav>

      {/* Bottom actions — always visible, never pushed off */}
      <div style={{ padding: '10px 8px', borderTop: `1px solid ${border}`, flexShrink: 0, background: bg }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, textDecoration: 'none', color: textMuted, fontSize: '0.76rem', fontWeight: 600, marginBottom: 2, transition: 'all 0.18s' }}
          onMouseEnter={e => e.currentTarget.style.color = dark ? '#fbbf24' : '#92400e'}
          onMouseLeave={e => e.currentTarget.style.color = textMuted}>
          <span>🌐</span> Visit Website
        </Link>
        <button onClick={toggle} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: 'transparent', border: 'none', cursor: 'pointer', color: textMuted, fontSize: '0.76rem', fontWeight: 600, width: '100%', marginBottom: 2, transition: 'all 0.18s' }}
          onMouseEnter={e => e.currentTarget.style.color = dark ? '#fbbf24' : '#92400e'}
          onMouseLeave={e => e.currentTarget.style.color = textMuted}>
          <span>{dark ? '☀️' : '🌙'}</span> {dark ? 'Light Mode' : 'Dark Mode'}
        </button>
        <button onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: 'transparent', border: '1px solid rgba(239,68,68,0.2)', cursor: 'pointer', color: '#ef4444', fontSize: '0.76rem', fontWeight: 700, width: '100%', transition: 'all 0.18s' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.4)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.2)' }}>
          <span>🚪</span> Logout
        </button>
      </div>
    </aside>
  )
}
