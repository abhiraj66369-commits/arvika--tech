import React, { useState, useEffect } from 'react'
import Sidebar from '../../components/Sidebar'
import API from '../../utils/api'
import toast from 'react-hot-toast'

const ROLES = ['Developer','Frontend Developer','Backend Developer','Full Stack Developer','HR Manager','UI/UX Designer','Project Manager','QA Engineer','DevOps Engineer','Data Analyst','Content Writer','Digital Marketer','Peon / Office Boy','Other']
const EMPTY = { name:'', email:'', password:'', role:'TEAM', phone:'', designation:'', salary:'', joinDate:'', gender:'', dob:'' }

export default function CEOTeam() {
  const [members, setMembers] = useState([])
  const [pending, setPending] = useState([])
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState(null)
  const [identityProof, setIdentityProof] = useState(null)
  const [employeeImage, setEmployeeImage] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('active')
  const [approveModal, setApproveModal] = useState(null)
  const [approveSalary, setApproveSalary] = useState('')

  const load = async () => {
    try {
      const all = await API.get('/users')
      const team = all.data.filter(u => ['TEAM','HR'].includes(u.role))
      setMembers(team.filter(u => u.active))
      setPending(team.filter(u => !u.active))
    } catch {}
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const save = async () => {
    if (!form.name||!form.email) return toast.error('Name and email required')
    if (!editing && !form.password) return toast.error('Password required')
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k,v]) => { if(v) fd.append(k,v) })
      if (identityProof) fd.append('identityProof', identityProof)
      if (employeeImage) fd.append('employeeImage', employeeImage)
      if (editing) {
        await API.put(`/users/${editing.id}`, form)
        toast.success('Member updated!')
      } else {
        await API.post('/auth/add-member', fd)
        toast.success('Member added!')
      }
      setModal(false); setForm(EMPTY); setEditing(null); setIdentityProof(null); setEmployeeImage(null); load()
    } catch (err) { toast.error(err.response?.data?.error||'Error') }
  }

  const del = async (id) => {
    if (!confirm('Remove this member?')) return
    await API.delete(`/users/${id}`); load(); toast.success('Removed')
  }

  const approve = async (id, active) => {
    try {
      await API.patch(`/auth/approve/${id}`, { active, salary: Number(approveSalary)||0 })
      toast.success(active ? '✅ Employee approved & activated!' : '❌ Registration rejected')
      setApproveModal(null); setApproveSalary(''); load()
    } catch (err) { toast.error(err.response?.data?.error||'Error') }
  }

  const roleColor = { HR:'#7c3aed', TEAM:'#1d4ed8' }
  const set = (k,v) => setForm(f=>({...f,[k]:v}))

  return (
    <div className="dash-layout">
      <Sidebar />
      <div className="dash-main">
        <div className="dash-header">
          <div>
            <div className="dash-title">👥 Team Management</div>
            <div style={{ color:'var(--text3)', fontSize:'0.82rem' }}>{members.length} active · {pending.length} pending approval</div>
          </div>
          <button className="btn btn-gold btn-sm" onClick={()=>{ setForm(EMPTY); setEditing(null); setIdentityProof(null); setEmployeeImage(null); setModal(true) }}>+ Add Employee</button>
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', gap:8, marginBottom:24 }}>
          {[['active',`Active (${members.length})`],['pending',`Pending Approval (${pending.length})`]].map(([key,label]) => (
            <button key={key} onClick={()=>setTab(key)} style={{ padding:'8px 18px', borderRadius:8, border:`1px solid ${tab===key?'var(--gold2)':'var(--border)'}`, background:tab===key?'rgba(217,119,6,0.1)':'var(--bg2)', color:tab===key?'var(--gold2)':'var(--text3)', cursor:'pointer', fontWeight:700, fontSize:'0.8rem', transition:'all 0.2s', position:'relative' }}>
              {label}
              {key==='pending' && pending.length>0 && <span style={{ position:'absolute', top:-6, right:-6, width:16, height:16, borderRadius:'50%', background:'#ef4444', color:'#fff', fontSize:'0.6rem', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:900 }}>{pending.length}</span>}
            </button>
          ))}
        </div>

        {loading ? <div style={{ display:'flex',justifyContent:'center',padding:60 }}><div className="spinner" /></div> : (
          <>
            {/* Active members */}
            {tab === 'active' && (
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:16 }}>
                {members.map(m => (
                  <div key={m.id} className="card" style={{ padding:24, borderTop:`3px solid ${roleColor[m.role]||'#64748b'}` }}>
                    <div style={{ display:'flex', alignItems:'flex-start', gap:14, marginBottom:16 }}>
                      {m.employeeImage ? (
                        <img src={`https://arvika-tech-4ttr.onrender.com/uploads/${m.employeeImage}`} alt={m.name} style={{ width:52, height:52, borderRadius:'50%', objectFit:'cover', border:`2px solid ${roleColor[m.role]||'#64748b'}40`, flexShrink:0 }} onError={e=>{e.target.style.display='none'; e.target.parentNode.innerHTML=`<div style="width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,${roleColor[m.role]||'#64748b'},#334155);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:1.2rem;flex-shrink:0">${m.name?.charAt(0)}</div>`}} />
                      ) : (
                        <div style={{ width:52, height:52, borderRadius:'50%', background:`linear-gradient(135deg,${roleColor[m.role]||'#64748b'},#334155)`, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:900, fontSize:'1.2rem', flexShrink:0 }}>{m.name?.charAt(0)}</div>
                      )}
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontWeight:700, fontSize:'0.95rem', color:'var(--text)', marginBottom:4 }}>{m.name}</div>
                        <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                          <span className={`badge ${m.role==='HR'?'badge-orange':'badge-blue'}`}>{m.role}</span>
                          {m.designation && <span className="badge badge-gray">{m.designation}</span>}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontSize:'0.8rem', color:'var(--text3)', display:'flex', flexDirection:'column', gap:5, marginBottom:14 }}>
                      <span>📧 {m.email}</span>
                      {m.phone && <span>📞 {m.phone}</span>}
                      {m.gender && <span>👤 {m.gender}{m.dob?` · DOB: ${new Date(m.dob).toLocaleDateString('en-IN')}`  :''}</span>}
                      {m.joinDate && <span>📅 Joined: {new Date(m.joinDate).toLocaleDateString('en-IN')}</span>}
                      <span style={{ color:'var(--gold2)', fontWeight:700, fontSize:'0.85rem' }}>💰 ₹{(m.salary||0).toLocaleString('en-IN')}/month</span>
                      {m.nextSalaryDate && <span style={{ color:'#15803d', fontSize:'0.75rem', fontWeight:600 }}>📅 Next salary: {new Date(m.nextSalaryDate).toLocaleDateString('en-IN')}</span>}
                    </div>
                    {m.identityProof && (
                      <a href={`https://arvika-tech-4ttr.onrender.com/uploads/${m.identityProof}`} target="_blank" rel="noreferrer" style={{ display:'inline-flex', alignItems:'center', gap:6, fontSize:'0.72rem', color:'var(--primary)', textDecoration:'none', marginBottom:12, padding:'4px 10px', background:'rgba(29,78,216,0.08)', borderRadius:6, border:'1px solid rgba(29,78,216,0.15)' }}>📄 View Identity Proof</a>
                    )}
                    <div style={{ display:'flex', gap:8 }}>
                      <button className="btn btn-sm" style={{ flex:1, background:'var(--bg2)', border:'1px solid var(--border)', color:'var(--text2)' }} onClick={()=>{ setEditing(m); setForm({...m, password:'', salary:m.salary||''}); setModal(true) }}>✏️ Edit</button>
                      <button className="btn btn-sm btn-danger" onClick={()=>del(m.id)}>🗑</button>
                    </div>
                  </div>
                ))}
                {members.length===0 && <div style={{ gridColumn:'1/-1', textAlign:'center', padding:60, color:'var(--text3)' }}><div style={{ fontSize:'3rem', marginBottom:12 }}>👥</div>No active team members. Add from button above or approve pending requests.</div>}
              </div>
            )}

            {/* Pending approval */}
            {tab === 'pending' && (
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {pending.map(m => (
                  <div key={m.id} className="card" style={{ padding:24, borderLeft:'4px solid #f59e0b' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:16, flexWrap:'wrap' }}>
                      <div style={{ display:'flex', gap:14, alignItems:'center' }}>
                        {m.employeeImage ? (
                          <img src={`https://arvika-tech-4ttr.onrender.com/uploads/${m.employeeImage}`} alt={m.name} style={{ width:56, height:56, borderRadius:'50%', objectFit:'cover', border:'2px solid rgba(245,158,11,0.4)', flexShrink:0 }} onError={e=>{e.target.style.display='none';e.target.parentNode.innerHTML=`<div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#f59e0b,#334155);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:1.3rem;flex-shrink:0">${m.name?.charAt(0)}</div>`}} />
                        ) : (
                          <div style={{ width:56, height:56, borderRadius:'50%', background:'linear-gradient(135deg,#f59e0b,#334155)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:900, fontSize:'1.3rem', flexShrink:0 }}>{m.name?.charAt(0)}</div>
                        )}
                        <div>
                          <div style={{ fontWeight:700, fontSize:'1rem', color:'var(--text)', marginBottom:4 }}>{m.name}</div>
                          <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:6 }}>
                            <span className="badge badge-yellow">PENDING APPROVAL</span>
                            <span className="badge badge-blue">{m.designation||m.role}</span>
                          </div>
                          <div style={{ fontSize:'0.78rem', color:'var(--text3)', display:'flex', gap:16, flexWrap:'wrap' }}>
                            <span>📧 {m.email}</span>
                            <span>📞 {m.phone}</span>
                            {m.gender && <span>👤 {m.gender}</span>}
                            {m.dob && <span>🎂 {new Date(m.dob).toLocaleDateString('en-IN')}</span>}
                          </div>
                        </div>
                      </div>
                      <div style={{ display:'flex', gap:8, flexShrink:0 }}>
                        {m.identityProof && <a href={`https://arvika-tech-4ttr.onrender.com/uploads/${m.identityProof}`} target="_blank" rel="noreferrer" className="btn btn-sm" style={{ background:'var(--bg2)', border:'1px solid var(--border)', color:'var(--text2)', textDecoration:'none' }}>📄 ID Proof</a>}
                        <button className="btn btn-sm btn-success" onClick={()=>{ setApproveModal(m); setApproveSalary(m.salary||'') }}>✅ Approve</button>
                        <button className="btn btn-sm btn-danger" onClick={()=>approve(m.id, false)}>❌ Reject</button>
                      </div>
                    </div>
                    <div style={{ marginTop:12, fontSize:'0.72rem', color:'var(--text3)' }}>Applied: {new Date(m.createdAt).toLocaleString('en-IN')}</div>
                  </div>
                ))}
                {pending.length===0 && <div style={{ textAlign:'center', padding:60, color:'var(--text3)' }}><div style={{ fontSize:'3rem', marginBottom:12 }}>✅</div>No pending approvals</div>}
              </div>
            )}
          </>
        )}

        {/* Approve Modal */}
        {approveModal && (
          <div className="modal-overlay" onClick={()=>setApproveModal(null)}>
            <div className="modal" style={{ maxWidth:420 }} onClick={e=>e.stopPropagation()}>
              <h3 style={{ fontFamily:"'Cinzel',serif", fontWeight:700, color:'var(--text)', marginBottom:6 }}>Approve: {approveModal.name}</h3>
              <p style={{ color:'var(--text3)', fontSize:'0.84rem', marginBottom:20 }}>Set monthly salary and activate the account.</p>
              <div style={{ marginBottom:16 }}>
                <label className="label">Monthly Salary (₹)</label>
                <input className="input" type="number" value={approveSalary} onChange={e=>setApproveSalary(e.target.value)} placeholder="e.g. 15000" />
              </div>
              <div style={{ display:'flex', gap:10 }}>
                <button className="btn btn-success" style={{ flex:1, justifyContent:'center' }} onClick={()=>approve(approveModal.id, true)}>✅ Approve & Activate</button>
                <button className="btn" style={{ background:'var(--bg2)',border:'1px solid var(--border)',color:'var(--text2)' }} onClick={()=>setApproveModal(null)}>Cancel</button>
              </div>
            </div>
          </div>
        )}

        {/* Add/Edit Modal */}
        {modal && (
          <div className="modal-overlay" onClick={()=>setModal(false)}>
            <div className="modal" style={{ maxWidth:560 }} onClick={e=>e.stopPropagation()}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:20 }}>
                <h3 style={{ fontFamily:"'Cinzel',serif", fontWeight:700, color:'var(--text)' }}>{editing?'Edit':'Add'} Employee</h3>
                <button onClick={()=>setModal(false)} style={{ background:'none',border:'none',cursor:'pointer',color:'var(--text3)',fontSize:'1.2rem' }}>✕</button>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div><label className="label">Full Name *</label><input className="input" value={form.name} onChange={e=>set('name',e.target.value)} /></div>
                <div><label className="label">Phone *</label><input className="input" value={form.phone} onChange={e=>set('phone',e.target.value)} /></div>
                <div style={{ gridColumn:'1/-1' }}><label className="label">Email *</label><input className="input" type="email" value={form.email} onChange={e=>set('email',e.target.value)} /></div>
                <div style={{ gridColumn:'1/-1' }}><label className="label">Password {editing?'(blank = no change)':' *'}</label><input className="input" type="password" value={form.password} onChange={e=>set('password',e.target.value)} /></div>
                <div>
                  <label className="label">Designation / Role *</label>
                  <select className="input" value={form.designation} onChange={e=>{ set('designation',e.target.value); set('role', e.target.value==='HR Manager'?'HR':'TEAM') }}>
                    <option value="">Select</option>
                    {ROLES.map(r=><option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Gender</label>
                  <select className="input" value={form.gender} onChange={e=>set('gender',e.target.value)}>
                    <option value="">Select</option>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
                <div><label className="label">Date of Birth</label><input className="input" type="date" value={form.dob} onChange={e=>set('dob',e.target.value)} /></div>
                <div><label className="label">Join Date</label><input className="input" type="date" value={form.joinDate} onChange={e=>set('joinDate',e.target.value)} /></div>
                <div style={{ gridColumn:'1/-1' }}><label className="label">Monthly Salary (₹)</label><input className="input" type="number" value={form.salary} onChange={e=>set('salary',e.target.value)} placeholder="e.g. 15000" /></div>
                <div>
                  <label className="label">Employee Photo</label>
                  <input type="file" accept="image/*" onChange={e=>setEmployeeImage(e.target.files[0])} style={{ width:'100%', padding:'9px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:8, color:'var(--text3)', fontSize:'0.82rem', cursor:'pointer' }} />
                </div>
                <div>
                  <label className="label">Identity Proof (PDF/Image)</label>
                  <input type="file" accept=".pdf,image/*" onChange={e=>setIdentityProof(e.target.files[0])} style={{ width:'100%', padding:'9px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:8, color:'var(--text3)', fontSize:'0.82rem', cursor:'pointer' }} />
                </div>
              </div>
              <div style={{ display:'flex', gap:10, marginTop:20 }}>
                <button className="btn btn-gold" style={{ flex:1, justifyContent:'center' }} onClick={save}>{editing?'Update':'Add'} Employee</button>
                <button className="btn" style={{ background:'var(--bg2)',border:'1px solid var(--border)',color:'var(--text2)' }} onClick={()=>setModal(false)}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
