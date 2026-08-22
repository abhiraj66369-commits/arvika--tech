import React, { useState, useEffect } from 'react'
import API from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'

export default function TeamSalary() {
  const { user } = useAuth()
  const { dark } = useTheme()
  const [summary, setSummary] = useState(null)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)

  const bg     = dark ? '#080912' : '#f1f5f9'
  const card   = dark ? '#0f1018' : '#ffffff'
  const card2  = dark ? '#14151f' : '#f8fafc'
  const border = dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'
  const text   = dark ? '#f1f5f9' : '#0f172a'
  const text2  = dark ? '#94a3b8' : '#64748b'
  const gold   = dark ? '#fbbf24' : '#b45309'

  useEffect(() => { load() }, [])

  const load = async () => {
    setLoading(true)
    try {
      const [sumRes, recRes] = await Promise.all([
        API.get('/salary/my/summary'),
        API.get('/salary/my'),
      ])
      setSummary(sumRes.data)
      setRecords(recRes.data || [])
    } catch (err) {
      // fallback — try just records
      try {
        const r = await API.get('/salary/my')
        setRecords(r.data || [])
        const totalPaid = (r.data||[]).reduce((s,rec) => s+Number(rec.amount||0), 0)
        setSummary({ salary: user?.salary || 0, totalPaid, records: r.data, nextDate: '1st of next month' })
      } catch { toast.error('Failed to load salary') }
    }
    setLoading(false)
  }

  const monthlySalary = summary?.salary || user?.salary || 0
  const totalPaid     = summary?.totalPaid || records.reduce((s,r) => s+Number(r.amount||0), 0)
  const nextDate      = summary?.nextDate || '1st of next month'

  // Calculate months worked (approximate)
  const joinDate = user?.join_date || user?.joinDate
  const monthsWorked = joinDate
    ? Math.max(1, Math.round((Date.now() - new Date(joinDate)) / (1000*60*60*24*30)))
    : records.length || 1
  const expectedTotal = monthlySalary * monthsWorked
  const pendingAmount = Math.max(0, expectedTotal - totalPaid)

  if (loading) return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar />
      <div style={{ flex:1, marginLeft:220, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:14 }}>
        <div className="spinner" />
        <div style={{ color:text2, fontSize:'0.8rem' }}>Loading salary info...</div>
      </div>
    </div>
  )

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar />
      <div style={{ flex:1, marginLeft:220, padding:28, overflowY:'auto' }}>

        {/* Header */}
        <div style={{ marginBottom:24 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:gold }}>💰 My Salary</div>
          <div style={{ color:text2, fontSize:'0.82rem', marginTop:4 }}>
            Your salary details & payment history
          </div>
        </div>

        {/* Main Salary Card */}
        <div style={{ padding:28, borderRadius:20, background:card, border:`1px solid ${border}`, marginBottom:20, position:'relative', overflow:'hidden' }}>
          <div style={{ position:'absolute', top:0, left:0, right:0, height:4, background:'linear-gradient(90deg,#f59e0b,#22c55e)' }}/>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))', gap:16 }}>
            {[
              { l:'Monthly Salary', v:`₹${monthlySalary.toLocaleString('en-IN')}`, c:'#22c55e', i:'💰', big:true },
              { l:'Total Received', v:`₹${totalPaid.toLocaleString('en-IN')}`, c:'#3b82f6', i:'✅' },
              { l:'Next Pay Date', v:nextDate, c:'#f59e0b', i:'📅' },
              { l:'Payments Made', v:records.length, c:'#a855f7', i:'📋' },
            ].map(s => (
              <div key={s.l} style={{ padding:'18px 16px', borderRadius:14, background:card2, border:`1px solid ${border}` }}>
                <div style={{ fontSize:'1.4rem', marginBottom:6 }}>{s.i}</div>
                <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:s.big?'1.5rem':'1.1rem', color:s.c, marginBottom:4 }}>{s.v}</div>
                <div style={{ fontSize:'0.65rem', color:text2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em' }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Info cards */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:24 }}>
          {/* Payment Status */}
          <div style={{ padding:22, borderRadius:16, background:card, border:`1px solid ${border}` }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold, marginBottom:16 }}>📊 Payment Status</div>
            {[
              { l:'Total Earned', v:`₹${expectedTotal.toLocaleString('en-IN')}`, c:'#3b82f6' },
              { l:'Total Received', v:`₹${totalPaid.toLocaleString('en-IN')}`, c:'#22c55e' },
              { l:'Pending (Est.)', v:`₹${pendingAmount.toLocaleString('en-IN')}`, c:'#f59e0b' },
            ].map(s => (
              <div key={s.l} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'11px 0', borderBottom:`1px solid ${border}` }}>
                <span style={{ fontSize:'0.82rem', color:text2, fontWeight:600 }}>{s.l}</span>
                <span style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'0.95rem', color:s.c }}>
                  {s.v}
                </span>
              </div>
            ))}
          </div>

          {/* Profile Info */}
          <div style={{ padding:22, borderRadius:16, background:card, border:`1px solid ${border}` }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold, marginBottom:16 }}>👤 My Details</div>
            {[
              { l:'Name', v:user?.name || '—' },
              { l:'Role', v:user?.role || '—' },
              { l:'Designation', v:user?.designation || user?.role || '—' },
              { l:'Joined', v: joinDate ? new Date(joinDate).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'}) : '—' },
            ].map(s => (
              <div key={s.l} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'9px 0', borderBottom:`1px solid ${border}` }}>
                <span style={{ fontSize:'0.76rem', color:text2, fontWeight:600 }}>{s.l}</span>
                <span style={{ fontSize:'0.82rem', color:text, fontWeight:700 }}>{s.v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Payment History Table */}
        <div style={{ borderRadius:16, background:card, border:`1px solid ${border}`, overflow:'hidden' }}>
          <div style={{ padding:'14px 20px', borderBottom:`1px solid ${border}`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold }}>💳 Payment History</div>
            <div style={{ fontSize:'0.72rem', color:text2 }}>{records.length} records</div>
          </div>

          {records.length === 0 ? (
            <div style={{ padding:40, textAlign:'center', color:text2 }}>
              <div style={{ fontSize:'2.5rem', marginBottom:12 }}>💰</div>
              <div style={{ fontWeight:700, fontSize:'0.9rem', marginBottom:6, color:text }}>No salary records yet</div>
              <div style={{ fontSize:'0.78rem' }}>Your salary payments will appear here once CEO processes them</div>
            </div>
          ) : (
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ background:dark?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.02)' }}>
                    {['Month','Year','Amount','Status','Note','Paid On'].map(h => (
                      <th key={h} style={{ padding:'11px 16px', textAlign:'left', fontSize:'0.65rem', fontWeight:700, color:text2, letterSpacing:'0.08em', textTransform:'uppercase', borderBottom:`1px solid ${border}`, whiteSpace:'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {records.map((r, i) => (
                    <tr key={r.id||i} style={{ borderBottom:`1px solid ${border}` }}
                      onMouseEnter={e=>e.currentTarget.style.background=dark?'rgba(255,255,255,0.02)':'rgba(0,0,0,0.02)'}
                      onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <td style={{ padding:'11px 16px', fontSize:'0.84rem', color:text, fontWeight:700, whiteSpace:'nowrap' }}>{r.month || '—'}</td>
                      <td style={{ padding:'11px 16px', fontSize:'0.82rem', color:text2 }}>{r.year || '—'}</td>
                      <td style={{ padding:'11px 16px', fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'0.95rem', color:'#22c55e', whiteSpace:'nowrap' }}>
                        ₹{Number(r.amount||0).toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding:'11px 16px' }}>
                        <span style={{ padding:'3px 10px', borderRadius:999, fontSize:'0.63rem', fontWeight:700, background:r.status==='PAID'?'rgba(34,197,94,0.12)':'rgba(245,158,11,0.12)', color:r.status==='PAID'?'#22c55e':'#f59e0b', border:`1px solid ${r.status==='PAID'?'rgba(34,197,94,0.25)':'rgba(245,158,11,0.25)'}` }}>
                          {r.status || 'PAID'}
                        </span>
                      </td>
                      <td style={{ padding:'11px 16px', fontSize:'0.76rem', color:text2 }}>{r.note || '—'}</td>
                      <td style={{ padding:'11px 16px', fontSize:'0.76rem', color:text2, whiteSpace:'nowrap' }}>
                        {r.paid_at||r.created_at ? new Date(r.paid_at||r.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'}) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
