import React, { useState, useEffect, useRef } from 'react'
import API from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'

const SC = { PENDING:'#f59e0b', IN_PROGRESS:'#3b82f6', DONE:'#22c55e', CANCELLED:'#ef4444' }
const PC = { HIGH:'#ef4444', MEDIUM:'#f59e0b', LOW:'#22c55e' }
const CATEGORIES = ['Website','LMS','Mobile App','SaaS','eCommerce','AI/ML','Dashboard','Custom','EdTech','CRM']

const EMPTY_FORM = {
  title:'', description:'', category:'Website', priority:'MEDIUM', status:'PENDING',
  clientId:'', clientName:'', clientEmail:'', clientPhone:'', clientAddress:'',
  hrId:'', assignedTo:[], deadline:'', budget:'',
  techStack:'', notes:'',
  budgetBreakdown:[], paymentPlan:[], checklist:[],
  projectFiles:[],
}

export default function CEOProjects() {
  const { user } = useAuth()
  const { dark } = useTheme()
  const [projects, setProjects]     = useState([])
  const [team, setTeam]             = useState([])
  const [clients, setClients]       = useState([])
  const [loading, setLoading]       = useState(true)
  const [view, setView]             = useState('list') // list | form | detail
  const [selected, setSelected]     = useState(null)
  const [filter, setFilter]         = useState('ALL')
  const [search, setSearch]         = useState('')
  const [formData, setFormData]     = useState(EMPTY_FORM)
  const [saving, setSaving]         = useState(false)
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [thumbnailPreview, setThumbnailPreview] = useState('')
  const [agreementFile, setAgreementFile] = useState(null)
  const [clientLogoFile, setClientLogoFile] = useState(null)
  const [projectFiles, setProjectFiles] = useState([])
  const [detailProject, setDetailProject] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  const bg    = dark?'#080912':'#f1f5f9'
  const card  = dark?'#0f1018':'#ffffff'
  const card2 = dark?'#14151f':'#f8fafc'
  const bdr   = dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.08)'
  const tx    = dark?'#f1f5f9':'#0f172a'
  const tx2   = dark?'#94a3b8':'#64748b'
  const gold  = dark?'#fbbf24':'#b45309'
  const gBg   = dark?'rgba(251,191,36,0.08)':'rgba(180,83,9,0.05)'
  const gBdr  = dark?'rgba(251,191,36,0.18)':'rgba(180,83,9,0.14)'
  const inp   = { width:'100%', padding:'9px 13px', background:card2, border:`1.5px solid ${bdr}`, borderRadius:9, color:tx, fontSize:'0.83rem', outline:'none', fontFamily:"'Raleway',sans-serif", boxSizing:'border-box' }

  useEffect(()=>{ load() },[])

  const load = async()=>{
    setLoading(true)
    try {
      const [p,t,c] = await Promise.all([API.get('/projects'),API.get('/users/team'),API.get('/users/clients')])
      setProjects(p.data||[]); setTeam(t.data||[]); setClients(c.data||[])
    } catch { toast.error('Failed to load') }
    setLoading(false)
  }

  const openCreate = ()=>{
    setFormData(EMPTY_FORM); setSelected(null)
    setThumbnailFile(null); setThumbnailPreview(''); setAgreementFile(null); setClientLogoFile(null); setProjectFiles([])
    setView('form')
  }

  const openEdit = (proj)=>{
    setSelected(proj)
    setFormData({
      title: proj.title||'',
      description: proj.description||'',
      category: proj.category||'Website',
      priority: proj.priority||'MEDIUM',
      status: proj.status||'PENDING',
      clientId: proj.client_id||proj.clientId||'',
      clientName: proj.client_name||proj.clientName||'',
      clientEmail: proj.client_email||proj.clientEmail||'',
      clientPhone: proj.client_phone||proj.clientPhone||'',
      clientAddress: proj.client_address||proj.clientAddress||'',
      hrId: proj.hr_id||proj.hrId||'',
      assignedTo: proj.assigned_to||proj.assignedTo||[],
      deadline: proj.deadline?proj.deadline.slice(0,10):'',
      budget: proj.budget||'',
      techStack: (proj.tech_stack||proj.techStack||[]).join(', '),
      notes: proj.notes||'',
      budgetBreakdown: proj.budget_breakdown||proj.budgetBreakdown||[],
      paymentPlan: proj.payment_plan||proj.paymentPlan||[],
      checklist: proj.checklist||[],
    })
    setThumbnailPreview(proj.thumbnail||'')
    setThumbnailFile(null); setAgreementFile(null); setClientLogoFile(null); setProjectFiles([])
    setView('form')
  }

  const openDetail = async(proj)=>{
    setLoadingDetail(true); setView('detail'); setDetailProject(proj)
    try {
      const r = await API.get(`/projects/${proj.id}`)
      setDetailProject(r.data)
    } catch {}
    setLoadingDetail(false)
  }

  const save = async()=>{
    if (!formData.title.trim()) return toast.error('Title required')
    setSaving(true)
    try {
      const fd = new FormData()
      // Basic fields
      Object.entries(formData).forEach(([k,v])=>{
        if (Array.isArray(v)||typeof v==='object') fd.append(k, JSON.stringify(v))
        else if (v!==undefined&&v!=='') fd.append(k, v)
      })
      if (thumbnailFile) fd.append('thumbnail', thumbnailFile)
      if (agreementFile) fd.append('agreement', agreementFile)
      if (clientLogoFile) fd.append('clientLogo', clientLogoFile)
      projectFiles.forEach(f => fd.append('projectFiles', f))

      if (selected) {
        await API.put(`/projects/${selected.id}`, fd, { headers:{'Content-Type':'multipart/form-data'} })
        toast.success('Project updated!')
      } else {
        await API.post('/projects', fd, { headers:{'Content-Type':'multipart/form-data'} })
        toast.success('Project created!')
      }
      load(); setView('list')
    } catch(e) { toast.error(e.response?.data?.error||'Save failed') }
    setSaving(false)
  }

  const del = async(id)=>{
    if (!confirm('Delete this project? This cannot be undone.')) return
    try { await API.delete(`/projects/${id}`); toast.success('Deleted'); load() }
    catch { toast.error('Delete failed') }
  }

  // ── CHECKLIST helpers ──
  const addChecklistItem = ()=>{
    const item = { id:Date.now().toString(), task:'', amount:'', assignedTo:'', dueDate:'', workStatus:'pending', paymentStatus:'pending' }
    setFormData(f=>({...f, checklist:[...f.checklist, item]}))
  }
  const updateChecklistItem = (idx, key, val)=>{
    setFormData(f=>({ ...f, checklist: f.checklist.map((it,i)=>i===idx?{...it,[key]:val}:it) }))
  }
  const removeChecklistItem = (idx)=>{
    setFormData(f=>({...f, checklist:f.checklist.filter((_,i)=>i!==idx)}))
  }

  // ── BUDGET BREAKDOWN helpers ──
  const addBreakdown = ()=>{
    setFormData(f=>({...f, budgetBreakdown:[...f.budgetBreakdown, {phase:'', amount:'', description:''}]}))
  }
  const updateBreakdown = (idx,key,val)=>{
    setFormData(f=>({...f, budgetBreakdown:f.budgetBreakdown.map((it,i)=>i===idx?{...it,[key]:val}:it)}))
  }

  // ── PAYMENT PLAN helpers ──
  const addPaymentMilestone = ()=>{
    setFormData(f=>({...f, paymentPlan:[...f.paymentPlan, {milestone:'', amount:'', dueDate:'', status:'pending'}]}))
  }
  const updatePaymentMilestone = (idx,key,val)=>{
    setFormData(f=>({...f, paymentPlan:f.paymentPlan.map((it,i)=>i===idx?{...it,[key]:val}:it)}))
  }

  const filtered = projects.filter(p=>{
    const matchFilter = filter==='ALL'||p.status===filter
    const matchSearch = !search || p.title?.toLowerCase().includes(search.toLowerCase()) || (p.client_name||p.clientName||'').toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  // ─────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────
  return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, overflowY:'auto', maxHeight:'100vh' }}>

        {/* ── LIST VIEW ── */}
        {view==='list' && (
          <div style={{ padding:28 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24, flexWrap:'wrap', gap:14 }}>
              <div>
                <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:gold }}>📋 Projects</div>
                <div style={{ color:tx2, fontSize:'0.82rem', marginTop:4 }}>{projects.length} total projects</div>
              </div>
              <button onClick={openCreate} style={{ padding:'10px 22px', borderRadius:10, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', border:'none', cursor:'pointer', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.8rem', letterSpacing:'0.05em', boxShadow:'0 4px 14px rgba(180,83,9,0.3)' }}>
                + New Project
              </button>
            </div>

            {/* Filters + Search */}
            <div style={{ display:'flex', gap:10, marginBottom:20, flexWrap:'wrap', alignItems:'center' }}>
              <input placeholder="Search project or client..." value={search} onChange={e=>setSearch(e.target.value)}
                style={{ ...inp, width:220, flex:'none' }}/>
              {['ALL','PENDING','IN_PROGRESS','DONE','CANCELLED'].map(f=>(
                <button key={f} onClick={()=>setFilter(f)} style={{ padding:'6px 14px', borderRadius:999, border:`1.5px solid ${filter===f?gold:bdr}`, background:filter===f?gBg:'transparent', color:filter===f?gold:tx2, cursor:'pointer', fontWeight:700, fontSize:'0.7rem', transition:'all 0.18s' }}>
                  {f==='ALL'?`All (${projects.length})`:f.replace('_',' ')}
                </button>
              ))}
            </div>

            {loading && <div style={{ textAlign:'center', padding:40, color:tx2 }}>Loading projects...</div>}

            {/* Project Grid */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))', gap:18 }}>
              {filtered.map(p=>{
                const cname = p.client_name||p.clientName||''
                return (
                  <div key={p.id} style={{ borderRadius:18, background:card, border:`1px solid ${bdr}`, overflow:'hidden', transition:'all 0.2s' }}
                    onMouseEnter={e=>{ e.currentTarget.style.borderColor=`${gold}40`; e.currentTarget.style.transform='translateY(-3px)'; e.currentTarget.style.boxShadow=`0 12px 32px rgba(0,0,0,0.1)` }}
                    onMouseLeave={e=>{ e.currentTarget.style.borderColor=bdr; e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow='none' }}>

                    {/* Thumbnail */}
                    <div style={{ position:'relative', background:dark?'#1a1b2e':'#e2e8f0', cursor:'pointer', minHeight:120 }} onClick={()=>openDetail(p)}>
                      {p.thumbnail
                        ? <img src={p.thumbnail} alt="" style={{ width:'100%', height:'auto', maxHeight:260, objectFit:'contain', display:'block' }}/>
                        : <div style={{ width:'100%', height:'100%', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:8 }}>
                            <div style={{ fontSize:'2.5rem' }}>📋</div>
                            <div style={{ fontSize:'0.72rem', color:tx2, fontWeight:600 }}>{p.category||'Project'}</div>
                          </div>
                      }
                      <div style={{ position:'absolute', top:10, right:10, display:'flex', gap:6 }}>
                        <span style={{ padding:'3px 9px', borderRadius:999, fontSize:'0.6rem', fontWeight:700, background:`${SC[p.status]||'#94a3b8'}dd`, color:'#fff' }}>{p.status?.replace('_',' ')}</span>
                        {p.priority && <span style={{ padding:'3px 9px', borderRadius:999, fontSize:'0.6rem', fontWeight:700, background:`${PC[p.priority]||'#94a3b8'}dd`, color:'#fff' }}>{p.priority}</span>}
                      </div>
                      {p.category && <div style={{ position:'absolute', bottom:10, left:10, padding:'3px 9px', borderRadius:999, fontSize:'0.6rem', fontWeight:700, background:'rgba(0,0,0,0.55)', color:'#fff' }}>{p.category}</div>}
                    </div>

                    <div style={{ padding:'16px 18px' }}>
                      <div style={{ fontWeight:800, fontSize:'0.95rem', color:tx, marginBottom:5, cursor:'pointer', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }} onClick={()=>openDetail(p)}>
                        {p.title}
                      </div>
                      <div style={{ fontSize:'0.72rem', color:'#10b981', fontWeight:600, marginBottom:8 }}>
                        {cname?`🤝 ${cname}`:'👤 No client'}
                      </div>
                      {p.description && <div style={{ fontSize:'0.76rem', color:tx2, marginBottom:10, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.description}</div>}

                      {/* Progress */}
                      <div style={{ marginBottom:12 }}>
                        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5 }}>
                          <span style={{ fontSize:'0.63rem', color:tx2, fontWeight:600 }}>Progress</span>
                          <span style={{ fontSize:'0.63rem', color:gold, fontWeight:800 }}>{p.progress||0}%</span>
                        </div>
                        <div style={{ height:6, background:dark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)', borderRadius:3, overflow:'hidden' }}>
                          <div style={{ height:'100%', width:`${p.progress||0}%`, background:`linear-gradient(90deg,${SC[p.status]||'#64748b'},${SC[p.status]||'#64748b'}aa)`, borderRadius:3 }}/>
                        </div>
                      </div>

                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
                        <div style={{ fontSize:'0.7rem', color:gold, fontFamily:"'Cinzel',serif", fontWeight:700 }}>₹{(p.budget||0).toLocaleString('en-IN')}</div>
                        {p.deadline && <div style={{ fontSize:'0.65rem', color:tx2 }}>📅 {new Date(p.deadline).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'})}</div>}
                      </div>

                      <div style={{ display:'flex', gap:8 }}>
                        <button onClick={()=>openDetail(p)} style={{ flex:1, padding:'8px', borderRadius:9, background:gBg, border:`1px solid ${gBdr}`, color:gold, cursor:'pointer', fontSize:'0.74rem', fontWeight:700 }}>👁 Details</button>
                        <button onClick={()=>openEdit(p)} style={{ flex:1, padding:'8px', borderRadius:9, background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.2)', color:'#3b82f6', cursor:'pointer', fontSize:'0.74rem', fontWeight:700 }}>✏️ Edit</button>
                        <button onClick={()=>del(p.id)} style={{ padding:'8px 12px', borderRadius:9, background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)', color:'#ef4444', cursor:'pointer', fontSize:'0.78rem' }}>🗑</button>
                      </div>
                    </div>
                  </div>
                )
              })}
              {filtered.length===0 && !loading && (
                <div style={{ gridColumn:'1/-1', padding:60, textAlign:'center', background:card, borderRadius:18, border:`1px dashed ${bdr}`, color:tx2 }}>
                  <div style={{ fontSize:'3rem', marginBottom:14 }}>📋</div>
                  <div style={{ fontWeight:700, fontSize:'0.95rem', marginBottom:8, color:tx }}>No projects found</div>
                  <div style={{ fontSize:'0.8rem', marginBottom:16 }}>Create your first project to get started!</div>
                  <button onClick={openCreate} style={{ padding:'10px 24px', borderRadius:10, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', border:'none', cursor:'pointer', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.78rem' }}>+ Create Project</button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── FORM VIEW ── */}
        {view==='form' && (
          <div style={{ padding:28, maxWidth:960, margin:'0 auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
              <div>
                <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.4rem', color:gold }}>{selected?'✏️ Edit Project':'+ Create Project'}</div>
                <div style={{ color:tx2, fontSize:'0.8rem', marginTop:4 }}>Fill all required sections below</div>
              </div>
              <button onClick={()=>setView('list')} style={{ padding:'8px 18px', borderRadius:9, background:card2, border:`1px solid ${bdr}`, color:tx2, cursor:'pointer', fontWeight:600, fontSize:'0.8rem' }}>← Back</button>
            </div>

            <div style={{ display:'flex', flexDirection:'column', gap:20 }}>

              {/* ── SECTION 1: Basic Info ── */}
              <FormSection title="📋 Basic Information" gold={gold} card={card} bdr={bdr} tx={tx} tx2={tx2}>
                {/* Thumbnail */}
                <div style={{ marginBottom:14 }}>
                  <Label tx2={tx2}>Project Thumbnail Image</Label>
                  <div style={{ display:'flex', gap:14, alignItems:'flex-start' }}>
                    <label style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', width:180, height:110, borderRadius:12, border:`2px dashed ${thumbnailPreview||thumbnailFile?gold:bdr}`, cursor:'pointer', background:thumbnailPreview||thumbnailFile?gBg:'transparent', flexShrink:0, transition:'all 0.2s', overflow:'hidden' }}>
                      {thumbnailFile
                        ? <img src={URL.createObjectURL(thumbnailFile)} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                        : thumbnailPreview
                          ? <img src={thumbnailPreview} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                          : <>
                              <span style={{ fontSize:'1.8rem' }}>🖼</span>
                              <span style={{ fontSize:'0.68rem', color:tx2, marginTop:5 }}>Upload thumbnail</span>
                              <span style={{ fontSize:'0.6rem', color:tx2 }}>800×450px recommended</span>
                            </>
                      }
                      <input type="file" accept="image/*" style={{ display:'none' }} onChange={e=>{ const f=e.target.files[0]; if(f){ setThumbnailFile(f); setThumbnailPreview(URL.createObjectURL(f)) } }}/>
                    </label>
                    <div style={{ flex:1, fontSize:'0.75rem', color:tx2, lineHeight:1.8, paddingTop:4 }}>
                      This image will appear on:<br/>
                      • Project cards (list view)<br/>
                      • Client dashboard<br/>
                      • Employee dashboard<br/>
                      • Project details page<br/>
                      Formats: JPG, PNG, WebP
                    </div>
                  </div>
                </div>

                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                  <div style={{ gridColumn:'1/-1' }}>
                    <Label tx2={tx2}>Project Title *</Label>
                    <input style={inp} placeholder="e.g. Target Elite Classes LMS" value={formData.title} onChange={e=>setFormData(f=>({...f,title:e.target.value}))}/>
                  </div>
                  <div>
                    <Label tx2={tx2}>Category</Label>
                    <select style={inp} value={formData.category} onChange={e=>setFormData(f=>({...f,category:e.target.value}))}>
                      {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <Label tx2={tx2}>Priority</Label>
                    <select style={inp} value={formData.priority} onChange={e=>setFormData(f=>({...f,priority:e.target.value}))}>
                      <option value="LOW">🟢 Low</option>
                      <option value="MEDIUM">🟡 Medium</option>
                      <option value="HIGH">🔴 High</option>
                    </select>
                  </div>
                  <div style={{ gridColumn:'1/-1' }}>
                    <Label tx2={tx2}>Description</Label>
                    <textarea style={{ ...inp, minHeight:80, resize:'vertical' }} placeholder="Describe the project scope, goals, and deliverables..." value={formData.description} onChange={e=>setFormData(f=>({...f,description:e.target.value}))}/>
                  </div>
                  <div>
                    <Label tx2={tx2}>Deadline</Label>
                    <input type="date" style={inp} value={formData.deadline} onChange={e=>setFormData(f=>({...f,deadline:e.target.value}))}/>
                  </div>
                  <div>
                    <Label tx2={tx2}>Total Budget (₹)</Label>
                    <input type="number" style={inp} placeholder="e.g. 45000" value={formData.budget} onChange={e=>setFormData(f=>({...f,budget:e.target.value}))}/>
                  </div>
                  <div style={{ gridColumn:'1/-1' }}>
                    <Label tx2={tx2}>Tech Stack (comma separated)</Label>
                    <input style={inp} placeholder="React, Node.js, PostgreSQL, Cloudinary" value={formData.techStack} onChange={e=>setFormData(f=>({...f,techStack:e.target.value}))}/>
                  </div>
                </div>
              </FormSection>

              {/* ── SECTION 2: Client Details ── */}
              <FormSection title="🤝 Client Details" gold={gold} card={card} bdr={bdr} tx={tx} tx2={tx2}>
                <div style={{ marginBottom:14 }}>
                  <Label tx2={tx2}>Select Registered Client</Label>
                  <select style={inp} value={formData.clientId} onChange={e=>{
                    const cl = clients.find(c=>c.id===e.target.value)
                    setFormData(f=>({...f, clientId:e.target.value, clientName:cl?.name||f.clientName, clientEmail:cl?.email||f.clientEmail, clientPhone:cl?.phone||f.clientPhone, clientAddress:cl?.address||f.clientAddress }))
                  }}>
                    <option value="">-- Select Client --</option>
                    {clients.map(c=><option key={c.id} value={c.id}>{c.name} {c.company?`(${c.company})`:''}</option>)}
                  </select>
                </div>

                {/* Client Logo */}
                <div style={{ marginBottom:14 }}>
                  <Label tx2={tx2}>Client Logo / Photo</Label>
                  <label style={{ display:'inline-flex', alignItems:'center', gap:10, padding:'8px 16px', borderRadius:9, border:`1.5px dashed ${clientLogoFile?gold:bdr}`, cursor:'pointer', background:clientLogoFile?gBg:'transparent', transition:'all 0.18s' }}>
                    {clientLogoFile ? <img src={URL.createObjectURL(clientLogoFile)} alt="" style={{ width:32,height:32,borderRadius:6,objectFit:'cover' }}/> : <span style={{ fontSize:'1.2rem' }}>🏢</span>}
                    <span style={{ fontSize:'0.76rem', color:clientLogoFile?gold:tx2, fontWeight:600 }}>{clientLogoFile?clientLogoFile.name:'Upload client logo (optional)'}</span>
                    <input type="file" accept="image/*" style={{ display:'none' }} onChange={e=>setClientLogoFile(e.target.files[0])}/>
                  </label>
                </div>

                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  <div>
                    <Label tx2={tx2}>Client Name</Label>
                    <input style={inp} placeholder="Full name" value={formData.clientName} onChange={e=>setFormData(f=>({...f,clientName:e.target.value}))}/>
                  </div>
                  <div>
                    <Label tx2={tx2}>Client Email</Label>
                    <input type="email" style={inp} placeholder="client@email.com" value={formData.clientEmail} onChange={e=>setFormData(f=>({...f,clientEmail:e.target.value}))}/>
                  </div>
                  <div>
                    <Label tx2={tx2}>Client Phone</Label>
                    <input style={inp} placeholder="+91 XXXXXXXXXX" value={formData.clientPhone} onChange={e=>setFormData(f=>({...f,clientPhone:e.target.value}))}/>
                  </div>
                  <div>
                    <Label tx2={tx2}>Client Address</Label>
                    <input style={inp} placeholder="City, State" value={formData.clientAddress} onChange={e=>setFormData(f=>({...f,clientAddress:e.target.value}))}/>
                  </div>
                </div>
              </FormSection>

              {/* ── SECTION 3: Team Assignment ── */}
              <FormSection title="👥 Team Assignment" gold={gold} card={card} bdr={bdr} tx={tx} tx2={tx2}>
                <div style={{ marginBottom:14 }}>
                  <Label tx2={tx2}>HR Manager</Label>
                  <select style={inp} value={formData.hrId} onChange={e=>setFormData(f=>({...f,hrId:e.target.value}))}>
                    <option value="">-- Select HR --</option>
                    {team.filter(m=>m.role==='HR').map(m=><option key={m.id} value={m.id}>{m.name} — {m.designation||'HR'}</option>)}
                    {team.filter(m=>m.role==='CEO').map(m=><option key={m.id} value={m.id}>{m.name} — CEO</option>)}
                  </select>
                </div>
                <div>
                  <Label tx2={tx2}>Assign Team Members</Label>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:8, maxHeight:200, overflowY:'auto', padding:4 }}>
                    {team.map(m=>{
                      const isSelected = formData.assignedTo.includes(m.id)
                      return (
                        <label key={m.id} style={{ display:'flex', alignItems:'center', gap:9, padding:'9px 12px', borderRadius:9, border:`1.5px solid ${isSelected?gold:bdr}`, background:isSelected?gBg:'transparent', cursor:'pointer', transition:'all 0.15s' }}>
                          <input type="checkbox" checked={isSelected} onChange={e=>{
                            const arr = e.target.checked ? [...formData.assignedTo,m.id] : formData.assignedTo.filter(id=>id!==m.id)
                            setFormData(f=>({...f,assignedTo:arr}))
                          }} style={{ accentColor:'#f59e0b' }}/>
                          <div>
                            <div style={{ fontSize:'0.78rem', fontWeight:700, color:isSelected?gold:tx }}>{m.name}</div>
                            <div style={{ fontSize:'0.62rem', color:tx2 }}>{m.designation||m.role}</div>
                          </div>
                        </label>
                      )
                    })}
                    {team.length===0&&<div style={{ color:tx2, fontSize:'0.8rem', padding:'10px 0' }}>No team members found</div>}
                  </div>
                </div>
              </FormSection>

              {/* ── SECTION 4: Agreement ── */}
              <FormSection title="📜 Agreement Upload" gold={gold} card={card} bdr={bdr} tx={tx} tx2={tx2}>
                <div style={{ fontSize:'0.78rem', color:tx2, marginBottom:12 }}>Upload the signed project agreement (PDF or image)</div>
                <label style={{ display:'flex', alignItems:'center', gap:12, padding:'14px 16px', borderRadius:10, border:`2px dashed ${agreementFile?gold:bdr}`, cursor:'pointer', background:agreementFile?gBg:'transparent', transition:'all 0.2s' }}>
                  <span style={{ fontSize:'1.5rem' }}>{agreementFile?'📄':'📎'}</span>
                  <div>
                    <div style={{ fontSize:'0.8rem', color:agreementFile?gold:tx2, fontWeight:600 }}>
                      {agreementFile ? agreementFile.name : 'Click to upload agreement'}
                    </div>
                    {selected?.agreement_url && !agreementFile && (
                      <div style={{ fontSize:'0.68rem', color:'#22c55e', marginTop:2 }}>
                        ✅ Existing: <a href={selected.agreement_url} target="_blank" rel="noreferrer" style={{ color:'#22c55e' }}>View current agreement</a>
                      </div>
                    )}
                    <div style={{ fontSize:'0.65rem', color:tx2 }}>PDF, JPG, PNG — max 10MB</div>
                  </div>
                  <input type="file" accept=".pdf,image/*" style={{ display:'none' }} onChange={e=>setAgreementFile(e.target.files[0])}/>
                </label>
              </FormSection>

              {/* ── SECTION 5: Budget Breakdown ── */}
              <FormSection title="💰 Budget Breakdown (Phase / Module wise)" gold={gold} card={card} bdr={bdr} tx={tx} tx2={tx2}>
                {formData.budgetBreakdown.map((item,idx)=>(
                  <div key={idx} style={{ display:'grid', gridTemplateColumns:'1fr 140px auto', gap:10, marginBottom:10, alignItems:'center' }}>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                      <input style={inp} placeholder="Phase / Module name" value={item.phase} onChange={e=>updateBreakdown(idx,'phase',e.target.value)}/>
                      <input style={inp} placeholder="Description" value={item.description} onChange={e=>updateBreakdown(idx,'description',e.target.value)}/>
                    </div>
                    <input type="number" style={inp} placeholder="₹ Amount" value={item.amount} onChange={e=>updateBreakdown(idx,'amount',e.target.value)}/>
                    <button onClick={()=>setFormData(f=>({...f,budgetBreakdown:f.budgetBreakdown.filter((_,i)=>i!==idx)}))} style={{ padding:'9px 12px', borderRadius:8, background:'rgba(239,68,68,0.1)', border:'none', color:'#ef4444', cursor:'pointer', fontSize:'0.85rem', fontWeight:700 }}>✕</button>
                  </div>
                ))}
                <button onClick={addBreakdown} style={{ padding:'8px 18px', borderRadius:8, background:gBg, border:`1px dashed ${gBdr}`, color:gold, cursor:'pointer', fontSize:'0.76rem', fontWeight:700, marginTop:4 }}>+ Add Phase/Module</button>
                {formData.budgetBreakdown.length>0 && (
                  <div style={{ marginTop:10, padding:'10px 14px', borderRadius:9, background:gBg, border:`1px solid ${gBdr}`, fontSize:'0.78rem', color:gold, fontWeight:700 }}>
                    Total Breakdown: ₹{formData.budgetBreakdown.reduce((s,i)=>s+Number(i.amount||0),0).toLocaleString('en-IN')}
                    {' / '}Total Budget: ₹{Number(formData.budget||0).toLocaleString('en-IN')}
                  </div>
                )}
              </FormSection>

              {/* ── SECTION 6: Payment Plan (Milestones) ── */}
              <FormSection title="💳 Payment Plan (Milestones)" gold={gold} card={card} bdr={bdr} tx={tx} tx2={tx2}>
                <div style={{ fontSize:'0.76rem', color:tx2, marginBottom:12 }}>Define payment milestones — these will appear on client dashboard for payment</div>
                {formData.paymentPlan.map((item,idx)=>(
                  <div key={idx} style={{ display:'grid', gridTemplateColumns:'1fr 120px 130px auto', gap:10, marginBottom:10, alignItems:'center' }}>
                    <input style={inp} placeholder="Milestone name" value={item.milestone} onChange={e=>updatePaymentMilestone(idx,'milestone',e.target.value)}/>
                    <input type="number" style={inp} placeholder="₹ Amount" value={item.amount} onChange={e=>updatePaymentMilestone(idx,'amount',e.target.value)}/>
                    <input type="date" style={inp} value={item.dueDate} onChange={e=>updatePaymentMilestone(idx,'dueDate',e.target.value)}/>
                    <button onClick={()=>setFormData(f=>({...f,paymentPlan:f.paymentPlan.filter((_,i)=>i!==idx)}))} style={{ padding:'9px 12px', borderRadius:8, background:'rgba(239,68,68,0.1)', border:'none', color:'#ef4444', cursor:'pointer', fontSize:'0.85rem', fontWeight:700 }}>✕</button>
                  </div>
                ))}
                <button onClick={addPaymentMilestone} style={{ padding:'8px 18px', borderRadius:8, background:gBg, border:`1px dashed ${gBdr}`, color:gold, cursor:'pointer', fontSize:'0.76rem', fontWeight:700, marginTop:4 }}>+ Add Milestone</button>
              </FormSection>

              {/* ── SECTION 7: Advanced Checklist ── */}
              <FormSection title="☑️ Advanced Checklist (Tasks)" gold={gold} card={card} bdr={bdr} tx={tx} tx2={tx2}>
                <div style={{ fontSize:'0.76rem', color:tx2, marginBottom:12 }}>Each task has: name, amount, assigned employee, due date, work status & payment status</div>
                {formData.checklist.map((item,idx)=>(
                  <div key={idx} style={{ padding:'14px', borderRadius:12, background:card2, border:`1px solid ${bdr}`, marginBottom:12 }}>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:10 }}>
                      <div>
                        <Label tx2={tx2}>Task Name *</Label>
                        <input style={inp} placeholder="Task description" value={item.task} onChange={e=>updateChecklistItem(idx,'task',e.target.value)}/>
                      </div>
                      <div>
                        <Label tx2={tx2}>Amount (₹)</Label>
                        <input type="number" style={inp} placeholder="Task amount" value={item.amount} onChange={e=>updateChecklistItem(idx,'amount',e.target.value)}/>
                      </div>
                      <div>
                        <Label tx2={tx2}>Assigned Employee</Label>
                        <select style={inp} value={item.assignedTo} onChange={e=>updateChecklistItem(idx,'assignedTo',e.target.value)}>
                          <option value="">-- Select employee --</option>
                          {team.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <Label tx2={tx2}>Due Date</Label>
                        <input type="date" style={inp} value={item.dueDate} onChange={e=>updateChecklistItem(idx,'dueDate',e.target.value)}/>
                      </div>
                      <div>
                        <Label tx2={tx2}>Work Status</Label>
                        <select style={inp} value={item.workStatus} onChange={e=>updateChecklistItem(idx,'workStatus',e.target.value)}>
                          <option value="pending">🕐 Pending</option>
                          <option value="inprogress">⚡ In Progress</option>
                          <option value="completed">✅ Completed</option>
                        </select>
                      </div>
                      <div>
                        <Label tx2={tx2}>Payment Status</Label>
                        <select style={inp} value={item.paymentStatus} onChange={e=>updateChecklistItem(idx,'paymentStatus',e.target.value)}>
                          <option value="pending">⏳ Pending</option>
                          <option value="paid">✅ Paid</option>
                        </select>
                      </div>
                    </div>
                    <button onClick={()=>removeChecklistItem(idx)} style={{ padding:'5px 14px', borderRadius:7, background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)', color:'#ef4444', cursor:'pointer', fontSize:'0.72rem', fontWeight:700 }}>✕ Remove Task</button>
                  </div>
                ))}
                <button onClick={addChecklistItem} style={{ width:'100%', padding:'11px', borderRadius:10, background:gBg, border:`2px dashed ${gBdr}`, color:gold, cursor:'pointer', fontSize:'0.78rem', fontWeight:700 }}>+ Add Task to Checklist</button>
              </FormSection>

              {/* ── SECTION 8: Files ── */}
              <FormSection title="📁 Project Files (Designs, Requirements, References)" gold={gold} card={card} bdr={bdr} tx={tx} tx2={tx2}>
                <label style={{ display:'flex', alignItems:'center', gap:12, padding:'14px 16px', borderRadius:10, border:`2px dashed ${projectFiles.length>0?gold:bdr}`, cursor:'pointer', background:projectFiles.length>0?gBg:'transparent', transition:'all 0.2s' }}>
                  <span style={{ fontSize:'1.5rem' }}>📁</span>
                  <div>
                    <div style={{ fontSize:'0.8rem', color:projectFiles.length>0?gold:tx2, fontWeight:600 }}>
                      {projectFiles.length>0?`${projectFiles.length} file(s) selected`:'Click to upload files'}
                    </div>
                    <div style={{ fontSize:'0.65rem', color:tx2 }}>Images, PDFs, Docs, Zip — max 30MB each, up to 10 files</div>
                  </div>
                  <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip,.txt" style={{ display:'none' }} onChange={e=>setProjectFiles([...e.target.files])}/>
                </label>
                {projectFiles.length>0 && (
                  <div style={{ marginTop:10, display:'flex', flexWrap:'wrap', gap:6 }}>
                    {[...projectFiles].map((f,i)=>(
                      <span key={i} style={{ padding:'3px 10px', borderRadius:999, background:gBg, border:`1px solid ${gBdr}`, color:gold, fontSize:'0.68rem', fontWeight:600 }}>📎 {f.name}</span>
                    ))}
                  </div>
                )}
                {selected?.project_files?.length>0 && (
                  <div style={{ marginTop:12 }}>
                    <div style={{ fontSize:'0.65rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:6 }}>Existing Files</div>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                      {selected.project_files.map((f,i)=>(
                        <a key={i} href={f.url} target="_blank" rel="noreferrer" style={{ padding:'3px 10px', borderRadius:999, background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.2)', color:'#3b82f6', fontSize:'0.68rem', fontWeight:600, textDecoration:'none' }}>⬇ {f.name}</a>
                      ))}
                    </div>
                  </div>
                )}
              </FormSection>

              {/* ── SECTION 9: Notes ── */}
              <FormSection title="📝 CEO Notes & Instructions" gold={gold} card={card} bdr={bdr} tx={tx} tx2={tx2}>
                <textarea style={{ ...inp, minHeight:100, resize:'vertical' }}
                  placeholder="Internal notes, special instructions, CEO remarks for team..." value={formData.notes} onChange={e=>setFormData(f=>({...f,notes:e.target.value}))}/>
              </FormSection>

              {/* ── SAVE BUTTON ── */}
              <div style={{ display:'flex', gap:12, paddingBottom:40 }}>
                <button onClick={()=>setView('list')} style={{ flex:1, padding:'13px', borderRadius:12, background:card2, border:`1px solid ${bdr}`, color:tx2, cursor:'pointer', fontWeight:600, fontSize:'0.84rem' }}>Cancel</button>
                <button onClick={save} disabled={saving} style={{ flex:3, padding:'13px', borderRadius:12, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', border:'none', cursor:saving?'not-allowed':'pointer', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', letterSpacing:'0.06em', opacity:saving?0.75:1, boxShadow:'0 6px 20px rgba(180,83,9,0.3)' }}>
                  {saving?'⏳ Saving...':`💾 ${selected?'Update Project':'Create Project'}`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── DETAIL VIEW ── */}
        {view==='detail' && (
          <ProjectDetail project={detailProject} loading={loadingDetail} onBack={()=>setView('list')} onEdit={()=>openEdit(detailProject)} onDelete={()=>{ del(detailProject?.id); setView('list') }} team={team} dark={dark} tx={tx} tx2={tx2} card={card} card2={card2} bdr={bdr} gold={gold} gBg={gBg} gBdr={gBdr} SC={SC} PC={PC}/>
        )}
      </div>
    </div>
  )
}

// ── Sub-components ──
function FormSection({ title, children, gold, card, bdr, tx, tx2 }) {
  return (
    <div style={{ padding:24, borderRadius:18, background:card, border:`1px solid ${bdr}` }}>
      <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold, marginBottom:18, paddingBottom:12, borderBottom:`1px solid ${bdr}` }}>{title}</div>
      {children}
    </div>
  )
}

function Label({ children, tx2 }) {
  return <div style={{ fontSize:'0.63rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:5 }}>{children}</div>
}

function ProjectDetail({ project:p, loading, onBack, onEdit, onDelete, team, dark, tx, tx2, card, card2, bdr, gold, gBg, gBdr, SC, PC }) {
  if (loading || !p) return (
    <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', minHeight:'60vh', flexDirection:'column', gap:14 }}>
      <div className="spinner"/>
      <div style={{ color:tx2, fontSize:'0.82rem' }}>Loading project details...</div>
    </div>
  )

  const checklist = p.checklist || []
  const paymentPlan = p.payment_plan || p.paymentPlan || []
  const breakdown = p.budget_breakdown || p.budgetBreakdown || []
  const projectFiles = p.project_files || p.projectFiles || []
  const teamMembers = p.team_members || []
  const today = new Date().toISOString().split('T')[0]
  const overdue = p.deadline && p.deadline.slice(0,10) < today && p.status !== 'DONE'

  return (
    <div style={{ padding:28, maxWidth:1000, margin:'0 auto' }}>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24, flexWrap:'wrap', gap:14 }}>
        <button onClick={onBack} style={{ padding:'8px 18px', borderRadius:9, background:dark?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.06)', border:`1px solid ${bdr}`, color:tx2, cursor:'pointer', fontWeight:600, fontSize:'0.8rem' }}>← Back</button>
        <div style={{ display:'flex', gap:10 }}>
          <button onClick={onEdit} style={{ padding:'8px 18px', borderRadius:9, background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.2)', color:'#3b82f6', cursor:'pointer', fontWeight:700, fontSize:'0.8rem' }}>✏️ Edit</button>
          <button onClick={onDelete} style={{ padding:'8px 18px', borderRadius:9, background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)', color:'#ef4444', cursor:'pointer', fontWeight:700, fontSize:'0.8rem' }}>🗑 Delete</button>
        </div>
      </div>

      {/* Thumbnail + Title */}
      {p.thumbnail && (
        <div style={{ borderRadius:18, overflow:'hidden', marginBottom:20, height:280 }}>
          <img src={p.thumbnail} alt={p.title} style={{ width:'100%', height:'auto', maxHeight:320, objectFit:'contain', display:'block' }}/>
        </div>
      )}

      <div style={{ padding:24, borderRadius:18, background:card, border:`1px solid ${bdr}`, marginBottom:20 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
          <div>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.3rem', color:gold, marginBottom:8 }}>{p.title}</div>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              <span style={{ padding:'3px 12px', borderRadius:999, fontSize:'0.65rem', fontWeight:700, background:`${SC[p.status]||'#94a3b8'}18`, color:SC[p.status]||'#94a3b8', border:`1px solid ${SC[p.status]||'#94a3b8'}25` }}>{p.status?.replace('_',' ')}</span>
              {p.priority && <span style={{ padding:'3px 12px', borderRadius:999, fontSize:'0.65rem', fontWeight:700, background:`${PC[p.priority]}18`, color:PC[p.priority] }}>{p.priority} PRIORITY</span>}
              {p.category && <span style={{ padding:'3px 12px', borderRadius:999, fontSize:'0.65rem', fontWeight:700, background:'rgba(168,85,247,0.1)', color:'#a855f7' }}>{p.category}</span>}
            </div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.6rem', color:'#22c55e' }}>₹{(p.budget||0).toLocaleString('en-IN')}</div>
            <div style={{ fontSize:'0.68rem', color:tx2 }}>Total Budget</div>
          </div>
        </div>
        {p.description && <div style={{ marginTop:14, fontSize:'0.85rem', color:tx2, lineHeight:1.8 }}>{p.description}</div>}

        {/* Info Row */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))', gap:10, marginTop:16 }}>
          {[
            ['📅 Deadline', p.deadline?new Date(p.deadline).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'}):'—', overdue?'#ef4444':tx],
            ['📊 Progress', `${p.progress||0}%`, gold],
            ['🏗 Created', new Date(p.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'}), tx2],
          ].map(([l,v,c])=>(
            <div key={l} style={{ padding:'10px 12px', borderRadius:9, background:card2, border:`1px solid ${bdr}` }}>
              <div style={{ fontSize:'0.58rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:4 }}>{l}</div>
              <div style={{ fontSize:'0.85rem', color:c, fontWeight:700 }}>{v}</div>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div style={{ marginTop:14 }}>
          <div style={{ height:8, background:dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.07)', borderRadius:4, overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${p.progress||0}%`, background:`linear-gradient(90deg,${SC[p.status]||gold},${SC[p.status]||gold}aa)`, borderRadius:4, transition:'width 0.6s' }}/>
          </div>
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        {/* Client Details */}
        <DetailCard title="🤝 Client Details" gold={gold} card={card} bdr={bdr} tx={tx} tx2={tx2}>
          {p.client_logo && <img src={p.client_logo} alt="" style={{ width:48,height:48,borderRadius:10,objectFit:'cover',marginBottom:10,border:`1px solid ${bdr}` }}/>}
          {[['Name',p.client_name||'—'],['Email',p.client_email||'—'],['Phone',p.client_phone||'—'],['Address',p.client_address||'—']].map(([l,v])=>(
            <div key={l} style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:`1px solid ${bdr}` }}>
              <span style={{ fontSize:'0.72rem', color:tx2 }}>{l}</span>
              <span style={{ fontSize:'0.76rem', color:tx, fontWeight:600 }}>{v}</span>
            </div>
          ))}
        </DetailCard>

        {/* Team */}
        <DetailCard title="👥 Assigned Team" gold={gold} card={card} bdr={bdr} tx={tx} tx2={tx2}>
          {p.hr_details && (
            <div style={{ padding:'8px 10px', borderRadius:8, background:gBg, border:`1px solid ${gBdr}`, marginBottom:8 }}>
              <div style={{ fontSize:'0.6rem', color:gold, fontWeight:700, letterSpacing:'0.08em', marginBottom:3 }}>HR MANAGER</div>
              <div style={{ fontSize:'0.82rem', color:tx, fontWeight:700 }}>{p.hr_details.name}</div>
            </div>
          )}
          {teamMembers.length > 0
            ? teamMembers.map(m=>(
                <div key={m.id} style={{ display:'flex', alignItems:'center', gap:9, padding:'8px 0', borderBottom:`1px solid ${bdr}` }}>
                  <div style={{ width:30,height:30,borderRadius:'50%',background:'rgba(59,130,246,0.15)',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,color:'#3b82f6',fontSize:'0.8rem',flexShrink:0 }}>
                    {m.avatar?<img src={m.avatar} alt="" style={{ width:'100%',height:'100%',borderRadius:'50%',objectFit:'cover' }}/>:m.name.charAt(0)}
                  </div>
                  <div>
                    <div style={{ fontSize:'0.8rem', color:tx, fontWeight:700 }}>{m.name}</div>
                    <div style={{ fontSize:'0.62rem', color:tx2 }}>{m.designation||m.role}</div>
                  </div>
                </div>
              ))
            : <div style={{ color:tx2, fontSize:'0.8rem', padding:'10px 0' }}>No team members assigned</div>
          }
          {p.tech_stack?.length>0 && (
            <div style={{ marginTop:10 }}>
              <div style={{ fontSize:'0.6rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:6 }}>Tech Stack</div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
                {p.tech_stack.map((t,i)=><span key={i} style={{ padding:'2px 9px', borderRadius:999, background:'rgba(59,130,246,0.1)', color:'#3b82f6', fontSize:'0.65rem', fontWeight:700, border:'1px solid rgba(59,130,246,0.2)' }}>{t}</span>)}
              </div>
            </div>
          )}
        </DetailCard>
      </div>

      {/* Agreement */}
      {(p.agreement_url) && (
        <div style={{ padding:20, borderRadius:16, background:card, border:`1px solid ${bdr}`, marginTop:20 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.85rem', color:gold, marginBottom:12 }}>📜 Project Agreement</div>
          <a href={p.agreement_url} target="_blank" rel="noreferrer" style={{ display:'inline-flex', alignItems:'center', gap:10, padding:'11px 18px', borderRadius:10, background:gBg, border:`1px solid ${gBdr}`, color:gold, textDecoration:'none', fontWeight:700, fontSize:'0.8rem' }}>
            📄 {p.agreement_name||'View Agreement'} →
          </a>
        </div>
      )}

      {/* Budget Breakdown */}
      {breakdown.length>0 && (
        <div style={{ padding:20, borderRadius:16, background:card, border:`1px solid ${bdr}`, marginTop:20 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.85rem', color:gold, marginBottom:14 }}>💰 Budget Breakdown</div>
          {breakdown.map((b,i)=>(
            <div key={i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 0', borderBottom:`1px solid ${bdr}` }}>
              <div>
                <div style={{ fontSize:'0.84rem', color:tx, fontWeight:700 }}>{b.phase||`Phase ${i+1}`}</div>
                {b.description&&<div style={{ fontSize:'0.7rem', color:tx2 }}>{b.description}</div>}
              </div>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, color:'#22c55e', fontSize:'0.92rem' }}>₹{Number(b.amount||0).toLocaleString('en-IN')}</div>
            </div>
          ))}
          <div style={{ display:'flex', justifyContent:'flex-end', paddingTop:10 }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, color:gold, fontSize:'1rem' }}>Total: ₹{breakdown.reduce((s,b)=>s+Number(b.amount||0),0).toLocaleString('en-IN')}</div>
          </div>
        </div>
      )}

      {/* Payment Plan */}
      {paymentPlan.length>0 && (
        <div style={{ padding:20, borderRadius:16, background:card, border:`1px solid ${bdr}`, marginTop:20 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.85rem', color:gold, marginBottom:14 }}>💳 Payment Plan (Milestones)</div>
          {paymentPlan.map((m,i)=>(
            <div key={i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'12px 0', borderBottom:`1px solid ${bdr}` }}>
              <div>
                <div style={{ fontSize:'0.84rem', color:tx, fontWeight:700 }}>{m.milestone||`Milestone ${i+1}`}</div>
                {m.dueDate&&<div style={{ fontSize:'0.68rem', color:tx2, marginTop:2 }}>📅 Due: {new Date(m.dueDate).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</div>}
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, color:'#3b82f6', fontSize:'0.92rem' }}>₹{Number(m.amount||0).toLocaleString('en-IN')}</div>
                <span style={{ padding:'2px 9px', borderRadius:999, fontSize:'0.62rem', fontWeight:700, background:m.status==='paid'?'rgba(34,197,94,0.12)':'rgba(245,158,11,0.12)', color:m.status==='paid'?'#22c55e':'#f59e0b' }}>
                  {m.status==='paid'?'✅ Paid':'⏳ Pending'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Checklist */}
      {checklist.length>0 && (
        <div style={{ padding:20, borderRadius:16, background:card, border:`1px solid ${bdr}`, marginTop:20 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.85rem', color:gold }}>☑️ Checklist ({checklist.filter(c=>c.workStatus==='completed').length}/{checklist.length} done)</div>
            <div style={{ fontSize:'0.75rem', color:'#22c55e', fontWeight:700 }}>
              ₹{checklist.filter(c=>c.paymentStatus==='paid').reduce((s,c)=>s+Number(c.amount||0),0).toLocaleString('en-IN')} paid
            </div>
          </div>
          {checklist.map((c,i)=>{
            const mem = team.find(m=>m.id===c.assignedTo)
            const wsColor = c.workStatus==='completed'?'#22c55e':c.workStatus==='inprogress'?'#3b82f6':'#f59e0b'
            return (
              <div key={c.id||i} style={{ padding:'12px 14px', borderRadius:10, background:card2, border:`1px solid ${bdr}`, marginBottom:8 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:8 }}>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:'0.85rem', color:tx, fontWeight:700, marginBottom:4 }}>{c.task}</div>
                    <div style={{ display:'flex', gap:10, flexWrap:'wrap', fontSize:'0.68rem', color:tx2 }}>
                      {mem&&<span>👤 {mem.name}</span>}
                      {c.dueDate&&<span>📅 {new Date(c.dueDate).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</span>}
                      {c.amount&&<span style={{ color:'#22c55e', fontWeight:700 }}>₹{Number(c.amount).toLocaleString('en-IN')}</span>}
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:7, flexShrink:0 }}>
                    <span style={{ padding:'3px 9px', borderRadius:999, fontSize:'0.62rem', fontWeight:700, background:`${wsColor}18`, color:wsColor }}>
                      {c.workStatus==='completed'?'✅ Done':c.workStatus==='inprogress'?'⚡ In Progress':'🕐 Pending'}
                    </span>
                    <span style={{ padding:'3px 9px', borderRadius:999, fontSize:'0.62rem', fontWeight:700, background:c.paymentStatus==='paid'?'rgba(34,197,94,0.12)':'rgba(245,158,11,0.12)', color:c.paymentStatus==='paid'?'#22c55e':'#f59e0b' }}>
                      {c.paymentStatus==='paid'?'💰 Paid':'⏳ Unpaid'}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Project Files */}
      {projectFiles.length>0 && (
        <div style={{ padding:20, borderRadius:16, background:card, border:`1px solid ${bdr}`, marginTop:20 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.85rem', color:gold, marginBottom:14 }}>📁 Project Files</div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
            {projectFiles.map((f,i)=>(
              <a key={i} href={f.url} target="_blank" rel="noreferrer" style={{ display:'flex', alignItems:'center', gap:7, padding:'8px 14px', borderRadius:9, background:gBg, border:`1px solid ${gBdr}`, color:gold, textDecoration:'none', fontSize:'0.76rem', fontWeight:700 }}>
                📎 {f.name||`File ${i+1}`}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Notes */}
      {p.notes && (
        <div style={{ padding:20, borderRadius:16, background:gBg, border:`1px solid ${gBdr}`, marginTop:20 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.85rem', color:gold, marginBottom:10 }}>📝 CEO Notes</div>
          <div style={{ fontSize:'0.84rem', color:tx, lineHeight:1.8, whiteSpace:'pre-wrap' }}>{p.notes}</div>
        </div>
      )}

      <div style={{ height:40 }}/>
    </div>
  )
}

function DetailCard({ title, children, gold, card, bdr, tx, tx2 }) {
  return (
    <div style={{ padding:20, borderRadius:16, background:card, border:`1px solid ${bdr}` }}>
      <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.85rem', color:gold, marginBottom:14 }}>{title}</div>
      {children}
    </div>
  )
}
