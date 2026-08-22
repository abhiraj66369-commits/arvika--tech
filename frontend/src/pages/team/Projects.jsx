import React, { useState, useEffect } from 'react'
import API from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'

export default function TeamProjects() {
  const { user } = useAuth()
  const { dark } = useTheme()
  const [projects, setProjects]       = useState([])
  const [loading, setLoading]         = useState(true)
  const [selected, setSelected]       = useState(null)
  const [detail, setDetail]           = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [filter, setFilter]           = useState('ALL')
  const [updatingItem, setUpdatingItem] = useState(null)
  const [uploadFile, setUploadFile]   = useState(null)
  const [uploadNote, setUploadNote]   = useState('')
  const [uploading, setUploading]     = useState(false)
  const [deliverables, setDeliverables] = useState([])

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

  const safe = (v, def=[]) => {
    if (!v) return def
    if (Array.isArray(v)) return v
    try { return typeof v==='string' ? JSON.parse(v) : v }
    catch { return def }
  }

  const fmtDate = (v) => {
    if (!v) return '—'
    try { return new Date(v).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'}) }
    catch { return '—' }
  }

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
      const [r, d] = await Promise.all([
        API.get(`/projects/${proj.id}`),
        API.get(`/deliverables/${proj.id}`).catch(() => ({ data:[] }))
      ])
      setDetail(r.data)
      setDeliverables(d.data || [])
    } catch { setDetail(proj); setDeliverables([]) }
    setLoadingDetail(false)
  }

  // Update checklist work status (ONLY work status — not payment)
  const updateWorkStatus = async (itemId, workStatus) => {
    if (!detail) return
    setUpdatingItem(itemId)
    try {
      const r = await API.patch(`/projects/${detail.id}/checklist/${itemId}`, { workStatus })
      setDetail(r.data)
      // Update in list too
      setProjects(prev => prev.map(p => p.id === detail.id ? { ...p, progress: r.data.progress, status: r.data.status } : p))
      toast.success(workStatus === 'completed' ? '✅ Task completed!' : workStatus === 'inprogress' ? '⚡ Marked in progress' : 'Status updated')
    } catch { toast.error('Update failed') }
    setUpdatingItem(null)
  }

  // Upload deliverable
  const uploadDel = async () => {
    if (!uploadFile || !detail) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', uploadFile)
      fd.append('projectId', detail.id)
      fd.append('note', uploadNote)
      await API.post('/deliverables', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('File uploaded!')
      setUploadFile(null); setUploadNote('')
      const r = await API.get(`/deliverables/${detail.id}`)
      setDeliverables(r.data || [])
    } catch { toast.error('Upload failed') }
    setUploading(false)
  }

  const filtered = filter === 'ALL' ? projects : projects.filter(p => p.status === filter)

  if (loading) return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:14 }}>
        <div className="spinner"/>
        <div style={{ color:tx2, fontSize:'0.8rem' }}>Loading projects...</div>
      </div>
    </div>
  )

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, padding:28, overflowY:'auto' }}>

        <div style={{ marginBottom:24 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:gold }}>📋 My Projects</div>
          <div style={{ color:tx2, fontSize:'0.82rem', marginTop:4 }}>Assigned projects — update checklist status & submit deliverables</div>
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
        <div style={{ display:'grid', gridTemplateColumns:selected?'360px 1fr':'1fr', gap:20, alignItems:'start' }}>

          {/* Cards */}
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {filtered.length === 0 && (
              <div style={{ padding:40, textAlign:'center', background:card, borderRadius:16, border:`1px dashed ${bdr}`, color:tx2 }}>
                <div style={{ fontSize:'2.5rem', marginBottom:12 }}>📋</div>
                <div style={{ fontWeight:700, fontSize:'0.9rem', color:tx, marginBottom:6 }}>No projects assigned</div>
                <div style={{ fontSize:'0.78rem' }}>CEO will assign projects to you soon</div>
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

                  {p.thumbnail
                    ? <div style={{ overflow:'hidden' }}><img src={p.thumbnail} alt="" style={{ width:'100%', height:'auto', maxHeight:180, objectFit:'contain', display:'block' }}/></div>
                    : <div style={{ height:4, background:`${SC[p.status]||'#64748b'}` }}/>
                  }

                  <div style={{ padding:'14px 16px' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:7 }}>
                      <div style={{ fontWeight:800, fontSize:'0.88rem', color:tx, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', marginRight:8 }}>{p.title}</div>
                      <div style={{ display:'flex', gap:5, flexShrink:0 }}>
                        <span style={{ padding:'2px 8px', borderRadius:999, fontSize:'0.6rem', fontWeight:700, background:`${SC[p.status]||'#94a3b8'}18`, color:SC[p.status]||'#94a3b8' }}>{p.status?.replace('_',' ')}</span>
                        {p.priority && <span style={{ padding:'2px 6px', borderRadius:999, fontSize:'0.58rem', fontWeight:700, color:PC[p.priority]||'#94a3b8' }}>{p.priority}</span>}
                      </div>
                    </div>
                    {p.client_name && <div style={{ fontSize:'0.7rem', color:'#10b981', fontWeight:600, marginBottom:8 }}>🤝 {p.client_name}</div>}

                    <div style={{ marginBottom:8 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                        <span style={{ fontSize:'0.62rem', color:tx2 }}>Progress</span>
                        <span style={{ fontSize:'0.62rem', color:gold, fontWeight:800 }}>{p.progress||0}%</span>
                      </div>
                      <div style={{ height:5, background:dark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)', borderRadius:3, overflow:'hidden' }}>
                        <div style={{ height:'100%', width:`${p.progress||0}%`, background:`${SC[p.status]||'#64748b'}`, borderRadius:3 }}/>
                      </div>
                    </div>

                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.65rem' }}>
                      {p.deadline && <span style={{ color:overdue?'#ef4444':tx2, fontWeight:overdue?700:400 }}>{overdue?'⚠️ ':'📅 '}{fmtDate(p.deadline)}</span>}
                      <span style={{ color:gold, fontFamily:"'Cinzel',serif", fontWeight:700 }}>₹{(p.budget||0).toLocaleString('en-IN')}</span>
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
                  <div style={{ color:tx2, fontSize:'0.8rem', marginTop:14 }}>Loading...</div>
                </div>
              ) : detail && (
                <>
                  {/* Header */}
                  <div style={{ padding:22, borderRadius:18, background:card, border:`1px solid ${bdr}` }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:14 }}>
                      <div>
                        <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1rem', color:gold }}>{detail.title}</div>
                        <div style={{ display:'flex', gap:7, marginTop:7, flexWrap:'wrap' }}>
                          <span style={{ padding:'2px 10px', borderRadius:999, fontSize:'0.63rem', fontWeight:700, background:`${SC[detail.status]}18`, color:SC[detail.status] }}>{detail.status?.replace('_',' ')}</span>
                          {detail.category && <span style={{ padding:'2px 10px', borderRadius:999, fontSize:'0.63rem', fontWeight:700, background:'rgba(59,130,246,0.1)', color:'#3b82f6' }}>{detail.category}</span>}
                        </div>
                      </div>
                      <button onClick={()=>setSelected(null)} style={{ width:30, height:30, borderRadius:'50%', background:card2, border:`1px solid ${bdr}`, cursor:'pointer', color:tx2, fontSize:'1rem' }}>✕</button>
                    </div>

                    {detail.thumbnail && <div style={{ borderRadius:10, overflow:'hidden', marginBottom:14 }}><img src={detail.thumbnail} alt="" style={{ width:'100%', height:'auto', maxHeight:220, objectFit:'contain', display:'block' }}/></div>}

                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:12 }}>
                      {[
                        ['🤝 Client', detail.client_name||'—'],
                        ['💰 Budget', `₹${(detail.budget||0).toLocaleString('en-IN')}`],
                        ['📅 Deadline', fmtDate(detail.deadline)],
                        ['📊 Progress', `${detail.progress||0}%`],
                      ].map(([l,v]) => (
                        <div key={l} style={{ padding:'9px 11px', borderRadius:8, background:card2, border:`1px solid ${bdr}` }}>
                          <div style={{ fontSize:'0.57rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:3 }}>{l}</div>
                          <div style={{ fontSize:'0.82rem', color:tx, fontWeight:700 }}>{v}</div>
                        </div>
                      ))}
                    </div>

                    {detail.description && (
                      <div style={{ padding:'10px 12px', borderRadius:8, background:card2, border:`1px solid ${bdr}`, marginBottom:12 }}>
                        <div style={{ fontSize:'0.57rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:4 }}>Description</div>
                        <div style={{ fontSize:'0.8rem', color:tx, lineHeight:1.6 }}>{detail.description}</div>
                      </div>
                    )}

                    {detail.notes && (
                      <div style={{ padding:'10px 12px', borderRadius:8, background:`${gold}10`, border:`1px solid ${gold}25` }}>
                        <div style={{ fontSize:'0.57rem', color:gold, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:4 }}>📝 CEO Notes</div>
                        <div style={{ fontSize:'0.8rem', color:tx, lineHeight:1.6 }}>{detail.notes}</div>
                      </div>
                    )}
                  </div>

                  {/* CHECKLIST — employee can only update work status */}
                  {(() => {
                    const checklist = safe(detail.checklist, [])
                    if (!checklist.length) return null
                    const myItems = checklist.filter(item => !item.assignedTo || item.assignedTo === user?.id || item.assignedTo === user?.name)
                    const allItems = checklist
                    const displayItems = myItems.length > 0 ? myItems : allItems

                    return (
                      <div style={{ padding:22, borderRadius:18, background:card, border:`1px solid ${bdr}` }}>
                        <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold, marginBottom:4 }}>
                          ✅ My Checklist Tasks
                        </div>
                        <div style={{ fontSize:'0.7rem', color:tx2, marginBottom:14 }}>
                          Update work status. ⚠️ You cannot change payment status.
                        </div>
                        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                          {displayItems.map((item, i) => {
                            const ws = item.workStatus || 'pending'
                            const wsColor = ws==='completed'?'#22c55e':ws==='inprogress'?'#3b82f6':'#94a3b8'
                            const isUpdating = updatingItem === item.id
                            return (
                              <div key={item.id||i} style={{ padding:'13px 14px', borderRadius:10, background:card2, border:`1px solid ${ws==='completed'?'rgba(34,197,94,0.2)':bdr}` }}>
                                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
                                  <div style={{ flex:1 }}>
                                    <div style={{ fontWeight:700, fontSize:'0.84rem', color:tx, marginBottom:3 }}>{item.task || `Task ${i+1}`}</div>
                                    <div style={{ display:'flex', gap:10, fontSize:'0.68rem', color:tx2, flexWrap:'wrap' }}>
                                      {item.amount && <span>💰 ₹{Number(item.amount||0).toLocaleString('en-IN')}</span>}
                                      {item.dueDate && <span>📅 {fmtDate(item.dueDate)}</span>}
                                    </div>
                                  </div>
                                  <span style={{ padding:'2px 9px', borderRadius:999, fontSize:'0.62rem', fontWeight:700, background:`${wsColor}15`, color:wsColor, border:`1px solid ${wsColor}25`, flexShrink:0, marginLeft:10 }}>
                                    {ws==='completed'?'✅ Done':ws==='inprogress'?'⚡ In Progress':'⏳ Pending'}
                                  </span>
                                </div>

                                {/* Work Status Buttons — ONLY this, no payment */}
                                <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                                  {ws !== 'pending' && (
                                    <button disabled={isUpdating} onClick={()=>updateWorkStatus(item.id, 'pending')} style={{ padding:'5px 12px', borderRadius:7, background:'rgba(148,163,184,0.1)', border:'1px solid rgba(148,163,184,0.2)', color:'#94a3b8', cursor:'pointer', fontSize:'0.68rem', fontWeight:700 }}>
                                      ⏳ Reset
                                    </button>
                                  )}
                                  {ws !== 'inprogress' && ws !== 'completed' && (
                                    <button disabled={isUpdating} onClick={()=>updateWorkStatus(item.id, 'inprogress')} style={{ padding:'5px 12px', borderRadius:7, background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.2)', color:'#3b82f6', cursor:'pointer', fontSize:'0.68rem', fontWeight:700 }}>
                                      ⚡ Start
                                    </button>
                                  )}
                                  {ws !== 'completed' && (
                                    <button disabled={isUpdating} onClick={()=>updateWorkStatus(item.id, 'completed')} style={{ padding:'5px 12px', borderRadius:7, background:'rgba(34,197,94,0.12)', border:'1px solid rgba(34,197,94,0.25)', color:'#22c55e', cursor:'pointer', fontSize:'0.68rem', fontWeight:700 }}>
                                      {isUpdating ? '⏳' : '✅ Complete'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                        <div style={{ marginTop:12, padding:'8px 12px', borderRadius:8, background:dark?'rgba(239,68,68,0.08)':'rgba(239,68,68,0.05)', border:'1px solid rgba(239,68,68,0.2)', fontSize:'0.7rem', color:'#ef4444', fontWeight:600 }}>
                          🔒 Payment status is controlled by CEO only. You can only update work status.
                        </div>
                      </div>
                    )
                  })()}

                  {/* Upload Deliverable */}
                  <div style={{ padding:22, borderRadius:18, background:card, border:`1px solid ${bdr}` }}>
                    <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold, marginBottom:14 }}>📎 Submit Deliverable</div>
                    <label style={{ display:'flex', alignItems:'center', gap:9, padding:'12px 14px', borderRadius:9, border:`2px dashed ${uploadFile?gold:bdr}`, cursor:'pointer', background:uploadFile?gBg:'transparent', marginBottom:10 }}>
                      <span style={{ fontSize:'1.3rem' }}>📁</span>
                      <span style={{ fontSize:'0.78rem', color:uploadFile?gold:tx2, fontWeight:600 }}>
                        {uploadFile ? uploadFile.name : 'Select file (Image, PDF, Video — max 50MB)'}
                      </span>
                      <input type="file" accept="image/*,.pdf,video/*" style={{ display:'none' }} onChange={e=>setUploadFile(e.target.files[0])}/>
                    </label>
                    <input placeholder="Note (optional)" value={uploadNote} onChange={e=>setUploadNote(e.target.value)} style={{ ...inp, marginBottom:10 }}/>
                    <button onClick={uploadDel} disabled={!uploadFile||uploading} style={{ width:'100%', padding:'11px', borderRadius:10, background:uploadFile?'linear-gradient(135deg,#1d4ed8,#3b82f6)':card2, color:uploadFile?'#fff':tx2, border:'none', cursor:uploadFile?'pointer':'not-allowed', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.76rem' }}>
                      {uploading ? '⏳ Uploading...' : '⬆ Upload File'}
                    </button>

                    {deliverables.length > 0 && (
                      <div style={{ marginTop:14 }}>
                        <div style={{ fontSize:'0.63rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:8 }}>Uploaded ({deliverables.length})</div>
                        {deliverables.map((d,i) => (
                          <div key={d.id||i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'9px 11px', borderRadius:8, background:card2, border:`1px solid ${bdr}`, marginBottom:5 }}>
                            <div>
                              <div style={{ fontSize:'0.78rem', color:tx, fontWeight:600 }}>
                                {d.file_type==='pdf'?'📄':d.file_type==='video'?'🎥':'🖼'} {d.file_name||'File'}
                              </div>
                              {d.note && <div style={{ fontSize:'0.65rem', color:tx2 }}>{d.note}</div>}
                            </div>
                            <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                              <span style={{ padding:'2px 8px', borderRadius:999, fontSize:'0.58rem', fontWeight:700, background:d.approval_status==='APPROVED'?'rgba(34,197,94,0.12)':d.approval_status==='REJECTED'?'rgba(239,68,68,0.12)':'rgba(245,158,11,0.12)', color:d.approval_status==='APPROVED'?'#22c55e':d.approval_status==='REJECTED'?'#ef4444':'#f59e0b' }}>{d.approval_status}</span>
                              <a href={d.file_url} target="_blank" rel="noreferrer" style={{ padding:'3px 9px', borderRadius:6, background:gBg, border:`1px solid ${gBdr}`, color:gold, textDecoration:'none', fontSize:'0.65rem', fontWeight:700 }}>View</a>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
