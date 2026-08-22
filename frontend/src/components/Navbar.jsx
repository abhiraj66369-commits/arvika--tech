import React, { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { dark, toggle } = useTheme()
  const { user } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const dropRef = useRef()

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 50)
    window.addEventListener('scroll', h)
    return () => window.removeEventListener('scroll', h)
  }, [])

  useEffect(() => {
    const h = (e) => { if (dropRef.current && !dropRef.current.contains(e.target)) setLoginOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  useEffect(() => setMobileOpen(false), [pathname])

  const dashLink = user ? (user.role === 'CEO' ? '/ceo' : user.role === 'CLIENT' ? '/client' : '/team') : '/login'

  // Nav links — hash links for same-page scroll, /catalog for catalog page
  const NAV = [
    { label:'Home', href:'/', isRoute:true },
    { label:'Services', href:'#services', isRoute:false },
    { label:'Work', href:'#work', isRoute:false },
    { label:'About', href:'#about', isRoute:false },
    { label:'Catalog', href:'/catalog', isRoute:true },
    { label:'Contact', href:'#contact', isRoute:false },
  ]

  const handleNavClick = (e, item) => {
    if (item.isRoute) return // let Link handle it
    e.preventDefault()
    setMobileOpen(false)
    if (pathname !== '/') {
      navigate('/')
      setTimeout(() => {
        const el = document.querySelector(item.href)
        if (el) el.scrollIntoView({ behavior:'smooth' })
      }, 300)
    } else {
      const el = document.querySelector(item.href)
      if (el) el.scrollIntoView({ behavior:'smooth' })
    }
  }

  return (
    <>
      <nav style={{
        position:'fixed', top:0, left:0, right:0, zIndex:1000,
        padding: scrolled ? '10px 32px' : '18px 32px',
        background: scrolled
          ? (dark ? 'rgba(10,12,20,0.97)' : 'rgba(255,255,255,0.97)')
          : 'transparent',
        backdropFilter: scrolled ? 'blur(24px)' : 'none',
        borderBottom: scrolled ? `1px solid ${dark?'rgba(180,83,9,0.15)':'rgba(180,83,9,0.08)'}` : 'none',
        transition:'all 0.35s cubic-bezier(0.4,0,0.2,1)',
        display:'flex', alignItems:'center', justifyContent:'space-between',
        boxShadow: scrolled ? (dark?'0 4px 24px rgba(0,0,0,0.4)':'0 4px 24px rgba(0,0,0,0.06)') : 'none',
      }}>

        {/* Logo */}
        <Link to="/" style={{ display:'flex', alignItems:'center', gap:12, textDecoration:'none', flexShrink:0 }}>
          <div style={{ width:42, height:42, borderRadius:'12px', overflow:'hidden', border:'2px solid rgba(180,83,9,0.35)', background:'linear-gradient(135deg,#ea580c,#0f172a)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, boxShadow:'0 4px 14px rgba(234,88,12,0.25)' }}>
            <img src="/logo.png" alt="AR" style={{ width:'100%', height:'100%', objectFit:'cover' }}
              onError={e => { e.target.style.display='none'; e.target.parentNode.innerHTML='<span style="color:#fbbf24;font-family:serif;font-weight:900;font-size:1rem">AR</span>' }} />
          </div>
          <div>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.05rem', letterSpacing:'0.06em', lineHeight:1.1, color: dark?'#fbbf24':'#92400e' }}>ARVIKA TECH</div>
            <div style={{ fontSize:'0.48rem', letterSpacing:'0.18em', color: dark?'rgba(251,191,36,0.5)':'rgba(146,64,14,0.5)', fontWeight:600 }}>EMPOWERING BHARAT</div>
          </div>
        </Link>

        {/* Desktop nav */}
        <div style={{ display:'flex', gap:2, alignItems:'center' }} className="nav-desktop">
          {NAV.map(item => (
            item.isRoute ? (
              <Link key={item.label} to={item.href} style={{
                padding:'8px 16px', fontWeight:600, fontSize:'0.84rem',
                textDecoration:'none', borderRadius:8, transition:'all 0.2s',
                color: (pathname === item.href) ? (dark?'#fbbf24':'#92400e') : (dark?'rgba(255,255,255,0.7)':'rgba(15,23,42,0.65)'),
                background: (pathname === item.href) ? (dark?'rgba(251,191,36,0.08)':'rgba(180,83,9,0.06)') : 'transparent',
                fontFamily:"'Raleway',sans-serif",
              }}
                onMouseEnter={e => { e.currentTarget.style.color=dark?'#fbbf24':'#92400e'; e.currentTarget.style.background=dark?'rgba(251,191,36,0.06)':'rgba(180,83,9,0.05)' }}
                onMouseLeave={e => { if(pathname!==item.href){ e.currentTarget.style.color=dark?'rgba(255,255,255,0.7)':'rgba(15,23,42,0.65)'; e.currentTarget.style.background='transparent' }}}
              >{item.label}</Link>
            ) : (
              <a key={item.label} href={item.href} onClick={e=>handleNavClick(e,item)} style={{
                padding:'8px 16px', fontWeight:600, fontSize:'0.84rem',
                textDecoration:'none', borderRadius:8, transition:'all 0.2s',
                color: dark?'rgba(255,255,255,0.7)':'rgba(15,23,42,0.65)',
                fontFamily:"'Raleway',sans-serif", cursor:'pointer',
              }}
                onMouseEnter={e => { e.currentTarget.style.color=dark?'#fbbf24':'#92400e'; e.currentTarget.style.background=dark?'rgba(251,191,36,0.06)':'rgba(180,83,9,0.05)' }}
                onMouseLeave={e => { e.currentTarget.style.color=dark?'rgba(255,255,255,0.7)':'rgba(15,23,42,0.65)'; e.currentTarget.style.background='transparent' }}
              >{item.label}</a>
            )
          ))}

          {/* Theme */}
          <button onClick={toggle} style={{ width:36, height:36, borderRadius:9, border:`1px solid ${dark?'rgba(251,191,36,0.2)':'rgba(180,83,9,0.12)'}`, background:dark?'rgba(251,191,36,0.06)':'rgba(180,83,9,0.04)', cursor:'pointer', fontSize:'0.95rem', display:'flex', alignItems:'center', justifyContent:'center', marginLeft:4, transition:'all 0.2s' }}>
            {dark ? '☀️' : '🌙'}
          </button>

          {user ? (
            <Link to={dashLink} style={{ marginLeft:8, padding:'9px 20px', borderRadius:9, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.75rem', letterSpacing:'0.06em', textDecoration:'none', boxShadow:'0 4px 14px rgba(180,83,9,0.35)', transition:'all 0.25s' }}
              onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-2px)';e.currentTarget.style.boxShadow='0 8px 24px rgba(180,83,9,0.45)'}}
              onMouseLeave={e=>{e.currentTarget.style.transform='translateY(0)';e.currentTarget.style.boxShadow='0 4px 14px rgba(180,83,9,0.35)'}}>
              Dashboard →
            </Link>
          ) : (
            /* Login dropdown */
            <div ref={dropRef} style={{ position:'relative', marginLeft:8 }}>
              <button onClick={() => setLoginOpen(!loginOpen)} style={{ padding:'9px 20px', borderRadius:9, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.75rem', letterSpacing:'0.06em', border:'none', cursor:'pointer', boxShadow:'0 4px 14px rgba(180,83,9,0.35)', transition:'all 0.25s', display:'flex', alignItems:'center', gap:6 }}
                onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'}
                onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
                Login <span style={{ fontSize:'0.65rem', opacity:0.8 }}>{loginOpen?'▲':'▼'}</span>
              </button>

              {loginOpen && (
                <div style={{ position:'absolute', top:'calc(100% + 10px)', right:0, background: dark?'rgba(15,23,42,0.98)':'rgba(255,255,255,0.98)', border:`1px solid ${dark?'rgba(180,83,9,0.25)':'rgba(180,83,9,0.1)'}`, borderRadius:14, padding:'8px', minWidth:210, boxShadow:'0 20px 60px rgba(0,0,0,0.2)', backdropFilter:'blur(20px)', zIndex:100, animation:'fadeUp 0.2s ease' }}>
                  {[
                    { to:'/login', icon:'👑', label:'CEO / Founder', sub:'Kumar Abhinash', color:'#b45309' },
                    { to:'/login', icon:'👥', label:'Employee Login', sub:'Team & HR members', color:'#1d4ed8' },
                    { to:'/login', icon:'🤝', label:'Client Login', sub:'Project clients', color:'#15803d' },
                  ].map(item => (
                    <Link key={item.label} to={item.to} onClick={()=>setLoginOpen(false)} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 12px', borderRadius:10, textDecoration:'none', transition:'all 0.2s', marginBottom:2 }}
                      onMouseEnter={e=>e.currentTarget.style.background=dark?'rgba(255,255,255,0.06)':'rgba(180,83,9,0.04)'}
                      onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <div style={{ width:34, height:34, borderRadius:9, background:`${item.color}15`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1rem', flexShrink:0, border:`1px solid ${item.color}25` }}>{item.icon}</div>
                      <div>
                        <div style={{ fontWeight:700, fontSize:'0.82rem', color: dark?'#f1f5f9':'#0f172a', fontFamily:"'Raleway',sans-serif" }}>{item.label}</div>
                        <div style={{ fontSize:'0.65rem', color: dark?'rgba(255,255,255,0.4)':'rgba(15,23,42,0.4)' }}>{item.sub}</div>
                      </div>
                    </Link>
                  ))}
                  <div style={{ borderTop:`1px solid ${dark?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.06)'}`, margin:'6px 0 2px', paddingTop:4 }}>
                    <Link to="/register-employee" onClick={()=>setLoginOpen(false)} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:10, textDecoration:'none', transition:'all 0.2s', marginBottom:2 }}
                      onMouseEnter={e=>e.currentTarget.style.background=dark?'rgba(255,255,255,0.06)':'rgba(180,83,9,0.04)'}
                      onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <span style={{ fontSize:'0.95rem' }}>📝</span>
                      <div>
                        <div style={{ fontWeight:700, fontSize:'0.8rem', color:'#7c3aed', fontFamily:"'Raleway',sans-serif" }}>Employee Register</div>
                        <div style={{ fontSize:'0.62rem', color: dark?'rgba(255,255,255,0.35)':'rgba(15,23,42,0.35)' }}>Join ARVIKA Tech team</div>
                      </div>
                    </Link>
                    <Link to="/register" onClick={()=>setLoginOpen(false)} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:10, textDecoration:'none', transition:'all 0.2s' }}
                      onMouseEnter={e=>e.currentTarget.style.background=dark?'rgba(255,255,255,0.06)':'rgba(180,83,9,0.04)'}
                      onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <span style={{ fontSize:'0.95rem' }}>🆕</span>
                      <div>
                        <div style={{ fontWeight:700, fontSize:'0.8rem', color:'#15803d', fontFamily:"'Raleway',sans-serif" }}>Client Register</div>
                        <div style={{ fontSize:'0.62rem', color: dark?'rgba(255,255,255,0.35)':'rgba(15,23,42,0.35)' }}>New client account</div>
                      </div>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile hamburger */}
        <button onClick={()=>setMobileOpen(!mobileOpen)} className="nav-mobile-btn" style={{ display:'none', background:'none', border:`1px solid ${dark?'rgba(251,191,36,0.3)':'rgba(180,83,9,0.2)'}`, borderRadius:8, padding:'8px 10px', cursor:'pointer', color: dark?'#fbbf24':'#92400e', fontSize:'1.1rem' }}>
          {mobileOpen ? '✕' : '☰'}
        </button>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div style={{ position:'fixed', top:60, left:0, right:0, bottom:0, background: dark?'rgba(10,12,20,0.98)':'rgba(255,255,255,0.98)', zIndex:999, padding:'24px', overflowY:'auto', backdropFilter:'blur(20px)' }}>
          {NAV.map(item => (
            item.isRoute ? (
              <Link key={item.label} to={item.href} onClick={()=>setMobileOpen(false)} style={{ display:'block', padding:'14px 0', fontSize:'1.1rem', fontWeight:700, color:'var(--text)', textDecoration:'none', borderBottom:`1px solid ${dark?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.06)'}` }}>{item.label}</Link>
            ) : (
              <a key={item.label} href={item.href} onClick={e=>handleNavClick(e,item)} style={{ display:'block', padding:'14px 0', fontSize:'1.1rem', fontWeight:700, color:'var(--text)', textDecoration:'none', borderBottom:`1px solid ${dark?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.06)'}`, cursor:'pointer' }}>{item.label}</a>
            )
          ))}
          <div style={{ marginTop:20, display:'flex', flexDirection:'column', gap:10 }}>
            <Link to="/login" onClick={()=>setMobileOpen(false)} style={{ padding:'12px', borderRadius:10, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', textAlign:'center', fontWeight:700, textDecoration:'none', fontFamily:"'Cinzel',serif", fontSize:'0.8rem', letterSpacing:'0.06em' }}>🔐 Login</Link>
            <Link to="/register-employee" onClick={()=>setMobileOpen(false)} style={{ padding:'12px', borderRadius:10, background:'rgba(124,58,237,0.1)', border:'1px solid rgba(124,58,237,0.3)', color:'#7c3aed', textAlign:'center', fontWeight:700, textDecoration:'none' }}>👤 Employee Register</Link>
            <Link to="/register" onClick={()=>setMobileOpen(false)} style={{ padding:'12px', borderRadius:10, background:'rgba(21,128,61,0.1)', border:'1px solid rgba(21,128,61,0.3)', color:'#15803d', textAlign:'center', fontWeight:700, textDecoration:'none' }}>🤝 Client Register</Link>
          </div>
          <button onClick={toggle} style={{ marginTop:16, width:'100%', padding:'12px', borderRadius:10, border:`1px solid ${dark?'rgba(251,191,36,0.2)':'rgba(180,83,9,0.15)'}`, background:'transparent', color:'var(--text3)', cursor:'pointer', fontSize:'0.9rem' }}>
            {dark ? '☀️ Light Mode' : '🌙 Dark Mode'}
          </button>
        </div>
      )}

      <style>{`
        @keyframes fadeUp { from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }
        @media(max-width:900px){ .nav-desktop{display:none!important} .nav-mobile-btn{display:flex!important} }
      `}</style>
    </>
  )
}
