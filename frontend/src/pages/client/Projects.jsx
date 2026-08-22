import React, { useState, useEffect } from 'react'
import API from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'

export default function ClientProjects() {
  const { user } = useAuth()
  const { dark } = useTheme()
  const [projects, setProjects]     = useState([])
  const [loading, setLoading]       = useState(true)
  const [selected, setSelected]     = useState(null)
  const [detail, setDetail]         = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [filter, setFilter]         = useState('ALL')
  const [payProofFile, setPayProofFile] = useState(null)
  const [payProofMilestone, setPayProofMilestone] = useState(null)
  const [uploading, setUploading]   = useState(false)

  const bg   = dark?'#080912':'#f1f5f9'
  const card = dark?'#0f1018':'#ffffff'
  const card2= dark?'#14151f':'#f8fafc'
  const bdr  = dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.08)'
  const tx   = dark?'#f1f5f9':'#0f172a'
  const tx2  = dark?'#94a3b8':'#64748b'
  const gold = dark?'#fbbf24':'#b45309'
  const gBg  = dark?'rgba(251,191,36,0.08)':'rgba(180,83,9,0.05)'
  const gBdr = dark?'rgba(251,191,36,0.18)':'rgba(180,83,9,0.14)'
  const inp  = { width:'100%', padding:'9px 13px', background:card2, border:`1.5px solid ${bdr}`, borderRadius:9, color:tx, fontSize:'0.83rem', outline:'none', fontFamily:"'Raleway',sans-serif", boxSizing:'border-box' }

  const SC = { PENDING:'#f59e0b', IN_PROGRESS:'#3b82f6', DONE:'#22c55e', CANCELLED:'#ef4444' }
  const PC = { HIGH:'#ef4444', MEDIUM:'#f59e0b', LOW:'#22c55e' }
  const today = new Date().toISOString().split('T')[0]
  const UPI_ID = 'arvikatech@upi'

  useEffect(() => { load() }, [])

  const load = async () => {
    setLoading(true)
    try {
      const r = await API.get('/projects')
      setProjects(r.data || [])
    } catch { toast.error('Failed to load projects') }
    setLoading(false)
  }

  const openDetail = async (proj) => {
    setSelected(proj)
    setLoadingDetail(true)
    setDetail(null)
    try {
      const r = await API.get(`/projects/${proj.id}`)
      setDetail(r.data)
    } catch { setDetail(proj) }
    setLoadingDetail(false)
  }

  // Upload payment proof for a milestone
  const uploadPaymentProof = async (milestone) => {
    if (!payProofFile) return toast.error('Please select a payment screenshot first')
    if (!detail) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('proof', payProofFile)                                  // 'proof' = multer field name
      fd.append('projectId', detail.id || '')
      fd.append('projectName', detail.title || '')
      fd.append('milestoneLabel', milestone.milestone || milestone.milestone_name || 'Payment')
      fd.append('amount', String(milestone.amount || 0))
      const res = await API.post('/payments/submit-proof', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      toast.success(res.data?.message || '✅ Payment proof submitted! CEO will verify shortly.')
      setPayProofFile(null)
      setPayProofMilestone(null)
    } catch (e) {
      const errMsg = e.response?.data?.error || 'Upload failed'
      toast.error(`❌ ${errMsg}`)
      console.error('Upload error:', e.response?.data)
    }
    setUploading(false)
  }

  const filtered = filter === 'ALL' ? projects : projects.filter(p => p.status === filter)

  const fmtDate = (v) => {
    if (!v) return '—'
    try { return new Date(v).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'2-digit' }) }
    catch { return '—' }
  }

  const safe = (v, def=[]) => {
    if (!v) return def
    if (Array.isArray(v)) return v
    try { return typeof v === 'string' ? JSON.parse(v) : v }
    catch { return def }
  }

  if (loading) return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:14 }}>
        <div className="spinner"/>
        <div style={{ color:tx2, fontSize:'0.8rem' }}>Loading your projects...</div>
      </div>
    </div>
  )

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, padding:28, overflowY:'auto' }}>

        <div style={{ marginBottom:24 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:gold }}>📋 My Projects</div>
          <div style={{ color:tx2, fontSize:'0.82rem', marginTop:4 }}>Track your project progress, checklist & payments</div>
        </div>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))', gap:12, marginBottom:22 }}>
          {[
            { l:'Total', v:projects.length, c:'#3b82f6', i:'📋' },
            { l:'In Progress', v:projects.filter(p=>p.status==='IN_PROGRESS').length, c:'#f59e0b', i:'⚡' },
            { l:'Completed', v:projects.filter(p=>p.status==='DONE').length, c:'#22c55e', i:'✅' },
            { l:'Pending', v:projects.filter(p=>p.status==='PENDING').length, c:'#a855f7', i:'🕐' },
          ].map(s => (
            <div key={s.l} style={{ padding:'16px 14px', borderRadius:14, background:card, border:`1px solid ${bdr}`, borderTop:`3px solid ${s.c}` }}>
              <div style={{ fontSize:'1.3rem', marginBottom:5 }}>{s.i}</div>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.4rem', color:s.c }}>{s.v}</div>
              <div style={{ fontSize:'0.65rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', marginTop:3 }}>{s.l}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={{ display:'flex', gap:7, marginBottom:18, flexWrap:'wrap' }}>
          {['ALL','PENDING','IN_PROGRESS','DONE','CANCELLED'].map(f => (
            <button key={f} onClick={()=>setFilter(f)} style={{ padding:'6px 15px', borderRadius:999, border:`1.5px solid ${filter===f?gold:bdr}`, background:filter===f?gBg:'transparent', color:filter===f?gold:tx2, cursor:'pointer', fontWeight:700, fontSize:'0.7rem', transition:'all 0.18s' }}>
              {f==='ALL'?`All (${projects.length})`:f.replace('_',' ')}
            </button>
          ))}
        </div>

        {/* SPLIT VIEW */}
        <div style={{ display:'grid', gridTemplateColumns:selected?'380px 1fr':'1fr', gap:20, alignItems:'start' }}>

          {/* Project Cards */}
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {filtered.length === 0 && (
              <div style={{ padding:40, textAlign:'center', background:card, borderRadius:16, border:`1px dashed ${bdr}`, color:tx2 }}>
                <div style={{ fontSize:'2.5rem', marginBottom:12 }}>📋</div>
                <div style={{ fontWeight:700, fontSize:'0.9rem', color:tx, marginBottom:6 }}>No projects yet</div>
                <div style={{ fontSize:'0.78rem' }}>Your CEO will assign projects soon</div>
              </div>
            )}
            {filtered.map(p => {
              const isSel = selected?.id === p.id
              const overdue = p.deadline && p.deadline.slice(0,10) < today && p.status !== 'DONE'
              return (
                <div key={p.id} onClick={()=>openDetail(p)} style={{
                  borderRadius:16, background:card, border:`1.5px solid ${isSel?gold:bdr}`,
                  overflow:'hidden', cursor:'pointer', transition:'all 0.2s',
                  boxShadow:isSel?`0 0 0 2px ${gold}25`:'none'
                }}
                  onMouseEnter={e=>{ if(!isSel) e.currentTarget.style.borderColor=`${gold}40` }}
                  onMouseLeave={e=>{ if(!isSel) e.currentTarget.style.borderColor=bdr }}>

                  {/* Thumbnail */}
                  {p.thumbnail && (
                    <div style={{ overflow:'hidden' }}>
                      <img src={p.thumbnail} alt="" style={{ width:'100%', height:'auto', maxHeight:200, objectFit:'contain', display:'block' }}/>
                    </div>
                  )}
                  {!p.thumbnail && (
                    <div style={{ height:5, background:`linear-gradient(90deg,${SC[p.status]||'#64748b'},${SC[p.status]||'#64748b'}80)` }}/>
                  )}

                  <div style={{ padding:'16px 18px' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
                      <div style={{ fontWeight:800, fontSize:'0.9rem', color:tx, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', marginRight:10 }}>{p.title}</div>
                      <div style={{ display:'flex', gap:5, flexShrink:0 }}>
                        <span style={{ padding:'2px 8px', borderRadius:999, fontSize:'0.6rem', fontWeight:700, background:`${SC[p.status]||'#94a3b8'}18`, color:SC[p.status]||'#94a3b8' }}>{p.status?.replace('_',' ')}</span>
                      </div>
                    </div>

                    {p.description && <div style={{ fontSize:'0.74rem', color:tx2, marginBottom:10, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.description}</div>}

                    {/* Progress */}
                    <div style={{ marginBottom:10 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                        <span style={{ fontSize:'0.63rem', color:tx2 }}>Progress</span>
                        <span style={{ fontSize:'0.63rem', color:gold, fontWeight:800 }}>{p.progress||0}%</span>
                      </div>
                      <div style={{ height:6, background:dark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)', borderRadius:3, overflow:'hidden' }}>
                        <div style={{ height:'100%', width:`${p.progress||0}%`, background:`${SC[p.status]||'#64748b'}`, borderRadius:3, transition:'width 0.5s' }}/>
                      </div>
                    </div>

                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <div style={{ fontSize:'0.68rem', color:gold, fontFamily:"'Cinzel',serif", fontWeight:700 }}>₹{(p.budget||0).toLocaleString('en-IN')}</div>
                      {p.deadline && <div style={{ fontSize:'0.64rem', color:overdue?'#ef4444':tx2, fontWeight:overdue?700:400 }}>
                        {overdue?'⚠️ ':'📅 '}{fmtDate(p.deadline)}
                      </div>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Detail Panel */}
          {selected && (
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              {loadingDetail ? (
                <div style={{ padding:60, textAlign:'center', background:card, borderRadius:18, border:`1px solid ${bdr}` }}>
                  <div className="spinner" style={{ margin:'0 auto' }}/>
                  <div style={{ color:tx2, fontSize:'0.8rem', marginTop:14 }}>Loading details...</div>
                </div>
              ) : detail && (
                <>
                  {/* Header */}
                  <div style={{ padding:24, borderRadius:18, background:card, border:`1px solid ${bdr}` }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
                      <div>
                        <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.1rem', color:gold }}>{detail.title}</div>
                        <div style={{ display:'flex', gap:8, marginTop:8, flexWrap:'wrap' }}>
                          <span style={{ padding:'3px 10px', borderRadius:999, fontSize:'0.65rem', fontWeight:700, background:`${SC[detail.status]}18`, color:SC[detail.status], border:`1px solid ${SC[detail.status]}30` }}>{detail.status?.replace('_',' ')}</span>
                          {detail.category && <span style={{ padding:'3px 10px', borderRadius:999, fontSize:'0.65rem', fontWeight:700, background:'rgba(59,130,246,0.1)', color:'#3b82f6', border:'1px solid rgba(59,130,246,0.2)' }}>{detail.category}</span>}
                          {detail.priority && <span style={{ padding:'3px 10px', borderRadius:999, fontSize:'0.65rem', fontWeight:700, background:`${PC[detail.priority]}18`, color:PC[detail.priority] }}>{detail.priority}</span>}
                        </div>
                      </div>
                      <button onClick={()=>setSelected(null)} style={{ width:30, height:30, borderRadius:'50%', background:card2, border:`1px solid ${bdr}`, cursor:'pointer', color:tx2, fontSize:'1rem' }}>✕</button>
                    </div>

                    {/* Thumbnail */}
                    {detail.thumbnail && (
                      <div style={{ borderRadius:12, overflow:'hidden', marginBottom:16 }}>
                        <img src={detail.thumbnail} alt="" style={{ width:'100%', height:'auto', maxHeight:280, objectFit:'contain', display:'block' }}/>
                      </div>
                    )}

                    {detail.description && (
                      <div style={{ padding:'11px 13px', borderRadius:9, background:card2, border:`1px solid ${bdr}`, marginBottom:12 }}>
                        <div style={{ fontSize:'0.6rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Description</div>
                        <div style={{ fontSize:'0.82rem', color:tx, lineHeight:1.7 }}>{detail.description}</div>
                      </div>
                    )}

                    {/* Info grid */}
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:9, marginBottom:14 }}>
                      {[
                        ['💰 Budget', `₹${(detail.budget||0).toLocaleString('en-IN')}`],
                        ['📅 Deadline', fmtDate(detail.deadline)],
                        ['📊 Progress', `${detail.progress||0}%`],
                        ['🏷 Category', detail.category||'—'],
                      ].map(([l,v]) => (
                        <div key={l} style={{ padding:'10px 12px', borderRadius:9, background:card2, border:`1px solid ${bdr}` }}>
                          <div style={{ fontSize:'0.58rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:4 }}>{l}</div>
                          <div style={{ fontSize:'0.84rem', color:tx, fontWeight:700 }}>{v}</div>
                        </div>
                      ))}
                    </div>

                    {/* Full progress bar */}
                    <div style={{ padding:'12px 14px', borderRadius:9, background:card2, border:`1px solid ${bdr}` }}>
                      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
                        <span style={{ fontSize:'0.72rem', color:tx2, fontWeight:600 }}>Overall Progress</span>
                        <span style={{ fontFamily:"'Cinzel',serif", fontWeight:900, color:SC[detail.status]||gold }}>{detail.progress||0}%</span>
                      </div>
                      <div style={{ height:10, background:dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.07)', borderRadius:5, overflow:'hidden' }}>
                        <div style={{ height:'100%', width:`${detail.progress||0}%`, background:`linear-gradient(90deg,${SC[detail.status]||gold},${SC[detail.status]||gold}aa)`, borderRadius:5, transition:'width 0.6s' }}/>
                      </div>
                    </div>
                  </div>

                  {/* Checklist */}
                  {(() => {
                    const checklist = safe(detail.checklist, [])
                    if (!checklist.length) return null
                    return (
                      <div style={{ padding:22, borderRadius:18, background:card, border:`1px solid ${bdr}` }}>
                        <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold, marginBottom:16 }}>
                          ✅ Project Checklist ({checklist.filter(c=>c.workStatus==='completed').length}/{checklist.length} done)
                        </div>
                        {checklist.map((item, i) => {
                          const ws = item.workStatus || 'pending'
                          const wsColor = ws==='completed'?'#22c55e':ws==='inprogress'?'#3b82f6':'#94a3b8'
                          const ps = item.paymentStatus || 'pending'
                          return (
                            <div key={item.id||i} style={{ padding:'12px 14px', borderRadius:10, background:card2, border:`1px solid ${bdr}`, marginBottom:8 }}>
                              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:6 }}>
                                <div style={{ fontWeight:700, fontSize:'0.84rem', color:tx, flex:1 }}>{item.task || `Task ${i+1}`}</div>
                                <div style={{ display:'flex', gap:6, flexShrink:0, marginLeft:10 }}>
                                  <span style={{ padding:'2px 8px', borderRadius:999, fontSize:'0.6rem', fontWeight:700, background:`${wsColor}15`, color:wsColor, border:`1px solid ${wsColor}25` }}>
                                    {ws==='completed'?'✅ Done':ws==='inprogress'?'⚡ In Progress':'⏳ Pending'}
                                  </span>
                                  <span style={{ padding:'2px 8px', borderRadius:999, fontSize:'0.6rem', fontWeight:700, background:ps==='paid'?'rgba(34,197,94,0.1)':'rgba(245,158,11,0.1)', color:ps==='paid'?'#22c55e':'#f59e0b', border:`1px solid ${ps==='paid'?'rgba(34,197,94,0.25)':'rgba(245,158,11,0.25)'}` }}>
                                    {ps==='paid'?'💳 Paid':'💰 Unpaid'}
                                  </span>
                                </div>
                              </div>
                              <div style={{ display:'flex', gap:14, fontSize:'0.7rem', color:tx2, flexWrap:'wrap' }}>
                                {item.amount && <span>💰 ₹{Number(item.amount||0).toLocaleString('en-IN')}</span>}
                                {item.dueDate && <span>📅 Due: {fmtDate(item.dueDate)}</span>}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )
                  })()}

                  {/* Payment Plan + UPI Pay */}
                  {(() => {
                    const plan = safe(detail.payment_plan || detail.paymentPlan, [])
                    if (!plan.length) return null
                    return (
                      <div style={{ padding:22, borderRadius:18, background:card, border:`1px solid ${bdr}` }}>
                        <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold, marginBottom:16 }}>
                          💳 Payment Plan
                        </div>

                        {plan.map((m, i) => {
                          const isPaid = m.status === 'paid' || m.status === 'verified'
                          const isUploading = payProofMilestone?.id === (m.id || i)
                          return (
                            <div key={m.id||i} style={{ padding:'14px 16px', borderRadius:12, background:card2, border:`1px solid ${isPaid?'rgba(34,197,94,0.25)':bdr}`, marginBottom:10 }}>
                              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
                                <div>
                                  <div style={{ fontWeight:700, fontSize:'0.85rem', color:tx }}>{m.milestone || `Milestone ${i+1}`}</div>
                                  <div style={{ fontSize:'0.7rem', color:tx2, marginTop:3 }}>Due: {fmtDate(m.dueDate)}</div>
                                </div>
                                <div style={{ textAlign:'right' }}>
                                  <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'0.95rem', color:isPaid?'#22c55e':gold }}>₹{Number(m.amount||0).toLocaleString('en-IN')}</div>
                                  <span style={{ fontSize:'0.62rem', fontWeight:700, color:isPaid?'#22c55e':'#f59e0b' }}>{isPaid?'✅ Paid':'⏳ Pending'}</span>
                                </div>
                              </div>

                              {!isPaid && (
                                <div style={{ borderTop:`1px solid ${bdr}`, paddingTop:10, marginTop:4 }}>
                                  <div style={{ fontSize:'0.72rem', color:tx2, marginBottom:8 }}>
                                    Pay via UPI: <strong style={{ color:gold, fontFamily:'monospace' }}>{UPI_ID}</strong>
                                    <br/>
                                    <span style={{ fontSize:'0.65rem' }}>After paying, upload screenshot below:</span>
                                  </div>

                                  {!isUploading ? (
                                    <button onClick={()=>setPayProofMilestone({id:(m.id||i), ...m})} style={{ padding:'7px 14px', borderRadius:8, background:gBg, border:`1px solid ${gBdr}`, color:gold, cursor:'pointer', fontSize:'0.72rem', fontWeight:700 }}>
                                      📷 Upload Payment Proof
                                    </button>
                                  ) : (
                                    <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                                      <label style={{ display:'flex', alignItems:'center', gap:9, padding:'10px 13px', borderRadius:9, border:`2px dashed ${payProofFile?gold:bdr}`, cursor:'pointer', background:payProofFile?gBg:'transparent' }}>
                                        <span style={{ fontSize:'1.2rem' }}>📷</span>
                                        <span style={{ fontSize:'0.76rem', color:payProofFile?gold:tx2, fontWeight:600 }}>
                                          {payProofFile ? payProofFile.name : 'Select payment screenshot'}
                                        </span>
                                        <input type="file" accept="image/*,.pdf" style={{ display:'none' }} onChange={e=>setPayProofFile(e.target.files[0])}/>
                                      </label>
                                      <div style={{ display:'flex', gap:8 }}>
                                        <button onClick={()=>uploadPaymentProof({id:(m.id||i), ...m})} disabled={!payProofFile||uploading} style={{ flex:1, padding:'9px', borderRadius:9, background:payProofFile?'linear-gradient(135deg,#b45309,#ea580c)':card2, color:payProofFile?'#fff':tx2, border:'none', cursor:payProofFile?'pointer':'not-allowed', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.74rem' }}>
                                          {uploading?'⏳ Uploading...':'✓ Submit Proof'}
                                        </button>
                                        <button onClick={()=>{setPayProofMilestone(null);setPayProofFile(null)}} style={{ padding:'9px 14px', borderRadius:9, background:card2, border:`1px solid ${bdr}`, color:tx2, cursor:'pointer', fontSize:'0.76rem' }}>Cancel</button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}
                              {isPaid && m.paymentProof && (
                                <div style={{ marginTop:6, fontSize:'0.7rem', color:'#22c55e' }}>
                                  ✅ Payment proof submitted & verified
                                </div>
                              )}
                            </div>
                          )
                        })}

                        {/* UPI QR */}
                        <div style={{ marginTop:16, padding:'14px 16px', borderRadius:12, background:dark?'rgba(245,158,11,0.05)':'rgba(180,83,9,0.03)', border:`1px solid ${gBdr}`, display:'flex', gap:16, alignItems:'center', flexWrap:'wrap' }}>
                          <div style={{ flex:1, minWidth:160 }}>
                            <div style={{ fontSize:'0.72rem', color:gold, fontWeight:700, marginBottom:6 }}>💳 Pay via UPI</div>
                            <div style={{ fontSize:'0.8rem', color:tx2, marginBottom:8 }}>UPI ID: <strong style={{ color:gold, fontFamily:'monospace' }}>{UPI_ID}</strong></div>
                            <a href={`upi://pay?pa=${UPI_ID}&cu=INR&tn=ARVIKA+Tech+Payment`} style={{ display:'inline-block', padding:'8px 18px', borderRadius:9, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', textDecoration:'none', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.74rem', letterSpacing:'0.05em' }}>
                              💳 Open UPI App
                            </a>
                          </div>
                          <img src="/upi-qr.png" alt="UPI QR" style={{ width:90, height:90, borderRadius:10, border:`1px solid ${bdr}`, objectFit:'contain', background:'#fff', padding:4 }}
                            onError={e=>e.target.style.display='none'}/>
                        </div>
                      </div>
                    )
                  })()}

                  {/* Tech Stack */}
                  {(() => {
                    const tech = safe(detail.tech_stack || detail.techStack, [])
                    if (!tech.length) return null
                    return (
                      <div style={{ padding:22, borderRadius:18, background:card, border:`1px solid ${bdr}` }}>
                        <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold, marginBottom:12 }}>🛠 Tech Stack</div>
                        <div style={{ display:'flex', gap:7, flexWrap:'wrap' }}>
                          {tech.map((t,i) => (
                            <span key={i} style={{ padding:'4px 12px', borderRadius:999, background:'rgba(59,130,246,0.1)', color:'#3b82f6', fontSize:'0.72rem', fontWeight:700, border:'1px solid rgba(59,130,246,0.2)' }}>{t}</span>
                          ))}
                        </div>
                      </div>
                    )
                  })()}

                  {/* Agreement */}
                  {(detail.agreement_url || detail.agreementUrl) && (
                    <div style={{ padding:22, borderRadius:18, background:card, border:`1px solid ${bdr}` }}>
                      <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold, marginBottom:12 }}>📄 Project Agreement</div>
                      <a href={detail.agreement_url || detail.agreementUrl} target="_blank" rel="noreferrer" style={{ display:'inline-flex', alignItems:'center', gap:9, padding:'10px 18px', borderRadius:10, background:gBg, border:`1px solid ${gBdr}`, color:gold, textDecoration:'none', fontSize:'0.78rem', fontWeight:700 }}>
                        <span style={{ fontSize:'1.2rem' }}>📄</span>
                        View Agreement — {detail.agreement_name || detail.agreementName || 'agreement.pdf'}
                      </a>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
