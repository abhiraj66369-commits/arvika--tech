import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Sidebar'
import API from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import toast from 'react-hot-toast'

function AnimNum({ val, prefix='', suffix='' }) {
  const [v, setV] = useState(0)
  const n = typeof val==='number' ? val : parseInt(String(val).replace(/\D/g,''))||0
  const r = useRef(); const f = useRef(false)
  useEffect(()=>{
    const obs = new IntersectionObserver(([e])=>{
      if(e.isIntersecting&&!f.current){ f.current=true; let s=0; const st=Math.ceil(n/60)
        const t=setInterval(()=>{ s=Math.min(s+st,n); setV(s); if(s>=n)clearInterval(t) },16); obs.disconnect() }
    },{threshold:0.3})
    if(r.current) obs.observe(r.current)
    return()=>obs.disconnect()
  },[n])
  return <span ref={r}>{prefix}{v.toLocaleString('en-IN')}{suffix}</span>
}

export default function CEODashboard() {
  const { user } = useAuth()
  const { dark } = useTheme()
  const navigate = useNavigate()
  const [overview, setOverview] = useState(null)
  const [projects, setProjects] = useState([])
  const [notifs, setNotifs] = useState([])
  const [inquiries, setInquiries] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(()=>{ load() },[])

  const load = async()=>{
    try {
      const [ov,pr,nt,inq] = await Promise.all([
        API.get('/analytics/overview'),
        API.get('/projects'),
        API.get('/notifications'),
        API.get('/inquiries'),
      ])
      setOverview(ov.data); setProjects(pr.data)
      setNotifs(nt.data.filter(n=>!n.read).slice(0,8))
      setInquiries(inq.data.filter(i=>!i.read).slice(0,5))
    } catch { toast.error('Failed to load') }
    setLoading(false)
  }

  const markAllRead = async()=>{
    try { await API.patch('/notifications/read-all'); toast.success('All marked read'); load() } catch {}
  }

  const statusColor = { PENDING:'#f59e0b', IN_PROGRESS:'#3b82f6', DONE:'#22c55e', CANCELLED:'#ef4444' }

  if(loading) return (
    <div style={{ display:'flex', minHeight:'100vh', background:'var(--bg)' }}>
      <Sidebar />
      <div style={{ flex:1, marginLeft:220, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:16 }}>
        <div className="spinner" />
        <div style={{ fontSize:'0.75rem', color:'var(--text3)', letterSpacing:'0.18em' }}>LOADING DASHBOARD</div>
      </div>
    </div>
  )

  const ov = overview || {}
  const monthly = ov.monthly || []

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:'var(--bg)' }}>
      <Sidebar />
      <div style={{ flex:1, marginLeft:220, padding:'24px 28px' }}>

        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:28, flexWrap:'wrap', gap:14 }}>
          <div>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:'var(--gold2)', marginBottom:4 }}>
              👑 CEO Command Center
            </div>
            <div style={{ color:'var(--text3)', fontSize:'0.82rem' }}>
              Welcome back, <strong style={{ color:'var(--text)' }}>{user?.name}</strong> &nbsp;·&nbsp;
              {new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
            </div>
          </div>
          <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
            {notifs.length>0&&(
              <div onClick={markAllRead} style={{ padding:'7px 14px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.25)', borderRadius:9, fontSize:'0.76rem', color:'#ef4444', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:7 }}>
                <div style={{ width:8, height:8, borderRadius:'50%', background:'#ef4444', animation:'blink 1.5s infinite' }}/>
                {notifs.length} Alerts — Mark Read
              </div>
            )}
            <Link to="/ceo/chat" style={{ padding:'9px 18px', borderRadius:9, background:'rgba(124,58,237,0.12)', border:'1px solid rgba(124,58,237,0.25)', color:'#a855f7', textDecoration:'none', fontSize:'0.78rem', fontWeight:700 }}>
              💬 Messages
            </Link>
            <Link to="/ceo/projects" style={{ padding:'9px 18px', borderRadius:9, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', textDecoration:'none', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.76rem', letterSpacing:'0.05em' }}>
              + New Project
            </Link>
          </div>
        </div>

        <div className="stat-grid" style={{ marginBottom:24 }}>
          {[
            { label:'Total Revenue', val:ov.revenue?.total||0, prefix:'₹', color:'#22c55e', icon:'💰', link:'/ceo/payments' },
            { label:'Net Profit', val:ov.revenue?.profit||0, prefix:'₹', color:'#3b82f6', icon:'📈', link:'/ceo/payments' },
            { label:'Total Expenses', val:ov.revenue?.expense||0, prefix:'₹', color:'#ef4444', icon:'💸', link:'/ceo/payments' },
            { label:'Pending Amount', val:ov.revenue?.pending||0, prefix:'₹', color:'#f59e0b', icon:'⏳', link:'/ceo/payments' },
            { label:'Total Projects', val:ov.projStats?.total||0, color:'#a855f7', icon:'📋', link:'/ceo/projects' },
            { label:'In Progress', val:ov.projStats?.inProgress||0, color:'#06b6d4', icon:'⚡', link:'/ceo/projects' },
            { label:'Team Members', val:ov.counts?.employees||0, color:'#f97316', icon:'👥', link:'/ceo/team' },
            { label:'Active Clients', val:ov.counts?.clients||0, color:'#84cc16', icon:'🤝', link:'/ceo/clients' },
          ].map(s=>(
            <div key={s.label} className="stat-card" style={{ borderTop:`3px solid ${s.color}`, cursor:'pointer' }} onClick={()=>navigate(s.link)}>
              <div style={{ fontSize:'1.5rem', marginBottom:6 }}>{s.icon}</div>
              <div className="stat-num" style={{ color:s.color }}><AnimNum val={s.val} prefix={s.prefix||''}/></div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display:'flex', gap:6, marginBottom:22, flexWrap:'wrap' }}>
          {[['overview','📊 Overview'],['projects','📋 Projects'],['team','👥 Team'],['revenue','💹 Revenue'],['notifications',`🔔 Alerts${notifs.length>0?' ('+notifs.length+')':''}`]].map(([k,l])=>(
            <button key={k} onClick={()=>setActiveTab(k)} style={{ padding:'8px 18px', borderRadius:9, border:'none', background:activeTab===k?'linear-gradient(135deg,#b45309,#ea580c)':'var(--bg2)', color:activeTab===k?'#fff':'var(--text3)', cursor:'pointer', fontWeight:700, fontSize:'0.76rem', transition:'all 0.2s', boxShadow:activeTab===k?'0 4px 12px rgba(180,83,9,0.3)':'none' }}>
              {l}
            </button>
          ))}
        </div>

        {activeTab==='overview'&&(
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
            <div className="card" style={{ padding:24 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:18 }}>
                <h3 style={{ fontWeight:700, fontSize:'0.9rem', color:'var(--text)' }}>📋 Recent Projects</h3>
                <Link to="/ceo/projects" style={{ color:'var(--gold2)', fontSize:'0.74rem', textDecoration:'none', fontWeight:700 }}>View All →</Link>
              </div>
              {projects.slice(0,5).map(p=>(
                <div key={p.id} style={{ padding:'11px 0', borderBottom:'1px solid var(--border)' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:7 }}>
                    <div style={{ fontWeight:700, fontSize:'0.84rem', color:'var(--text)', flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', marginRight:10 }}>{p.title||p.name}</div>
                    <span style={{ padding:'2px 9px', borderRadius:999, fontSize:'0.62rem', fontWeight:700, background:`${statusColor[p.status]||'#64748b'}18`, color:statusColor[p.status]||'#64748b', flexShrink:0 }}>{p.status}</span>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <div className="progress-bar" style={{ flex:1 }}><div className="progress-fill" style={{ width:`${p.progress||0}%` }}/></div>
                    <span style={{ fontSize:'0.64rem', color:'var(--text3)', flexShrink:0 }}>{p.progress||0}%</span>
                    <span style={{ fontSize:'0.64rem', color:'var(--gold2)', fontWeight:700, flexShrink:0 }}>₹{(p.budget||0).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              ))}
              {projects.length===0&&<div style={{ textAlign:'center', color:'var(--text3)', fontSize:'0.83rem', padding:'20px 0' }}>No projects yet</div>}
            </div>

            <div className="card" style={{ padding:24 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:18 }}>
                <h3 style={{ fontWeight:700, fontSize:'0.9rem', color:'var(--text)' }}>📩 New Inquiries</h3>
                <Link to="/ceo/inquiries" style={{ color:'var(--gold2)', fontSize:'0.74rem', textDecoration:'none', fontWeight:700 }}>View All →</Link>
              </div>
              {inquiries.map(inq=>(
                <div key={inq.id} style={{ padding:'11px 0', borderBottom:'1px solid var(--border)' }}>
                  <div style={{ fontWeight:700, fontSize:'0.84rem', color:'var(--text)' }}>{inq.name}</div>
                  <div style={{ fontSize:'0.7rem', color:'var(--text3)', marginTop:2 }}>📞 {inq.phone} · 📧 {inq.email}</div>
                  {inq.service&&<span className="badge badge-blue" style={{ marginTop:5, display:'inline-block', fontSize:'0.62rem' }}>{inq.service}</span>}
                </div>
              ))}
              {inquiries.length===0&&<div style={{ textAlign:'center', color:'var(--text3)', fontSize:'0.83rem', padding:'20px 0' }}>No new inquiries!</div>}
            </div>

            <div className="card" style={{ padding:24 }}>
              <h3 style={{ fontWeight:700, fontSize:'0.9rem', color:'var(--text)', marginBottom:18 }}>💹 6-Month Revenue</h3>
              <div style={{ display:'flex', alignItems:'flex-end', gap:8, height:110 }}>
                {monthly.map((m,i)=>{
                  const maxR=Math.max(...monthly.map(x=>x.revenue),1)
                  const h=Math.max(6,Math.round((m.revenue/maxR)*90))
                  return (
                    <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
                      <div style={{ fontSize:'0.52rem', color:'var(--gold2)', fontWeight:700 }}>{m.revenue>=1000?Math.round(m.revenue/1000)+'k':m.revenue||'0'}</div>
                      <div style={{ width:'100%', height:h+'px', background:'linear-gradient(180deg,#f59e0b,#ea580c)', borderRadius:'4px 4px 0 0', minHeight:4 }}/>
                      <div style={{ fontSize:'0.52rem', color:'var(--text3)' }}>{m.month}</div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="card" style={{ padding:24 }}>
              <h3 style={{ fontWeight:700, fontSize:'0.9rem', color:'var(--text)', marginBottom:18 }}>🔔 Recent Alerts</h3>
              {notifs.slice(0,5).map(n=>(
                <div key={n.id} style={{ display:'flex', gap:10, padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
                  <div style={{ width:8, height:8, borderRadius:'50%', background:'#ef4444', flexShrink:0, marginTop:5, animation:'blink 1.5s infinite' }}/>
                  <div>
                    <div style={{ fontSize:'0.82rem', color:'var(--text)' }}>{n.title||n.message}</div>
                    <div style={{ fontSize:'0.66rem', color:'var(--text3)', marginTop:3 }}>{new Date(n.createdAt).toLocaleString('en-IN')}</div>
                  </div>
                </div>
              ))}
              {notifs.length===0&&<div style={{ textAlign:'center', color:'var(--text3)', fontSize:'0.83rem', padding:'20px 0' }}>All caught up! ✓</div>}
            </div>
          </div>
        )}

        {activeTab==='projects'&&(
          <div className="card" style={{ padding:24 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
              <h3 style={{ fontWeight:700, fontSize:'0.95rem', color:'var(--gold2)' }}>📋 All Projects</h3>
              <Link to="/ceo/projects" style={{ padding:'8px 18px', borderRadius:9, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', textDecoration:'none', fontWeight:700, fontSize:'0.74rem' }}>Manage →</Link>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20 }}>
              {[['Pending',ov.projStats?.pending||0,'#f59e0b'],['In Progress',ov.projStats?.inProgress||0,'#3b82f6'],['Completed',ov.projStats?.done||0,'#22c55e'],['Cancelled',ov.projStats?.cancelled||0,'#ef4444']].map(([l,v,c])=>(
                <div key={l} style={{ padding:'14px', borderRadius:12, background:`${c}10`, border:`1px solid ${c}25`, textAlign:'center' }}>
                  <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.4rem', color:c }}>{v}</div>
                  <div style={{ fontSize:'0.66rem', color:'var(--text3)', fontWeight:700, textTransform:'uppercase', marginTop:3 }}>{l}</div>
                </div>
              ))}
            </div>
            <div style={{ overflowX:'auto' }}>
              <table className="table">
                <thead><tr>{['Project','Status','Progress','Budget','Deadline'].map(h=><th key={h}>{h}</th>)}</tr></thead>
                <tbody>
                  {projects.map(p=>(
                    <tr key={p.id}>
                      <td style={{ fontWeight:700, maxWidth:180, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.title||p.name}</td>
                      <td><span style={{ padding:'2px 9px', borderRadius:999, fontSize:'0.64rem', fontWeight:700, background:`${statusColor[p.status]||'#64748b'}18`, color:statusColor[p.status]||'#64748b' }}>{p.status}</span></td>
                      <td style={{ minWidth:110 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div className="progress-bar" style={{ flex:1 }}><div className="progress-fill" style={{ width:`${p.progress||0}%` }}/></div>
                          <span style={{ fontSize:'0.64rem', color:'var(--text3)' }}>{p.progress||0}%</span>
                        </div>
                      </td>
                      <td style={{ color:'var(--gold2)', fontWeight:700 }}>₹{(p.budget||0).toLocaleString('en-IN')}</td>
                      <td style={{ color:'var(--text3)' }}>{p.deadline?new Date(p.deadline).toLocaleDateString('en-IN'):'—'}</td>
                    </tr>
                  ))}
                  {projects.length===0&&<tr><td colSpan={5} style={{ textAlign:'center', padding:'30px', color:'var(--text3)' }}>No projects yet</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab==='team'&&(
          <div className="card" style={{ padding:24 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
              <h3 style={{ fontWeight:700, fontSize:'0.95rem', color:'var(--gold2)' }}>🏆 Employee Performance Scores</h3>
              <Link to="/ceo/team" style={{ color:'var(--gold2)', textDecoration:'none', fontWeight:700, fontSize:'0.74rem' }}>Manage Team →</Link>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))', gap:14 }}>
              {(ov.empPerf||[]).map((emp,i)=>{
                const sc=emp.score>=80?'#22c55e':emp.score>=60?'#f59e0b':'#ef4444'
                const medal=i===0?'🥇':i===1?'🥈':i===2?'🥉':'⭐'
                return (
                  <div key={emp.id} className="card" style={{ padding:18 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10 }}>
                      <div>
                        <div style={{ fontWeight:700, fontSize:'0.86rem', color:'var(--text)' }}>{medal} {emp.name}</div>
                        <div style={{ fontSize:'0.68rem', color:'var(--text3)' }}>{emp.designation||emp.role}</div>
                      </div>
                      <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.3rem', color:sc }}>{emp.score}</div>
                    </div>
                    <div style={{ height:6, background:'var(--bg3)', borderRadius:3, overflow:'hidden', marginBottom:10 }}>
                      <div style={{ height:'100%', width:emp.score+'%', background:`linear-gradient(90deg,${sc},${sc}aa)`, borderRadius:3 }}/>
                    </div>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:6 }}>
                      {[['Completed',emp.completed],['Total',emp.totalProjects],['Attend.',emp.attRate+'%']].map(([l,v])=>(
                        <div key={l} style={{ textAlign:'center', padding:'6px', borderRadius:8, background:'var(--bg2)' }}>
                          <div style={{ fontWeight:700, fontSize:'0.78rem', color:'var(--text)' }}>{v}</div>
                          <div style={{ fontSize:'0.58rem', color:'var(--text3)', textTransform:'uppercase' }}>{l}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
              {!(ov.empPerf?.length)&&<div style={{ gridColumn:'1/-1', textAlign:'center', color:'var(--text3)', padding:'30px 0' }}>No team members yet</div>}
            </div>
          </div>
        )}

        {activeTab==='revenue'&&(
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
            <div className="card" style={{ padding:24 }}>
              <h3 style={{ fontWeight:700, fontSize:'0.9rem', color:'var(--gold2)', marginBottom:18 }}>💰 Revenue Summary</h3>
              {[['Gross Revenue',ov.revenue?.total||0,'#22c55e','📈'],['Total Expenses',ov.revenue?.expense||0,'#ef4444','📉'],['Net Profit',ov.revenue?.profit||0,'#3b82f6','💰'],['Pending',ov.revenue?.pending||0,'#f59e0b','⏳']].map(([l,v,c,ic])=>(
                <div key={l} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'14px 0', borderBottom:'1px solid var(--border)' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ width:34, height:34, borderRadius:9, background:`${c}12`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1rem' }}>{ic}</div>
                    <span style={{ fontSize:'0.84rem', color:'var(--text)', fontWeight:600 }}>{l}</span>
                  </div>
                  <span style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1rem', color:c }}>₹{v.toLocaleString('en-IN')}</span>
                </div>
              ))}
              <Link to="/ceo/payments" style={{ display:'block', marginTop:16, padding:'12px', borderRadius:10, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', textDecoration:'none', textAlign:'center', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.76rem' }}>
                💳 Payment Manager →
              </Link>
            </div>
            <div className="card" style={{ padding:24 }}>
              <h3 style={{ fontWeight:700, fontSize:'0.9rem', color:'var(--gold2)', marginBottom:18 }}>📅 Monthly Breakdown</h3>
              {monthly.map((m,i)=>(
                <div key={i} style={{ padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5 }}>
                    <span style={{ fontWeight:700, fontSize:'0.82rem', color:'var(--text)' }}>{m.month}</span>
                    <div style={{ display:'flex', gap:10 }}>
                      <span style={{ fontSize:'0.72rem', color:'#22c55e', fontWeight:700 }}>+₹{m.revenue.toLocaleString('en-IN')}</span>
                      <span style={{ fontSize:'0.72rem', color:'#ef4444', fontWeight:700 }}>-₹{m.expense.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                  <div style={{ display:'flex', height:5, borderRadius:3, overflow:'hidden', gap:1 }}>
                    <div style={{ flex:m.revenue||0.1, background:'#22c55e', borderRadius:3 }}/>
                    <div style={{ flex:m.expense||0.01, background:'#ef4444', borderRadius:3 }}/>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab==='notifications'&&(
          <div className="card" style={{ padding:24 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
              <h3 style={{ fontWeight:700, fontSize:'0.95rem', color:'var(--gold2)' }}>🔔 All Notifications</h3>
              {notifs.length>0&&<button onClick={markAllRead} style={{ padding:'7px 16px', borderRadius:8, background:'var(--bg2)', border:'1px solid var(--border)', color:'var(--gold2)', cursor:'pointer', fontSize:'0.74rem', fontWeight:700 }}>✓ Mark All Read</button>}
            </div>
            {notifs.length===0&&<div style={{ textAlign:'center', padding:'40px 0', color:'var(--text3)', fontSize:'0.84rem' }}>🎉 All caught up!</div>}
            {notifs.map(n=>(
              <div key={n.id} style={{ display:'flex', gap:12, padding:'13px 0', borderBottom:'1px solid var(--border)' }}>
                <div style={{ width:10, height:10, borderRadius:'50%', background:'#ef4444', flexShrink:0, marginTop:4, animation:'blink 1.5s infinite' }}/>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:'0.84rem', color:'var(--text)', fontWeight:600 }}>{n.title||n.message}</div>
                  {n.body&&<div style={{ fontSize:'0.76rem', color:'var(--text3)', marginTop:3 }}>{n.body}</div>}
                  <div style={{ fontSize:'0.65rem', color:'var(--text3)', marginTop:3 }}>{new Date(n.createdAt).toLocaleString('en-IN')}</div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
