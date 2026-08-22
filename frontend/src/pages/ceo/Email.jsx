import React, { useState, useEffect } from 'react'
import API from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'

export default function CEOEmail() {
  const { user } = useAuth()
  const { dark } = useTheme()
  const [contacts, setContacts] = useState([])
  const [history, setHistory]   = useState([])
  const [tab, setTab]           = useState('compose') // compose | history
  const [to, setTo]             = useState({ email:'', name:'', userId:'' })
  const [subject, setSubject]   = useState('')
  const [body, setBody]         = useState('')
  const [attachments, setAttachments] = useState([])
  const [sending, setSending]   = useState(false)
  const [customEmail, setCustomEmail] = useState(false)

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

  useEffect(()=>{ loadData() },[])

  const loadData = async()=>{
    try {
      const [c,h] = await Promise.all([API.get('/email/contacts'), API.get('/email/history')])
      setContacts(c.data||[])
      setHistory(h.data||[])
    } catch {}
  }

  const send = async(e)=>{
    e.preventDefault()
    if (!to.email||!subject||!body) return toast.error('Fill all required fields')
    setSending(true)
    try {
      const fd = new FormData()
      fd.append('toEmail', to.email)
      fd.append('toName', to.name)
      if (to.userId) fd.append('toUserId', to.userId)
      fd.append('subject', subject)
      fd.append('body', body)
      attachments.forEach(f=>fd.append('attachments',f))
      await API.post('/email/send', fd, { headers:{'Content-Type':'multipart/form-data'} })
      toast.success(`✅ Email sent to ${to.email}!`)
      setSubject(''); setBody(''); setAttachments([]); setTo({ email:'', name:'', userId:'' })
      loadData(); setTab('history')
    } catch(e){ toast.error(e.response?.data?.error||'Send failed') }
    setSending(false)
  }

  const del = async(id)=>{
    try { await API.delete(`/email/${id}`); loadData(); toast.success('Deleted') } catch {}
  }

  const roleColor = r=>({ CEO:'#f59e0b', CLIENT:'#10b981', TEAM:'#3b82f6', HR:'#a855f7' }[r]||'#94a3b8')

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, padding:28, overflowY:'auto' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24, flexWrap:'wrap', gap:14 }}>
          <div>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:gold }}>📧 Email System</div>
            <div style={{ color:tx2, fontSize:'0.82rem', marginTop:4 }}>Send professional emails to clients & team members</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', gap:6, marginBottom:24, background:card2, borderRadius:12, padding:5, width:'fit-content', border:`1px solid ${bdr}` }}>
          {[['compose','✍️ Compose'],['history','📋 Sent History']].map(([k,l])=>(
            <button key={k} onClick={()=>setTab(k)} style={{ padding:'8px 20px', borderRadius:9, border:'none', background:tab===k?'linear-gradient(135deg,#b45309,#ea580c)':'transparent', color:tab===k?'#fff':tx2, cursor:'pointer', fontWeight:700, fontSize:'0.78rem', transition:'all 0.18s', whiteSpace:'nowrap' }}>{l}</button>
          ))}
        </div>

        {/* COMPOSE */}
        {tab==='compose' && (
          <div style={{ display:'grid', gridTemplateColumns:'1fr 320px', gap:22, alignItems:'start' }}>
            <div style={{ padding:28, borderRadius:18, background:card, border:`1px solid ${bdr}` }}>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold, marginBottom:20 }}>✉️ New Email</div>

              {/* To */}
              <div style={{ marginBottom:14 }}>
                <div style={{ fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:7 }}>To *</div>
                <div style={{ display:'flex', gap:8, marginBottom:8 }}>
                  <button onClick={()=>setCustomEmail(false)} style={{ padding:'5px 14px', borderRadius:999, border:`1.5px solid ${!customEmail?gold:bdr}`, background:!customEmail?gBg:'transparent', color:!customEmail?gold:tx2, cursor:'pointer', fontSize:'0.7rem', fontWeight:700 }}>From Contacts</button>
                  <button onClick={()=>setCustomEmail(true)} style={{ padding:'5px 14px', borderRadius:999, border:`1.5px solid ${customEmail?gold:bdr}`, background:customEmail?gBg:'transparent', color:customEmail?gold:tx2, cursor:'pointer', fontSize:'0.7rem', fontWeight:700 }}>Custom Email</button>
                </div>
                {customEmail ? (
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                    <input style={inp} placeholder="Email address *" value={to.email} onChange={e=>setTo(t=>({...t,email:e.target.value}))}/>
                    <input style={inp} placeholder="Recipient name" value={to.name} onChange={e=>setTo(t=>({...t,name:e.target.value}))}/>
                  </div>
                ) : (
                  <select style={inp} value={to.userId} onChange={e=>{
                    const c = contacts.find(c=>c.id===e.target.value)
                    setTo({ email:c?.email||'', name:c?.name||'', userId:c?.id||'' })
                  }}>
                    <option value="">-- Select contact --</option>
                    {['CLIENT','CEO','TEAM','HR'].map(role=>(
                      <optgroup key={role} label={role}>
                        {contacts.filter(c=>c.role===role).map(c=>(
                          <option key={c.id} value={c.id}>{c.name} — {c.email}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                )}
                {to.email && <div style={{ fontSize:'0.68rem', color:'#22c55e', marginTop:5 }}>📧 Sending to: {to.email}</div>}
              </div>

              {/* Subject */}
              <div style={{ marginBottom:14 }}>
                <div style={{ fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:5 }}>Subject *</div>
                <input style={inp} placeholder="Email subject..." value={subject} onChange={e=>setSubject(e.target.value)}/>
              </div>

              {/* Body */}
              <div style={{ marginBottom:14 }}>
                <div style={{ fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:5 }}>Message *</div>
                <textarea style={{ ...inp, minHeight:180, resize:'vertical' }}
                  placeholder="Write your email message here...&#10;&#10;The email will be automatically formatted with ARVIKA Tech branding (header + footer)."
                  value={body} onChange={e=>setBody(e.target.value)}/>
              </div>

              {/* Attachments */}
              <div style={{ marginBottom:20 }}>
                <div style={{ fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:7 }}>Attachments (optional)</div>
                <label style={{ display:'flex', alignItems:'center', gap:10, padding:'11px 14px', borderRadius:9, border:`2px dashed ${attachments.length?gold:bdr}`, cursor:'pointer', background:attachments.length?gBg:'transparent', transition:'all 0.18s' }}>
                  <span style={{ fontSize:'1.2rem' }}>📎</span>
                  <div>
                    <div style={{ fontSize:'0.78rem', color:attachments.length?gold:tx2, fontWeight:600 }}>
                      {attachments.length?`${attachments.length} file(s) selected`:'Attach files'}
                    </div>
                    <div style={{ fontSize:'0.62rem', color:tx2 }}>Images, PDF, Word, Excel, Zip, Video, TXT — max 25MB each</div>
                  </div>
                  <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip,.txt,video/*" style={{ display:'none' }} onChange={e=>setAttachments([...e.target.files])}/>
                </label>
                {attachments.length>0&&(
                  <div style={{ marginTop:8, display:'flex', flexWrap:'wrap', gap:5 }}>
                    {[...attachments].map((f,i)=>(
                      <span key={i} style={{ padding:'2px 9px', borderRadius:999, background:gBg, border:`1px solid ${gBdr}`, color:gold, fontSize:'0.65rem', fontWeight:600 }}>📎 {f.name}</span>
                    ))}
                  </div>
                )}
              </div>

              <button onClick={send} disabled={sending||!to.email||!subject||!body} style={{
                width:'100%', padding:'13px', borderRadius:12,
                background:to.email&&subject&&body?'linear-gradient(135deg,#b45309,#ea580c)':card2,
                color:to.email&&subject&&body?'#fff':tx2, border:'none',
                cursor:to.email&&subject&&body?'pointer':'not-allowed',
                fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.85rem',
                letterSpacing:'0.06em', opacity:sending?0.7:1,
                boxShadow:to.email&&subject&&body?'0 6px 20px rgba(180,83,9,0.3)':'none'
              }}>
                {sending?'⏳ Sending...':'📤 Send Email'}
              </button>
            </div>

            {/* Right — Preview */}
            <div style={{ padding:22, borderRadius:18, background:card, border:`1px solid ${bdr}` }}>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.85rem', color:gold, marginBottom:14 }}>👁 Email Preview</div>
              <div style={{ borderRadius:12, overflow:'hidden', border:`1px solid ${bdr}` }}>
                <div style={{ background:'linear-gradient(135deg,#b45309,#ea580c)', padding:'16px', textAlign:'center' }}>
                  <div style={{ color:'#fff', fontWeight:900, fontSize:'1rem', letterSpacing:'0.08em' }}>ARVIKA TECH</div>
                  <div style={{ color:'rgba(255,255,255,0.7)', fontSize:'0.62rem', marginTop:3, letterSpacing:'0.1em' }}>EMPOWERING BHARAT</div>
                </div>
                <div style={{ padding:'16px', background:card2 }}>
                  {to.name&&<div style={{ fontSize:'0.78rem', color:tx2, marginBottom:8 }}>Hello <strong style={{ color:tx }}>{to.name}</strong>,</div>}
                  <div style={{ fontSize:'0.78rem', color:tx2, lineHeight:1.8, whiteSpace:'pre-wrap', minHeight:60 }}>
                    {body||<span style={{ opacity:0.4, fontStyle:'italic' }}>Your message will appear here...</span>}
                  </div>
                </div>
                <div style={{ padding:'12px 16px', background:dark?'#1a1b2e':'#f8fafc', borderTop:`1px solid ${bdr}` }}>
                  <div style={{ fontSize:'0.72rem', color:tx, fontWeight:700 }}>{user?.name} — Founder & CEO</div>
                  <div style={{ fontSize:'0.65rem', color:tx2 }}>abhiraj66369@gmail.com · https://arvika-tech.vercel.app</div>
                </div>
              </div>
              <div style={{ marginTop:12, padding:'10px 12px', borderRadius:9, background:gBg, border:`1px solid ${gBdr}` }}>
                <div style={{ fontSize:'0.65rem', color:gold, fontWeight:700, marginBottom:4 }}>✅ Auto-formatted email includes:</div>
                <ul style={{ margin:0, paddingLeft:16, fontSize:'0.65rem', color:tx2, lineHeight:1.9 }}>
                  <li>ARVIKA Tech branded header</li>
                  <li>Your personalized message</li>
                  <li>CEO details footer</li>
                  <li>Professional layout</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* HISTORY */}
        {tab==='history' && (
          <div style={{ borderRadius:16, background:card, border:`1px solid ${bdr}`, overflow:'hidden' }}>
            <div style={{ padding:'14px 20px', borderBottom:`1px solid ${bdr}`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold }}>📋 Sent Emails ({history.length})</div>
            </div>
            {history.length===0&&<div style={{ padding:40, textAlign:'center', color:tx2, fontSize:'0.84rem' }}>No emails sent yet</div>}
            {history.map((e,i)=>(
              <div key={e.id||i} style={{ padding:'16px 20px', borderBottom:`1px solid ${bdr}`, display:'flex', gap:14, alignItems:'flex-start' }}>
                <div style={{ width:38,height:38,borderRadius:'50%',background:gBg,border:`1px solid ${gBdr}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1rem',flexShrink:0 }}>📧</div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:4 }}>
                    <div style={{ fontWeight:700, fontSize:'0.85rem', color:tx, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', flex:1, marginRight:10 }}>{e.subject}</div>
                    <div style={{ fontSize:'0.65rem', color:tx2, flexShrink:0 }}>{new Date(e.created_at).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</div>
                  </div>
                  <div style={{ fontSize:'0.74rem', color:tx2 }}>To: <strong style={{ color:gold }}>{e.to_name||''} {e.to_email}</strong></div>
                  <div style={{ fontSize:'0.72rem', color:tx2, marginTop:4, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {e.body?.slice(0,100)}{e.body?.length>100?'...':''}
                  </div>
                  {e.attachments?.length>0&&(
                    <div style={{ fontSize:'0.65rem', color:'#3b82f6', marginTop:4 }}>📎 {e.attachments.length} attachment(s)</div>
                  )}
                </div>
                <button onClick={()=>del(e.id)} style={{ padding:'5px 10px', borderRadius:7, background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.18)', color:'#ef4444', cursor:'pointer', fontSize:'0.7rem', flexShrink:0 }}>🗑</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
