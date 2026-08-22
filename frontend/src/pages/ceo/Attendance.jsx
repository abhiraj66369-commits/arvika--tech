import React, { useState, useEffect } from 'react'
import API from '../../utils/api'
import { useTheme } from '../../context/ThemeContext'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'

const SS = {
  PRESENT:    { c:'#22c55e', label:'✅ Present' },
  ABSENT:     { c:'#ef4444', label:'❌ Absent' },
  HALF_DAY:   { c:'#f59e0b', label:'🌗 Half Day' },
  LEAVE:      { c:'#a855f7', label:'🏖 Leave' },
  LATE:       { c:'#f97316', label:'⏰ Late' },
  NOT_MARKED: { c:'#94a3b8', label:'— Not Marked' },
}

export default function CEOAttendance() {
  const { dark } = useTheme()
  const [summary, setSummary]   = useState([])
  const [report, setReport]     = useState([])
  const [filter, setFilter]     = useState('today')
  const [search, setSearch]     = useState('')
  const [tab, setTab]           = useState('overview') // overview | report | mark
  const [loading, setLoading]   = useState(false)
  const [markForm, setMarkForm] = useState({ userId:'', status:'PRESENT', date: new Date().toISOString().split('T')[0], checkIn:'', checkOut:'', note:'' })
  const [marking, setMarking]   = useState(false)
  const [employees, setEmployees] = useState([])

  const bg   = dark?'#080912':'#f1f5f9'
  const card = dark?'#0f1018':'#ffffff'
  const card2= dark?'#14151f':'#f8fafc'
  const bdr  = dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.08)'
  const tx   = dark?'#f1f5f9':'#0f172a'
  const tx2  = dark?'#94a3b8':'#64748b'
  const gold = dark?'#fbbf24':'#b45309'
  const gBg  = dark?'rgba(251,191,36,0.08)':'rgba(180,83,9,0.05)'
  const inp  = { width:'100%', padding:'9px 13px', background:card2, border:`1.5px solid ${bdr}`, borderRadius:9, color:tx, fontSize:'0.83rem', outline:'none', fontFamily:"'Raleway',sans-serif", boxSizing:'border-box' }

  useEffect(()=>{ loadSummary(); loadReport() },[filter])
  useEffect(()=>{ 
    loadEmployees()
    // Auto-mark absent after 11 AM IST
    API.get('/attendance/check-auto-absent').then(r=>{
      if(r.data.applied && r.data.markedAbsent > 0) {
        toast(`🔴 Auto-absent marked for ${r.data.markedAbsent} employee(s) who didn't mark by 11 AM`, { icon:'⏰', duration:4000 })
        loadSummary()
      }
    }).catch(()=>{})
  },[])

  const loadSummary = async()=>{
    setLoading(true)
    try { const r = await API.get('/attendance/summary'); setSummary(r.data||[]) }
    catch { toast.error('Failed to load') }
    setLoading(false)
  }

  const loadReport = async()=>{
    try { const r = await API.get(`/attendance/report?filter=${filter}`); setReport(r.data||[]) } catch {}
  }

  const loadEmployees = async()=>{
    try { const r = await API.get('/users/team'); setEmployees(r.data||[]) } catch {}
  }

  const markAttendance = async()=>{
    if (!markForm.userId||!markForm.date) return toast.error('Select employee and date')
    setMarking(true)
    try {
      await API.post('/attendance/mark', markForm)
      toast.success('Attendance marked!')
      loadSummary(); loadReport()
    } catch(e){ toast.error(e.response?.data?.error||'Failed') }
    setMarking(false)
  }

  const filteredSummary = summary.filter(m=>!search||m.name?.toLowerCase().includes(search.toLowerCase()))
  const today = new Date().toISOString().split('T')[0]

  const totalPresent = summary.filter(m=>m.today_status==='PRESENT').length
  const totalAbsent  = summary.filter(m=>m.today_status==='ABSENT').length
  const notMarked    = summary.filter(m=>m.today_status==='NOT_MARKED').length

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, padding:28, overflowY:'auto' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24, flexWrap:'wrap', gap:14 }}>
          <div>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:gold }}>🕐 Attendance Management</div>
            <div style={{ color:tx2, fontSize:'0.82rem', marginTop:4 }}>Track and manage employee attendance</div>
          </div>
        </div>

        {/* Today Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:14, marginBottom:24 }}>
          {[
            { l:"Today's Present", v:totalPresent, c:'#22c55e', i:'✅' },
            { l:"Today's Absent",  v:totalAbsent,  c:'#ef4444', i:'❌' },
            { l:'Not Marked',      v:notMarked,    c:'#94a3b8', i:'—' },
            { l:'Total Employees', v:summary.length, c:'#3b82f6', i:'👥' },
          ].map(s=>(
            <div key={s.l} style={{ padding:'16px 14px', borderRadius:14, background:card, border:`1px solid ${bdr}`, borderTop:`3px solid ${s.c}` }}>
              <div style={{ fontSize:'1.3rem', marginBottom:5 }}>{s.i}</div>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:s.c }}>{s.v}</div>
              <div style={{ fontSize:'0.63rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', marginTop:3 }}>{s.l}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', gap:6, marginBottom:22, background:card2, borderRadius:12, padding:5, width:'fit-content', border:`1px solid ${bdr}`, flexWrap:'wrap' }}>
          {[['overview','📊 Overview'],['report','📋 Full Report'],['mark','✏️ Mark Attendance']].map(([k,l])=>(
            <button key={k} onClick={()=>setTab(k)} style={{ padding:'8px 16px', borderRadius:9, border:'none', background:tab===k?'linear-gradient(135deg,#b45309,#ea580c)':'transparent', color:tab===k?'#fff':tx2, cursor:'pointer', fontWeight:700, fontSize:'0.76rem', transition:'all 0.18s', whiteSpace:'nowrap' }}>{l}</button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {tab==='overview' && (
          <div>
            <div style={{ marginBottom:16 }}>
              <input placeholder="Search employee..." value={search} onChange={e=>setSearch(e.target.value)} style={{ ...inp, width:240 }}/>
            </div>
            <div style={{ borderRadius:16, background:card, border:`1px solid ${bdr}`, overflow:'hidden' }}>
              <div style={{ overflowX:'auto' }}>
                <table style={{ width:'100%', borderCollapse:'collapse' }}>
                  <thead>
                    <tr style={{ background:dark?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.02)' }}>
                      {['Employee','Today','Present','Absent','Half Day','Leave','Rate'].map(h=>(
                        <th key={h} style={{ padding:'11px 16px', textAlign:'left', fontSize:'0.63rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', borderBottom:`1px solid ${bdr}`, whiteSpace:'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSummary.map(m=>{
                      const ts = SS[m.today_status]||SS.NOT_MARKED
                      const rate = Number(m.attendance_rate||0)
                      return (
                        <tr key={m.id} style={{ borderBottom:`1px solid ${bdr}` }}
                          onMouseEnter={e=>e.currentTarget.style.background=dark?'rgba(255,255,255,0.02)':'rgba(0,0,0,0.02)'}
                          onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                          <td style={{ padding:'12px 16px' }}>
                            <div style={{ fontWeight:700, fontSize:'0.84rem', color:tx }}>{m.name}</div>
                            <div style={{ fontSize:'0.65rem', color:tx2 }}>{m.designation||m.role}</div>
                          </td>
                          <td style={{ padding:'12px 16px' }}>
                            <span style={{ padding:'3px 9px', borderRadius:999, fontSize:'0.62rem', fontWeight:700, background:`${ts.c}18`, color:ts.c, border:`1px solid ${ts.c}25` }}>{ts.label}</span>
                          </td>
                          {[m.present,m.absent,m.half_day,m.leave].map((v,i)=>(
                            <td key={i} style={{ padding:'12px 16px', fontSize:'0.82rem', color:tx, fontWeight:600 }}>{Number(v||0)}</td>
                          ))}
                          <td style={{ padding:'12px 16px' }}>
                            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                              <div style={{ flex:1, height:6, background:dark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)', borderRadius:3, overflow:'hidden', minWidth:60 }}>
                                <div style={{ height:'100%', width:`${rate}%`, background:rate>=80?'#22c55e':rate>=60?'#f59e0b':'#ef4444', borderRadius:3 }}/>
                              </div>
                              <span style={{ fontSize:'0.72rem', fontWeight:700, color:rate>=80?'#22c55e':rate>=60?'#f59e0b':'#ef4444', minWidth:36 }}>{rate}%</span>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                    {filteredSummary.length===0&&<tr><td colSpan={7} style={{ padding:36, textAlign:'center', color:tx2, fontSize:'0.84rem' }}>No employees found</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* REPORT TAB */}
        {tab==='report' && (
          <div>
            <div style={{ display:'flex', gap:8, marginBottom:18, flexWrap:'wrap', alignItems:'center' }}>
              <span style={{ fontSize:'0.76rem', color:tx2, fontWeight:600 }}>Filter:</span>
              {[['today','Today'],['week','This Week'],['month','This Month']].map(([k,l])=>(
                <button key={k} onClick={()=>setFilter(k)} style={{ padding:'6px 16px', borderRadius:999, border:`1.5px solid ${filter===k?gold:bdr}`, background:filter===k?gBg:'transparent', color:filter===k?gold:tx2, cursor:'pointer', fontWeight:700, fontSize:'0.72rem', transition:'all 0.18s' }}>{l}</button>
              ))}
            </div>
            <div style={{ borderRadius:16, background:card, border:`1px solid ${bdr}`, overflow:'hidden' }}>
              <div style={{ overflowX:'auto' }}>
                <table style={{ width:'100%', borderCollapse:'collapse' }}>
                  <thead>
                    <tr style={{ background:dark?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.02)' }}>
                      {['Date','Employee','Status','Check In','Check Out','Note'].map(h=>(
                        <th key={h} style={{ padding:'11px 16px', textAlign:'left', fontSize:'0.63rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', borderBottom:`1px solid ${bdr}`, whiteSpace:'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.map((r,i)=>{
                      const ss = SS[r.status]||SS.NOT_MARKED
                      return (
                        <tr key={r.id||i} style={{ borderBottom:`1px solid ${bdr}` }}>
                          <td style={{ padding:'11px 16px', fontSize:'0.8rem', color:tx, whiteSpace:'nowrap' }}>
                            {r.date?new Date(r.date).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'}):'—'}
                          </td>
                          <td style={{ padding:'11px 16px' }}>
                            <div style={{ fontSize:'0.82rem', fontWeight:700, color:tx }}>{r.name}</div>
                            <div style={{ fontSize:'0.62rem', color:tx2 }}>{r.designation}</div>
                          </td>
                          <td style={{ padding:'11px 16px' }}>
                            <span style={{ padding:'2px 9px', borderRadius:999, fontSize:'0.62rem', fontWeight:700, background:`${ss.c}18`, color:ss.c }}>{ss.label}</span>
                          </td>
                          <td style={{ padding:'11px 16px', fontSize:'0.78rem', color:tx2 }}>{r.check_in||'—'}</td>
                          <td style={{ padding:'11px 16px', fontSize:'0.78rem', color:tx2 }}>{r.check_out||'—'}</td>
                          <td style={{ padding:'11px 16px', fontSize:'0.76rem', color:tx2 }}>{r.note||'—'}</td>
                        </tr>
                      )
                    })}
                    {report.length===0&&<tr><td colSpan={6} style={{ padding:36, textAlign:'center', color:tx2, fontSize:'0.84rem' }}>No records for selected period</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* MARK ATTENDANCE TAB */}
        {tab==='mark' && (
          <div style={{ padding:24, borderRadius:18, background:card, border:`1px solid ${bdr}`, maxWidth:500 }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.9rem', color:gold, marginBottom:20 }}>✏️ Mark Attendance for Employee</div>
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <div>
                <div style={{ fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:5 }}>Employee *</div>
                <select style={inp} value={markForm.userId} onChange={e=>setMarkForm(f=>({...f,userId:e.target.value}))}>
                  <option value="">-- Select employee --</option>
                  {employees.map(m=><option key={m.id} value={m.id}>{m.name} — {m.designation||m.role}</option>)}
                </select>
              </div>
              <div>
                <div style={{ fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:5 }}>Date *</div>
                <input type="date" style={inp} value={markForm.date} onChange={e=>setMarkForm(f=>({...f,date:e.target.value}))}/>
              </div>
              <div>
                <div style={{ fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:5 }}>Status *</div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                  {['PRESENT','ABSENT','HALF_DAY','LEAVE','LATE'].map(s=>{
                    const ss = SS[s]
                    return (
                      <button key={s} onClick={()=>setMarkForm(f=>({...f,status:s}))} style={{ padding:'9px', borderRadius:9, border:`1.5px solid ${markForm.status===s?ss.c:bdr}`, background:markForm.status===s?`${ss.c}15`:'transparent', color:markForm.status===s?ss.c:tx2, cursor:'pointer', fontSize:'0.75rem', fontWeight:700, transition:'all 0.15s' }}>
                        {ss.label}
                      </button>
                    )
                  })}
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div>
                  <div style={{ fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:5 }}>Check-In Time</div>
                  <input type="time" style={inp} value={markForm.checkIn} onChange={e=>setMarkForm(f=>({...f,checkIn:e.target.value}))}/>
                </div>
                <div>
                  <div style={{ fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:5 }}>Check-Out Time</div>
                  <input type="time" style={inp} value={markForm.checkOut} onChange={e=>setMarkForm(f=>({...f,checkOut:e.target.value}))}/>
                </div>
              </div>
              <div>
                <div style={{ fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:5 }}>Note (optional)</div>
                <input style={inp} placeholder="Reason, remark..." value={markForm.note} onChange={e=>setMarkForm(f=>({...f,note:e.target.value}))}/>
              </div>
              <button onClick={markAttendance} disabled={marking||!markForm.userId} style={{ padding:'12px', borderRadius:10, background:markForm.userId?'linear-gradient(135deg,#b45309,#ea580c)':card2, color:markForm.userId?'#fff':tx2, border:'none', cursor:markForm.userId?'pointer':'not-allowed', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.82rem', letterSpacing:'0.05em', opacity:marking?0.7:1 }}>
                {marking?'⏳ Marking...':'✓ Mark Attendance'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
