import React, { useState, useEffect, useRef } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import API from '../../utils/api'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'

export default function Chat() {
  const { dark } = useTheme()
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [convos, setConvos] = useState([])
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('direct') // direct | project
  const [projects, setProjects] = useState([])
  const [activeProject, setActiveProject] = useState(null)
  const [projectMsgs, setProjectMsgs] = useState([])
  const [projectText, setProjectText] = useState('')
  const bottomRef = useRef()
  const projBottomRef = useRef()
  const pollRef = useRef()

  const T = {
    bg: dark ? '#080912' : '#f1f5f9',
    card: dark ? '#0f1018' : '#ffffff',
    card2: dark ? '#14151f' : '#f8fafc',
    border: dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)',
    text: dark ? '#f1f5f9' : '#0f172a',
    text2: dark ? '#94a3b8' : '#64748b',
    text3: dark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.25)',
    gold: dark ? '#fbbf24' : '#b45309',
    sentBg: 'linear-gradient(135deg,#b45309,#ea580c)',
    recvBg: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
  }

  const roleColor = r => ({ CEO:'#f59e0b', CLIENT:'#10b981', TEAM:'#3b82f6', HR:'#a855f7' }[r]||'#94a3b8')
  const roleLabel = r => ({ CEO:'👑 CEO', CLIENT:'🤝 Client', TEAM:'👨‍💻 Team', HR:'👥 HR' }[r]||r)

  useEffect(() => { init() }, [])
  useEffect(() => {
    if (!active) return
    fetchMsgs()
    pollRef.current = setInterval(fetchMsgs, 3000)
    return () => clearInterval(pollRef.current)
  }, [active])
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])
  useEffect(() => { projBottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [projectMsgs])

  const init = async () => {
    try {
      const [ul, cl, pl] = await Promise.all([
        API.get('/chat/users/list'),
        API.get('/chat/conversations'),
        API.get('/projects'),
      ])
      setUsers(ul.data)
      setConvos(cl.data)
      setProjects(pl.data)
    } catch {}
  }

  const fetchMsgs = async () => {
    if (!active) return
    try {
      const r = await API.get(`/chat/${active.id}`)
      setMessages(r.data)
      const c = await API.get('/chat/conversations')
      setConvos(c.data)
    } catch {}
  }

  const fetchProjectMsgs = async (proj) => {
    try {
      const r = await API.get(`/chat/project/${proj.id}`)
      setProjectMsgs(r.data)
    } catch {}
  }

  const send = async (e) => {
    e.preventDefault()
    if (!text.trim() || !active) return
    setLoading(true)
    try {
      await API.post('/chat', { receiverId: active.id, text: text.trim() })
      setText('')
      fetchMsgs()
    } catch {}
    setLoading(false)
  }

  const sendProjectMsg = async (e) => {
    e.preventDefault()
    if (!projectText.trim() || !activeProject) return
    setLoading(true)
    try {
      await API.post('/chat/project', { projectId: activeProject.id, text: projectText.trim() })
      setProjectText('')
      fetchProjectMsgs(activeProject)
    } catch {}
    setLoading(false)
  }

  const allUsers = [
    ...convos.map(c => ({ id:c.other_id||c.userId, name:c.name, role:c.role, avatar:c.avatar, unread:Number(c.unread||0), lastMsg:c.last_text||'' })),
    ...users.filter(u => !convos.find(c => (c.other_id||c.userId) === u.id)).map(u => ({ ...u, unread:0, lastMsg:'' }))
  ]
  const filteredUsers = allUsers.filter(u => u.name?.toLowerCase().includes(search.toLowerCase()))

  // Projects current user can access
  const myProjects = user?.role === 'CEO'
    ? projects
    : projects.filter(p => p.assigned_to?.includes(user?.id) || p.client_id === user?.id)

  return (
    <div style={{ display:'flex', height:'100vh', background:T.bg, overflow:'hidden' }}>
      <Sidebar />
      <div style={{ flex:1, display:'flex', marginLeft:220, height:'100vh', overflow:'hidden' }}>

        {/* LEFT PANEL */}
        <div style={{ width:280, borderRight:`1px solid ${T.border}`, display:'flex', flexDirection:'column', background:T.card, flexShrink:0, height:'100vh', overflow:'hidden' }}>

          {/* Tab switcher */}
          <div style={{ padding:'14px 14px 10px', borderBottom:`1px solid ${T.border}`, flexShrink:0 }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'0.9rem', color:T.gold, marginBottom:10 }}>💬 Messages</div>
            <div style={{ display:'flex', background:T.card2, borderRadius:9, padding:3, gap:2, marginBottom:10 }}>
              {[['direct','Direct'], ['project','By Project']].map(([v,l])=>(
                <button key={v} onClick={()=>setTab(v)} style={{ flex:1, padding:'6px 4px', borderRadius:7, border:'none', background:tab===v?'linear-gradient(135deg,#b45309,#ea580c)':'transparent', color:tab===v?'#fff':T.text2, cursor:'pointer', fontSize:'0.72rem', fontWeight:700, transition:'all 0.18s' }}>
                  {l}
                </button>
              ))}
            </div>
            {tab==='direct' && (
              <input placeholder="Search contacts..." value={search} onChange={e=>setSearch(e.target.value)}
                style={{ width:'100%', padding:'7px 11px', borderRadius:8, border:`1px solid ${T.border}`, background:T.card2, color:T.text, fontSize:'0.78rem', outline:'none', boxSizing:'border-box' }}/>
            )}
          </div>

          {/* DIRECT MESSAGES LIST */}
          {tab==='direct' && (
            <div style={{ flex:1, overflowY:'auto' }}>
              {filteredUsers.length===0 && <div style={{ padding:20, textAlign:'center', color:T.text2, fontSize:'0.78rem' }}>No contacts</div>}
              {filteredUsers.map(u=>(
                <div key={u.id} onClick={()=>{setActive(u);setActiveProject(null)}}
                  style={{ display:'flex', gap:10, padding:'12px 14px', cursor:'pointer', borderBottom:`1px solid ${T.border}`, background:active?.id===u.id?(dark?'rgba(245,158,11,0.08)':'rgba(180,83,9,0.05)'):'transparent', borderLeft:active?.id===u.id?`3px solid ${T.gold}`:'3px solid transparent', transition:'all 0.15s' }}
                  onMouseEnter={e=>{if(active?.id!==u.id)e.currentTarget.style.background=dark?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.025)'}}
                  onMouseLeave={e=>{if(active?.id!==u.id)e.currentTarget.style.background='transparent'}}>
                  <div style={{ position:'relative', flexShrink:0 }}>
                    <div style={{ width:38,height:38,borderRadius:'50%',background:`${roleColor(u.role)}18`,border:`2px solid ${roleColor(u.role)}35`,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,color:roleColor(u.role),fontSize:'0.9rem' }}>
                      {u.avatar?<img src={u.avatar} alt="" style={{width:'100%',height:'100%',borderRadius:'50%',objectFit:'cover'}} onError={e=>e.target.style.display='none'}/>:u.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <div style={{ position:'absolute',bottom:0,right:0,width:9,height:9,borderRadius:'50%',background:'#22c55e',border:`2px solid ${T.card}` }}/>
                  </div>
                  <div style={{ flex:1,minWidth:0 }}>
                    <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:2 }}>
                      <div style={{ fontWeight:700,fontSize:'0.82rem',color:T.text,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{u.name}</div>
                      {u.unread>0 && <div style={{ background:'#ef4444',color:'#fff',borderRadius:'50%',width:18,height:18,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'0.58rem',fontWeight:700,flexShrink:0 }}>{u.unread}</div>}
                    </div>
                    <div style={{ fontSize:'0.62rem',color:roleColor(u.role),fontWeight:700,marginBottom:2 }}>{roleLabel(u.role)}</div>
                    {u.lastMsg && <div style={{ fontSize:'0.68rem',color:T.text2,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{u.lastMsg}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* PROJECT CHAT LIST */}
          {tab==='project' && (
            <div style={{ flex:1, overflowY:'auto' }}>
              {myProjects.length===0 && <div style={{ padding:20,textAlign:'center',color:T.text2,fontSize:'0.78rem' }}>No projects found</div>}
              {myProjects.map(p=>{
                const statusColor = {PENDING:'#f59e0b',IN_PROGRESS:'#3b82f6',DONE:'#22c55e',CANCELLED:'#ef4444'}
                return (
                  <div key={p.id} onClick={()=>{setActiveProject(p);setActive(null);fetchProjectMsgs(p)}}
                    style={{ padding:'12px 14px',cursor:'pointer',borderBottom:`1px solid ${T.border}`,background:activeProject?.id===p.id?(dark?'rgba(245,158,11,0.08)':'rgba(180,83,9,0.05)'):'transparent',borderLeft:activeProject?.id===p.id?`3px solid ${T.gold}`:'3px solid transparent',transition:'all 0.15s' }}>
                    <div style={{ fontWeight:700,fontSize:'0.82rem',color:T.text,marginBottom:4,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{p.title||p.name}</div>
                    <div style={{ display:'flex',gap:8,alignItems:'center' }}>
                      <span style={{ padding:'1px 7px',borderRadius:999,fontSize:'0.58rem',fontWeight:700,background:`${statusColor[p.status]||'#94a3b8'}18`,color:statusColor[p.status]||'#94a3b8' }}>{p.status}</span>
                      <span style={{ fontSize:'0.62rem',color:T.text2 }}>Team Chat</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* RIGHT — CHAT AREA */}
        <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', height:'100vh' }}>

          {/* DIRECT CHAT */}
          {tab==='direct' && (
            <>
              {!active ? (
                <div style={{ flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',color:T.text2 }}>
                  <div style={{ fontSize:'3.5rem',marginBottom:14 }}>💬</div>
                  <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'1rem',color:T.text,marginBottom:8 }}>Select a contact</div>
                  <div style={{ fontSize:'0.8rem' }}>Choose from the left to start chatting</div>
                </div>
              ) : (
                <>
                  {/* Chat Header */}
                  <div style={{ padding:'13px 20px',borderBottom:`1px solid ${T.border}`,background:T.card,display:'flex',alignItems:'center',gap:12,flexShrink:0 }}>
                    <div style={{ width:38,height:38,borderRadius:'50%',background:`${roleColor(active.role)}18`,border:`2px solid ${roleColor(active.role)}35`,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,color:roleColor(active.role),fontSize:'0.9rem',flexShrink:0 }}>
                      {active.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700,fontSize:'0.92rem',color:T.text }}>{active.name}</div>
                      <div style={{ fontSize:'0.66rem',color:roleColor(active.role),fontWeight:700 }}>{roleLabel(active.role)}</div>
                    </div>
                    <div style={{ fontSize:'0.66rem',color:'#22c55e',fontWeight:700,display:'flex',alignItems:'center',gap:5 }}>
                      <div style={{ width:7,height:7,borderRadius:'50%',background:'#22c55e',boxShadow:'0 0 5px #22c55e' }}/> Online
                    </div>
                  </div>

                  {/* Messages */}
                  <div style={{ flex:1,overflowY:'auto',padding:'16px 20px',display:'flex',flexDirection:'column',gap:10 }}>
                    {messages.length===0 && <div style={{ textAlign:'center',color:T.text2,fontSize:'0.8rem',marginTop:40 }}>No messages yet. Say hello! 👋</div>}
                    {messages.map((m,i)=>{
                      const mine = m.sender_id===user?.id || m.senderId===user?.id
                      return (
                        <div key={m.id||i} style={{ display:'flex',justifyContent:mine?'flex-end':'flex-start' }}>
                          {!mine && <div style={{ width:28,height:28,borderRadius:'50%',background:`${roleColor(m.sender_role||m.senderRole)}18`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'0.75rem',fontWeight:700,color:roleColor(m.sender_role||m.senderRole),flexShrink:0,marginRight:8,marginTop:2 }}>{(m.sender_name||m.senderName)?.charAt(0)}</div>}
                          <div style={{ maxWidth:'68%' }}>
                            {!mine && <div style={{ fontSize:'0.6rem',color:T.text2,marginBottom:3,marginLeft:2 }}>{m.sender_name||m.senderName}</div>}
                            <div style={{ padding:'10px 13px',borderRadius:mine?'16px 16px 4px 16px':'16px 16px 16px 4px',background:mine?T.sentBg:T.recvBg,color:mine?'#fff':T.text,fontSize:'0.84rem',lineHeight:1.6,boxShadow:mine?'0 4px 12px rgba(180,83,9,0.22)':'none' }}>
                              {m.file_url&&<a href={m.file_url} target="_blank" rel="noreferrer" style={{ display:'block',color:mine?'rgba(255,255,255,0.85)':T.gold,fontSize:'0.76rem',marginBottom:m.text?5:0,textDecoration:'underline' }}>📎 {m.file_type==='pdf'?'PDF':m.file_type==='video'?'Video':'Image'}: {m.file_name||'File'}</a>}
                              {(m.text||m.message)&&<span>{m.text||m.message}</span>}
                            </div>
                            <div style={{ fontSize:'0.58rem',color:T.text3,marginTop:3,textAlign:mine?'right':'left' }}>
                              {new Date(m.created_at||m.createdAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}
                              {mine&&<span style={{ marginLeft:6 }}>{m.read?'✓✓':'✓'}</span>}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                    <div ref={bottomRef}/>
                  </div>

                  {/* Input */}
                  <form onSubmit={send} style={{ padding:'12px 16px',borderTop:`1px solid ${T.border}`,background:T.card,display:'flex',gap:8,alignItems:'center',flexShrink:0 }}>
                    <label style={{ width:36,height:36,borderRadius:'50%',background:T.card2,border:`1px solid ${T.border}`,display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',fontSize:'0.9rem',flexShrink:0,transition:'all 0.18s' }} title="Attach file">
                      📎
                      <input type="file" accept="image/*,.pdf,video/*" style={{ display:'none' }} onChange={async e=>{
                        const file=e.target.files[0]; if(!file||!active) return
                        setLoading(true)
                        try {
                          const fd=new FormData(); fd.append('file',file); fd.append('receiverId',active.id)
                          const token=localStorage.getItem('arvika_token')
                          const base=import.meta.env.VITE_API_URL||'https://arvika-tech-4ttr.onrender.com/api'
                          await fetch(base+'/chat/file',{method:'POST',headers:{Authorization:'Bearer '+token},body:fd})
                          fetchMsgs()
                        } catch {}
                        setLoading(false)
                        e.target.value=''
                      }}/>
                    </label>
                    <input value={text} onChange={e=>setText(e.target.value)} placeholder={`Message ${active.name}...`}
                      style={{ flex:1,padding:'10px 14px',borderRadius:22,border:`1.5px solid ${T.border}`,background:T.card2,color:T.text,fontSize:'0.84rem',outline:'none',transition:'border 0.18s' }}
                      onFocus={e=>e.target.style.borderColor='#f59e0b'}
                      onBlur={e=>e.target.style.borderColor=T.border}/>
                    <button type="submit" disabled={loading||!text.trim()} style={{ width:40,height:40,borderRadius:'50%',background:text.trim()?'linear-gradient(135deg,#b45309,#ea580c)':T.card2,border:'none',cursor:text.trim()?'pointer':'not-allowed',color:'#fff',fontSize:'1rem',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,transition:'all 0.18s',boxShadow:text.trim()?'0 4px 12px rgba(180,83,9,0.3)':'none' }}>
                      {loading?'⌛':'➤'}
                    </button>
                  </form>
                </>
              )}
            </>
          )}

          {/* PROJECT CHAT */}
          {tab==='project' && (
            <>
              {!activeProject ? (
                <div style={{ flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',color:T.text2 }}>
                  <div style={{ fontSize:'3.5rem',marginBottom:14 }}>📋</div>
                  <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'1rem',color:T.text,marginBottom:8 }}>Select a Project</div>
                  <div style={{ fontSize:'0.8rem' }}>Project-wise team chat</div>
                </div>
              ) : (
                <>
                  {/* Project Chat Header */}
                  <div style={{ padding:'13px 20px',borderBottom:`1px solid ${T.border}`,background:T.card,flexShrink:0 }}>
                    <div style={{ fontWeight:900,fontSize:'0.95rem',color:T.text,marginBottom:3 }}>📋 {activeProject.title||activeProject.name}</div>
                    <div style={{ fontSize:'0.72rem',color:T.text2 }}>
                      Project chat · All team members, CEO
                      {user?.role==='CLIENT'?' · You can see messages sent to you':''}
                    </div>
                  </div>

                  {/* Project Messages */}
                  <div style={{ flex:1,overflowY:'auto',padding:'16px 20px',display:'flex',flexDirection:'column',gap:10 }}>
                    {projectMsgs.length===0 && <div style={{ textAlign:'center',color:T.text2,fontSize:'0.8rem',marginTop:40 }}>No messages in this project yet</div>}
                    {projectMsgs.map((m,i)=>{
                      const mine=m.sender_id===user?.id
                      const roleC=roleColor(m.sender_role)
                      return (
                        <div key={m.id||i} style={{ display:'flex',justifyContent:mine?'flex-end':'flex-start' }}>
                          {!mine && <div style={{ width:30,height:30,borderRadius:'50%',background:`${roleC}18`,border:`2px solid ${roleC}30`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'0.75rem',fontWeight:700,color:roleC,flexShrink:0,marginRight:8,marginTop:2 }}>{m.sender_name?.charAt(0)}</div>}
                          <div style={{ maxWidth:'72%' }}>
                            {!mine && (
                              <div style={{ fontSize:'0.6rem',marginBottom:3,marginLeft:2,display:'flex',gap:6,alignItems:'center' }}>
                                <span style={{ color:T.text,fontWeight:700 }}>{m.sender_name}</span>
                                <span style={{ color:roleC,fontWeight:700,fontSize:'0.55rem' }}>{m.sender_role}</span>
                              </div>
                            )}
                            <div style={{ padding:'10px 13px',borderRadius:mine?'16px 16px 4px 16px':'16px 16px 16px 4px',background:mine?T.sentBg:T.recvBg,color:mine?'#fff':T.text,fontSize:'0.84rem',lineHeight:1.6 }}>
                              {m.text}
                            </div>
                            <div style={{ fontSize:'0.58rem',color:T.text3,marginTop:3,textAlign:mine?'right':'left' }}>
                              {new Date(m.created_at).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                    <div ref={projBottomRef}/>
                  </div>

                  {/* Project chat input */}
                  <form onSubmit={sendProjectMsg} style={{ padding:'12px 16px',borderTop:`1px solid ${T.border}`,background:T.card,display:'flex',gap:8,alignItems:'center',flexShrink:0 }}>
                    <input value={projectText} onChange={e=>setProjectText(e.target.value)} placeholder="Message project team..."
                      style={{ flex:1,padding:'10px 14px',borderRadius:22,border:`1.5px solid ${T.border}`,background:T.card2,color:T.text,fontSize:'0.84rem',outline:'none',transition:'border 0.18s' }}
                      onFocus={e=>e.target.style.borderColor='#f59e0b'}
                      onBlur={e=>e.target.style.borderColor=T.border}/>
                    <button type="submit" disabled={loading||!projectText.trim()} style={{ width:40,height:40,borderRadius:'50%',background:projectText.trim()?'linear-gradient(135deg,#b45309,#ea580c)':T.card2,border:'none',cursor:projectText.trim()?'pointer':'not-allowed',color:'#fff',fontSize:'1rem',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,transition:'all 0.18s' }}>
                      ➤
                    </button>
                  </form>
                </>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  )
}
