import React, { useState, useEffect } from 'react'
import Sidebar from '../../components/Sidebar'
import API from '../../utils/api'
import { useTheme } from '../../context/ThemeContext'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'

export default function CEOClients() {
  const { dark } = useTheme()
  const [clients, setClients]   = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading]   = useState(true)
  const [selected, setSelected] = useState(null)

  const bg   = dark?'#080912':'#f1f5f9'
  const card = dark?'#0f1018':'#ffffff'
  const card2= dark?'#14151f':'#f8fafc'
  const bdr  = dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.08)'
  const tx   = dark?'#f1f5f9':'#0f172a'
  const tx2  = dark?'#94a3b8':'#64748b'
  const gold = dark?'#fbbf24':'#b45309'
  const gBg  = dark?'rgba(251,191,36,0.08)':'rgba(180,83,9,0.05)'

  useEffect(() => { load() }, [])

  const load = async () => {
    setLoading(true)
    try {
      const [c, p] = await Promise.all([
        API.get('/users/clients'),
        API.get('/projects'),
      ])
      setClients(c.data || [])
      setProjects(p.data || [])
    } catch { toast.error('Failed to load clients') }
    setLoading(false)
  }

  // FIX: match using both client_id (Supabase) and clientId (old)
  const clientProjects = (clientId) =>
    projects.filter(p => (p.client_id || p.clientId) === clientId)

  // FIX: proper date formatting
  const fmtDate = (val) => {
    if (!val) return '—'
    try {
      const d = new Date(val)
      if (isNaN(d.getTime())) return '—'
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    } catch { return '—' }
  }

  const SC = { PENDING:'#f59e0b', IN_PROGRESS:'#3b82f6', DONE:'#22c55e', CANCELLED:'#ef4444' }

  if (loading) return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, display:'flex', alignItems:'center', justifyContent:'center' }}>
        <div className="spinner"/>
      </div>
    </div>
  )

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, padding:28, overflowY:'auto' }}>

        <div style={{ marginBottom:24 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:gold }}>🤝 Clients</div>
          <div style={{ color:tx2, fontSize:'0.82rem', marginTop:4 }}>{clients.length} registered clients</div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))', gap:18 }}>
          {clients.map(c => {
            const cProjs = clientProjects(c.id)
            const isSelected = selected?.id === c.id
            return (
              <div key={c.id} style={{
                borderRadius:18, background:card, border:`1.5px solid ${isSelected?gold:bdr}`,
                overflow:'hidden', transition:'all 0.2s', cursor:'pointer'
              }}
                onClick={() => setSelected(isSelected ? null : c)}
                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.borderColor=`${gold}40` }}
                onMouseLeave={e => { if (!isSelected) e.currentTarget.style.borderColor=bdr }}>

                {/* Top color bar */}
                <div style={{ height:3, background:'linear-gradient(90deg,#10b981,#059669)' }}/>

                <div style={{ padding:'20px 22px' }}>
                  {/* Client header */}
                  <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:16 }}>
                    <div style={{ width:50, height:50, borderRadius:'50%', background:'rgba(16,185,129,0.1)', border:'2px solid rgba(16,185,129,0.3)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.3rem', fontWeight:700, color:'#10b981', flexShrink:0, overflow:'hidden' }}>
                      {c.avatar
                        ? <img src={c.avatar} alt="" style={{ width:'100%', height:'100%', objectFit:'cover', borderRadius:'50%' }} onError={e=>e.target.style.display='none'}/>
                        : c.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight:800, fontSize:'0.95rem', color:tx, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{c.name}</div>
                      {c.company && <div style={{ fontSize:'0.72rem', color:tx2, marginTop:2 }}>🏢 {c.company}</div>}
                    </div>
                    <div style={{ padding:'3px 10px', borderRadius:999, fontSize:'0.6rem', fontWeight:700, background:`${cProjs.length>0?'rgba(16,185,129,0.12)':'rgba(100,116,139,0.1)'}`, color:cProjs.length>0?'#10b981':'#94a3b8', border:`1px solid ${cProjs.length>0?'rgba(16,185,129,0.25)':'rgba(100,116,139,0.15)'}`, flexShrink:0 }}>
                      {cProjs.length} project{cProjs.length!==1?'s':''}
                    </div>
                  </div>

                  {/* Info */}
                  <div style={{ display:'flex', flexDirection:'column', gap:5, marginBottom:16 }}>
                    <div style={{ fontSize:'0.76rem', color:tx2, display:'flex', alignItems:'center', gap:7 }}>
                      <span>📧</span> {c.email}
                    </div>
                    {c.phone && <div style={{ fontSize:'0.76rem', color:tx2, display:'flex', alignItems:'center', gap:7 }}>
                      <span>📞</span> {c.phone}
                    </div>}
                    {(c.address || c.company) && <div style={{ fontSize:'0.74rem', color:tx2, display:'flex', alignItems:'center', gap:7 }}>
                      <span>📍</span> {c.address || c.company}
                    </div>}
                    <div style={{ fontSize:'0.74rem', color:tx2, display:'flex', alignItems:'center', gap:7 }}>
                      <span>📅</span> Joined: {fmtDate(c.created_at || c.createdAt)}
                    </div>
                  </div>

                  {/* Projects preview */}
                  {cProjs.length > 0 ? (
                    <div style={{ background:card2, borderRadius:10, padding:'12px 14px', border:`1px solid ${bdr}` }}>
                      <div style={{ fontSize:'0.63rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:8 }}>
                        Assigned Projects
                      </div>
                      {cProjs.slice(0,3).map(p => (
                        <div key={p.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'5px 0', borderBottom:`1px solid ${bdr}` }}>
                          <div style={{ fontSize:'0.76rem', color:tx, fontWeight:600, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', marginRight:8 }}>{p.title}</div>
                          <span style={{ padding:'1px 8px', borderRadius:999, fontSize:'0.58rem', fontWeight:700, background:`${SC[p.status]||'#94a3b8'}18`, color:SC[p.status]||'#94a3b8', flexShrink:0 }}>{p.status?.replace('_',' ')}</span>
                        </div>
                      ))}
                      {cProjs.length > 3 && <div style={{ fontSize:'0.68rem', color:tx2, marginTop:6, textAlign:'center' }}>+{cProjs.length-3} more projects</div>}
                    </div>
                  ) : (
                    <div style={{ padding:'10px 14px', borderRadius:10, background:card2, border:`1px dashed ${bdr}`, textAlign:'center', color:tx2, fontSize:'0.76rem' }}>
                      No projects assigned yet
                    </div>
                  )}
                </div>

                {/* Expanded detail */}
                {isSelected && (
                  <div style={{ padding:'16px 22px', borderTop:`1px solid ${bdr}`, background:dark?'rgba(255,255,255,0.02)':'rgba(0,0,0,0.02)' }}>
                    <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.78rem', color:gold, marginBottom:12 }}>◆ Project Details</div>
                    {cProjs.map(p => (
                      <div key={p.id} style={{ marginBottom:10, padding:'11px 13px', borderRadius:10, background:card, border:`1px solid ${bdr}` }}>
                        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                          <div style={{ fontWeight:700, fontSize:'0.82rem', color:tx }}>{p.title}</div>
                          <span style={{ fontSize:'0.62rem', fontWeight:700, color:gold }}>₹{(p.budget||0).toLocaleString('en-IN')}</span>
                        </div>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div style={{ flex:1, height:5, background:dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.07)', borderRadius:3, overflow:'hidden' }}>
                            <div style={{ height:'100%', width:`${p.progress||0}%`, background:`${SC[p.status]||'#64748b'}`, borderRadius:3 }}/>
                          </div>
                          <span style={{ fontSize:'0.62rem', color:tx2 }}>{p.progress||0}%</span>
                        </div>
                      </div>
                    ))}
                    {cProjs.length === 0 && <div style={{ color:tx2, fontSize:'0.78rem', textAlign:'center', padding:'8px 0' }}>No projects yet</div>}
                  </div>
                )}
              </div>
            )
          })}
          {clients.length === 0 && (
            <div style={{ gridColumn:'1/-1', padding:60, textAlign:'center', background:card, borderRadius:18, border:`1px dashed ${bdr}`, color:tx2 }}>
              <div style={{ fontSize:'3rem', marginBottom:12 }}>🤝</div>
              <div style={{ fontWeight:700, fontSize:'0.95rem', color:tx, marginBottom:6 }}>No clients yet</div>
              <div style={{ fontSize:'0.8rem' }}>Share the registration link to onboard clients</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
