import React, { useState, useEffect } from 'react'
import API from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'

export default function TeamAttendance() {
  const { user } = useAuth()
  const { dark } = useTheme()
  const [records, setRecords]         = useState([])
  const [loading, setLoading]         = useState(true)
  const [marking, setMarking]         = useState(false)
  const [checkingOut, setCheckingOut] = useState(false)
  const [todayRec, setTodayRec]       = useState(null)

  // ── Theme ──
  const bg    = dark ? '#080912' : '#f1f5f9'
  const card  = dark ? '#0f1018' : '#ffffff'
  const card2 = dark ? '#14151f' : '#f8fafc'
  const bdr   = dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'
  const tx    = dark ? '#f1f5f9' : '#0f172a'
  const tx2   = dark ? '#94a3b8' : '#64748b'
  const gold  = dark ? '#fbbf24' : '#b45309'

  // Status styles
  const SS = {
    PRESENT:  { bg:'rgba(34,197,94,0.12)',  color:'#22c55e', label:'✅ Present',  emoji:'✅' },
    LATE:     { bg:'rgba(249,115,22,0.12)', color:'#f97316', label:'⏰ Late',     emoji:'⏰' },
    HALF_DAY: { bg:'rgba(245,158,11,0.12)', color:'#f59e0b', label:'🌗 Half Day', emoji:'🌗' },
    ABSENT:   { bg:'rgba(239,68,68,0.12)',  color:'#ef4444', label:'❌ Absent',   emoji:'❌' },
    LEAVE:    { bg:'rgba(168,85,247,0.12)', color:'#a855f7', label:'🏖 Leave',   emoji:'🏖' },
  }

  // Get current IST time as HH:MM string
  const getISTTime = () => {
    const now = new Date()
    const utcMin = now.getUTCHours() * 60 + now.getUTCMinutes()
    const istMin = utcMin + 330  // IST = UTC + 5h30m
    const hh = String(Math.floor(istMin / 60) % 24).padStart(2, '0')
    const mm = String(istMin % 60).padStart(2, '0')
    return `${hh}:${mm}`
  }

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => { load() }, [])

  const load = async () => {
    setLoading(true)
    try {
      const r = await API.get('/attendance/my')
      const list = r.data || []
      setRecords(list)
      // Find today's record
      const rec = list.find(a => {
        if (!a.date) return false
        const d = typeof a.date === 'string' ? a.date.slice(0,10) : new Date(a.date).toISOString().slice(0,10)
        return d === today
      })
      setTodayRec(rec || null)
    } catch { toast.error('Failed to load attendance') }
    setLoading(false)
  }

  const mark = async (status) => {
    if (todayRec) return toast.error('Attendance already marked for today!')
    setMarking(true)
    try {
      const checkIn = (status === 'PRESENT' || status === 'LATE' || status === 'HALF_DAY')
        ? getISTTime()
        : null
      await API.post('/attendance', { status, date: today, checkIn })
      const msg = {
        PRESENT:  `✅ Marked Present! Check-in: ${checkIn}`,
        LATE:     `⏰ Marked Late! Check-in: ${checkIn}`,
        HALF_DAY: `🌗 Half Day marked! Check-in: ${checkIn}`,
        LEAVE:    '🏖 Leave marked for today',
      }[status] || 'Marked!'
      toast.success(msg)
      load()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to mark attendance')
    }
    setMarking(false)
  }

  const markCheckOut = async () => {
    if (!todayRec) return
    setCheckingOut(true)
    try {
      const checkOut = getISTTime()
      await API.patch(`/attendance/${todayRec.id}/checkout`, { checkOut })
      toast.success(`🕔 Check-out marked: ${checkOut}`)
      load()
    } catch {
      toast.error('Failed to mark check-out')
    }
    setCheckingOut(false)
  }

  // Stats
  const total   = records.length
  const present = records.filter(r => r.status === 'PRESENT').length
  const late    = records.filter(r => r.status === 'LATE').length
  const absent  = records.filter(r => r.status === 'ABSENT').length
  const half    = records.filter(r => r.status === 'HALF_DAY').length
  const leave   = records.filter(r => r.status === 'LEAVE').length
  const rate    = total > 0 ? Math.round(((present + late + half * 0.5) / total) * 100) : 0

  // Streak
  let streak = 0
  const sorted = [...records].sort((a, b) => new Date(b.date) - new Date(a.date))
  for (const r of sorted) {
    if (r.status === 'PRESENT' || r.status === 'LATE') streak++
    else break
  }

  if (loading) return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar />
      <div style={{ flex:1, marginLeft:220, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:14 }}>
        <div className="spinner" />
        <div style={{ color:tx2, fontSize:'0.8rem' }}>Loading attendance...</div>
      </div>
    </div>
  )

  const todaySS = todayRec ? (SS[todayRec.status] || SS.PRESENT) : null

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar />
      <div style={{ flex:1, marginLeft:220, padding:28, overflowY:'auto' }}>

        {/* Header */}
        <div style={{ marginBottom:24 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:gold }}>🕐 My Attendance</div>
          <div style={{ color:tx2, fontSize:'0.82rem', marginTop:4 }}>
            {new Date().toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}
            &nbsp;·&nbsp; IST: <strong style={{ color:gold }}>{getISTTime()}</strong>
          </div>
        </div>

        {/* TODAY CARD */}
        <div style={{ padding:24, borderRadius:18, background:card, border:`1px solid ${bdr}`, marginBottom:24 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.9rem', color:gold, marginBottom:16 }}>
            📅 Today's Attendance
          </div>

          {todayRec ? (
            /* Already marked */
            <div style={{ display:'flex', alignItems:'flex-start', gap:16, flexWrap:'wrap' }}>
              <div style={{ width:60, height:60, borderRadius:'50%', background:todaySS?.bg, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.7rem', flexShrink:0 }}>
                {todaySS?.emoji}
              </div>
              <div style={{ flex:1, minWidth:200 }}>
                <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.1rem', color:todaySS?.color, marginBottom:10 }}>
                  {todaySS?.label}
                </div>

                {/* Check-in / Check-out time boxes */}
                <div style={{ display:'flex', gap:12, marginBottom:14, flexWrap:'wrap' }}>

                  {/* Check-In box */}
                  <div style={{ padding:'10px 16px', borderRadius:10, background:card2, border:`1px solid ${bdr}`, display:'flex', alignItems:'center', gap:10, minWidth:130 }}>
                    <div style={{ width:32, height:32, borderRadius:'50%', background:'rgba(34,197,94,0.12)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1rem', flexShrink:0 }}>🕐</div>
                    <div>
                      <div style={{ fontSize:'0.58rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:2 }}>Check-In</div>
                      <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1rem', color:todayRec.check_in ? '#22c55e' : tx2 }}>
                        {todayRec.check_in || '—'}
                      </div>
                    </div>
                  </div>

                  {/* Check-Out box */}
                  <div style={{ padding:'10px 16px', borderRadius:10, background:card2, border:`1px solid ${todayRec.check_out ? 'rgba(59,130,246,0.3)' : bdr}`, display:'flex', alignItems:'center', gap:10, minWidth:130 }}>
                    <div style={{ width:32, height:32, borderRadius:'50%', background:'rgba(59,130,246,0.12)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1rem', flexShrink:0 }}>🕔</div>
                    <div>
                      <div style={{ fontSize:'0.58rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:2 }}>Check-Out</div>
                      <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1rem', color:todayRec.check_out ? '#3b82f6' : tx2 }}>
                        {todayRec.check_out || '—'}
                      </div>
                    </div>
                  </div>

                </div>

                {/* Mark Check-Out button */}
                {todayRec.check_in && !todayRec.check_out &&
                 ['PRESENT','LATE','HALF_DAY'].includes(todayRec.status) && (
                  <button
                    onClick={markCheckOut}
                    disabled={checkingOut}
                    style={{
                      padding:'10px 22px', borderRadius:10,
                      background:'linear-gradient(135deg,#1d4ed8,#3b82f6)',
                      color:'#fff', border:'none', cursor:'pointer',
                      fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.78rem',
                      letterSpacing:'0.05em', boxShadow:'0 4px 14px rgba(59,130,246,0.3)',
                      opacity:checkingOut ? 0.7 : 1
                    }}>
                    {checkingOut ? '⏳ Marking...' : `🕔 Mark Check-Out (${getISTTime()})`}
                  </button>
                )}

                {todayRec.check_out && (
                  <div style={{ fontSize:'0.76rem', color:'#3b82f6', fontWeight:600 }}>
                    ✅ Check-out recorded at {todayRec.check_out}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Not yet marked */
            <div>
              <div style={{ fontSize:'0.84rem', color:tx2, marginBottom:16 }}>
                Mark your attendance. Current IST time: <strong style={{ color:gold, fontFamily:"'Cinzel',serif" }}>{getISTTime()}</strong>
              </div>
              <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
                {[
                  { s:'PRESENT',  label:'✅ Present',   bg:'linear-gradient(135deg,#15803d,#22c55e)', shadow:'rgba(34,197,94,0.3)' },
                  { s:'LATE',     label:'⏰ Late',       bg:'linear-gradient(135deg,#c2410c,#f97316)', shadow:'rgba(249,115,22,0.28)' },
                  { s:'HALF_DAY', label:'🌗 Half Day',  bg:'linear-gradient(135deg,#b45309,#f59e0b)', shadow:'rgba(245,158,11,0.28)' },
                  { s:'LEAVE',    label:'🏖 Leave',     bg:'linear-gradient(135deg,#6d28d9,#a855f7)', shadow:'rgba(168,85,247,0.28)' },
                ].map(btn => (
                  <button
                    key={btn.s}
                    onClick={() => mark(btn.s)}
                    disabled={marking}
                    style={{
                      padding:'11px 22px', borderRadius:11,
                      background:btn.bg, color:'#fff', border:'none',
                      cursor:marking ? 'not-allowed' : 'pointer',
                      fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.8rem',
                      letterSpacing:'0.05em', boxShadow:`0 4px 14px ${btn.shadow}`,
                      opacity:marking ? 0.7 : 1, transition:'all 0.2s'
                    }}>
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(130px,1fr))', gap:12, marginBottom:24 }}>
          {[
            { l:'Rate',     v:`${rate}%`, c:rate>=80?'#22c55e':rate>=60?'#f59e0b':'#ef4444', i:'📊' },
            { l:'Present',  v:present,    c:'#22c55e', i:'✅' },
            { l:'Late',     v:late,       c:'#f97316', i:'⏰' },
            { l:'Half Day', v:half,       c:'#f59e0b', i:'🌗' },
            { l:'Absent',   v:absent,     c:'#ef4444', i:'❌' },
            { l:'Leave',    v:leave,      c:'#a855f7', i:'🏖' },
            { l:'Streak 🔥', v:`${streak}d`, c:'#3b82f6', i:'🔥' },
          ].map(s => (
            <div key={s.l} style={{ padding:'14px 12px', borderRadius:13, background:card, border:`1px solid ${bdr}`, borderTop:`3px solid ${s.c}` }}>
              <div style={{ fontSize:'1.1rem', marginBottom:4 }}>{s.i}</div>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.25rem', color:s.c }}>{s.v}</div>
              <div style={{ fontSize:'0.6rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', marginTop:2 }}>{s.l}</div>
            </div>
          ))}
        </div>

        {/* Rate Bar */}
        <div style={{ padding:'16px 20px', borderRadius:16, background:card, border:`1px solid ${bdr}`, marginBottom:22 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
            <div style={{ fontSize:'0.82rem', color:tx, fontWeight:700 }}>Overall Attendance Rate</div>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1rem', color:rate>=80?'#22c55e':rate>=60?'#f59e0b':'#ef4444' }}>{rate}%</div>
          </div>
          <div style={{ height:10, background:dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.07)', borderRadius:5, overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${rate}%`, background:rate>=80?'linear-gradient(90deg,#15803d,#22c55e)':rate>=60?'linear-gradient(90deg,#b45309,#f59e0b)':'linear-gradient(90deg,#b91c1c,#ef4444)', borderRadius:5, transition:'width 0.6s' }}/>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', marginTop:7, fontSize:'0.62rem' }}>
            <span style={{ color:'#ef4444' }}>0% — Poor</span>
            <span style={{ color:'#f59e0b' }}>60% — Minimum</span>
            <span style={{ color:'#22c55e' }}>80%+ — Good</span>
          </div>
        </div>

        {/* History Table */}
        <div style={{ borderRadius:16, background:card, border:`1px solid ${bdr}`, overflow:'hidden' }}>
          <div style={{ padding:'14px 20px', borderBottom:`1px solid ${bdr}`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold }}>📋 Attendance History</div>
            <div style={{ fontSize:'0.72rem', color:tx2 }}>{records.length} records</div>
          </div>

          {records.length === 0 ? (
            <div style={{ padding:40, textAlign:'center', color:tx2, fontSize:'0.84rem' }}>
              No records yet. Mark your attendance above!
            </div>
          ) : (
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ background:dark?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.02)' }}>
                    {['Date','Day','Status','Check-In','Check-Out','Note'].map(h => (
                      <th key={h} style={{ padding:'11px 16px', textAlign:'left', fontSize:'0.63rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', borderBottom:`1px solid ${bdr}`, whiteSpace:'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {records.map((r, i) => {
                    const dateStr = typeof r.date === 'string' ? r.date.slice(0,10) : new Date(r.date).toISOString().slice(0,10)
                    const d       = new Date(dateStr + 'T00:00:00')
                    const isToday = dateStr === today
                    const ss      = SS[r.status] || { bg:'rgba(100,116,139,0.1)', color:'#94a3b8', label:r.status, emoji:'—' }
                    return (
                      <tr key={r.id || i}
                        style={{
                          borderBottom:`1px solid ${bdr}`,
                          background:isToday ? (dark?'rgba(251,191,36,0.05)':'rgba(180,83,9,0.03)') : 'transparent'
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = dark?'rgba(255,255,255,0.02)':'rgba(0,0,0,0.02)'}
                        onMouseLeave={e => e.currentTarget.style.background = isToday?(dark?'rgba(251,191,36,0.05)':'rgba(180,83,9,0.03)'):'transparent'}>

                        <td style={{ padding:'11px 16px', fontSize:'0.82rem', color:tx, fontWeight:isToday?700:400, whiteSpace:'nowrap' }}>
                          {isToday && <span style={{ color:gold, fontWeight:800, marginRight:6, fontSize:'0.62rem', background:dark?'rgba(251,191,36,0.12)':'rgba(180,83,9,0.08)', padding:'1px 7px', borderRadius:999 }}>TODAY</span>}
                          {d.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'2-digit' })}
                        </td>

                        <td style={{ padding:'11px 16px', fontSize:'0.78rem', color:tx2 }}>
                          {d.toLocaleDateString('en-IN', { weekday:'short' })}
                        </td>

                        <td style={{ padding:'11px 16px' }}>
                          <span style={{ padding:'3px 10px', borderRadius:999, fontSize:'0.65rem', fontWeight:700, background:ss.bg, color:ss.color, border:`1px solid ${ss.color}25`, whiteSpace:'nowrap' }}>
                            {ss.label}
                          </span>
                        </td>

                        <td style={{ padding:'11px 16px' }}>
                          {r.check_in ? (
                            <span style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.85rem', color:'#22c55e' }}>
                              {r.check_in}
                            </span>
                          ) : (
                            <span style={{ color:tx2, fontSize:'0.8rem' }}>—</span>
                          )}
                        </td>

                        <td style={{ padding:'11px 16px' }}>
                          {r.check_out ? (
                            <span style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.85rem', color:'#3b82f6' }}>
                              {r.check_out}
                            </span>
                          ) : (
                            <span style={{ color:tx2, fontSize:'0.8rem' }}>—</span>
                          )}
                        </td>

                        <td style={{ padding:'11px 16px', fontSize:'0.76rem', color:tx2, maxWidth:150, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                          {r.note || '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
