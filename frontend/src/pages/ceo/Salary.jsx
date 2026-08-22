import React, { useState, useEffect } from 'react'
import API from '../../utils/api'
import { useTheme } from '../../context/ThemeContext'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
]

export default function CEOSalary() {
  const { dark } = useTheme()

  const [summary,     setSummary]     = useState([])
  const [records,     setRecords]     = useState([])
  const [loading,     setLoading]     = useState(true)
  const [tab,         setTab]         = useState('summary')
  const [search,      setSearch]      = useState('')

  // Modal — completely isolated states
  const [show,        setShow]        = useState(false)
  const [emp,         setEmp]         = useState(null)
  const [calcData,    setCalcData]    = useState(null)
  const [calcing,     setCalcing]     = useState(false)
  const [paying,      setPaying]      = useState(false)
  const [fAmount,     setFAmount]     = useState('')
  const [fBonus,      setFBonus]      = useState('0')
  const [fDed,        setFDed]        = useState('0')
  const [fMonth,      setFMonth]      = useState(MONTHS[new Date().getMonth()])
  const [fYear,       setFYear]       = useState(String(new Date().getFullYear()))
  const [fNote,       setFNote]       = useState('')

  // Theme helpers
  const bg   = dark ? '#080912' : '#f1f5f9'
  const card = dark ? '#0f1018' : '#ffffff'
  const card2= dark ? '#14151f' : '#f8fafc'
  const bdr  = dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'
  const tx   = dark ? '#f1f5f9' : '#0f172a'
  const tx2  = dark ? '#94a3b8' : '#64748b'
  const gold = dark ? '#fbbf24' : '#b45309'
  const gBg  = dark ? 'rgba(251,191,36,0.08)' : 'rgba(180,83,9,0.05)'
  const gBdr = dark ? 'rgba(251,191,36,0.2)' : 'rgba(180,83,9,0.15)'
  const inp  = {
    width:'100%', padding:'10px 13px',
    background:card2, border:`1.5px solid ${bdr}`,
    borderRadius:9, color:tx, fontSize:'0.85rem',
    outline:'none', fontFamily:"'Raleway',sans-serif",
    boxSizing:'border-box'
  }

  useEffect(() => { loadAll() }, [])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [s, r] = await Promise.all([
        API.get('/salary/summary'),
        API.get('/salary')
      ])
      setSummary(s.data || [])
      setRecords(r.data || [])
    } catch {
      toast.error('Failed to load salary data')
    }
    setLoading(false)
  }

  // Open pay modal — set everything then show
  const openModal = (employee) => {
    // Reset form
    setEmp(employee)
    setFAmount(String(employee.salary || 0))
    setFBonus('0')
    setFDed('0')
    setFMonth(MONTHS[new Date().getMonth()])
    setFYear(String(new Date().getFullYear()))
    setFNote('')
    setCalcData(null)
    setCalcing(false)
    setPaying(false)
    // Show modal
    setShow(true)
    // Background calc after 50ms (non-blocking)
    setTimeout(() => calcSalary(employee), 50)
  }

  const calcSalary = async (employee) => {
    setCalcing(true)
    try {
      const m = MONTHS[new Date().getMonth()]
      const y = new Date().getFullYear()
      const r = await API.get(`/salary/calculate/${employee.id}?month=${m}&year=${y}`)
      if (r?.data?.netSalary !== undefined) {
        setCalcData(r.data)
        setFAmount(String(r.data.netSalary || employee.salary || 0))
      }
    } catch { /* calc failed, user enters manually */ }
    setCalcing(false)
  }

  const closeModal = () => {
    if (paying) return  // don't close during payment
    setShow(false)
    setTimeout(() => {
      setEmp(null)
      setCalcData(null)
    }, 300)
  }

  const paySalary = async () => {
    if (!emp) return
    const amt = Number(fAmount)
    if (!amt || amt <= 0) return toast.error('Enter a valid amount')
    setPaying(true)
    try {
      await API.post('/salary/pay', {
        memberId:        emp.id,
        amount:          amt,
        month:           fMonth,
        year:            Number(fYear),
        bonus:           Number(fBonus || 0),
        deductions:      Number(fDed || 0),
        leaveDeductions: calcData?.leaveDeduction || 0,
        attendanceDays:  calcData?.presentDays || 0,
        workingDays:     calcData?.workingDays || 26,
        baseSalary:      emp.salary || 0,
        note:            fNote,
      })
      toast.success(`✅ ₹${amt.toLocaleString('en-IN')} paid to ${emp.name}!`)
      closeModal()
      loadAll()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Payment failed')
    }
    setPaying(false)
  }

  const totalPayroll = summary.reduce((s, m) => s + (Number(m.salary) || 0), 0)
  const totalPaid    = records.reduce((s, r) => s + Number(r.amount || 0), 0)
  const dueCount     = summary.filter(m => !m.paidThisMonth).length
  const filtered     = summary.filter(m => !search || m.name?.toLowerCase().includes(search.toLowerCase()))

  const fmtDate = (v) => {
    if (!v) return '—'
    try { return new Date(v).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'2-digit' }) }
    catch { return '—' }
  }

  // ── LOADING ──
  if (loading) return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar />
      <div style={{ flex:1, marginLeft:220, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:16 }}>
        <div className="spinner" />
        <div style={{ color:tx2, fontSize:'0.8rem' }}>Loading salary data...</div>
      </div>
    </div>
  )

  // ── MAIN RENDER ──
  return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar />
      <div style={{ flex:1, marginLeft:220, padding:28, overflowY:'auto' }}>

        {/* Header */}
        <div style={{ marginBottom:24 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:gold }}>
            💰 Salary Management
          </div>
          <div style={{ color:tx2, fontSize:'0.82rem', marginTop:4 }}>
            Attendance-based salary calculation & payment
          </div>
        </div>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))', gap:14, marginBottom:24 }}>
          {[
            { l:'Monthly Payroll', v:`₹${totalPayroll.toLocaleString('en-IN')}`, c:'#3b82f6', i:'💼' },
            { l:'Total Paid',      v:`₹${totalPaid.toLocaleString('en-IN')}`,    c:'#22c55e', i:'✅' },
            { l:'Due This Month',  v:dueCount,                                  c:'#f59e0b', i:'⏳' },
            { l:'Employees',       v:summary.length,                            c:'#a855f7', i:'👥' },
          ].map(s => (
            <div key={s.l} style={{ padding:'18px 16px', borderRadius:14, background:card, border:`1px solid ${bdr}`, borderTop:`3px solid ${s.c}` }}>
              <div style={{ fontSize:'1.3rem', marginBottom:6 }}>{s.i}</div>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.3rem', color:s.c }}>{s.v}</div>
              <div style={{ fontSize:'0.63rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', marginTop:3 }}>{s.l}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', gap:6, marginBottom:20, background:card2, borderRadius:12, padding:5, width:'fit-content', border:`1px solid ${bdr}` }}>
          {[['summary','👥 Employee Summary'],['history','📋 Payment History']].map(([k,l]) => (
            <button key={k} onClick={() => setTab(k)} style={{
              padding:'8px 18px', borderRadius:9, border:'none',
              background:tab===k?'linear-gradient(135deg,#b45309,#ea580c)':'transparent',
              color:tab===k?'#fff':tx2, cursor:'pointer',
              fontWeight:700, fontSize:'0.76rem', transition:'all 0.18s', whiteSpace:'nowrap'
            }}>{l}</button>
          ))}
        </div>

        {/* ── SUMMARY TAB ── */}
        {tab === 'summary' && (
          <div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14, flexWrap:'wrap', gap:10 }}>
              <input
                placeholder="Search employee..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ ...inp, width:220 }}
              />
              <div style={{ fontSize:'0.74rem', color:tx2 }}>
                💡 Click <strong style={{ color:gold }}>Pay Salary</strong> to process payment
              </div>
            </div>

            <div style={{ borderRadius:16, background:card, border:`1px solid ${bdr}`, overflow:'hidden' }}>
              <div style={{ overflowX:'auto' }}>
                <table style={{ width:'100%', borderCollapse:'collapse' }}>
                  <thead>
                    <tr style={{ background:dark?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.02)' }}>
                      {['Employee','Designation','Monthly Salary','This Month','Total Paid','Action'].map(h => (
                        <th key={h} style={{ padding:'11px 16px', textAlign:'left', fontSize:'0.63rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', borderBottom:`1px solid ${bdr}`, whiteSpace:'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(m => (
                      <tr key={m.id}
                        style={{ borderBottom:`1px solid ${bdr}` }}
                        onMouseEnter={e => e.currentTarget.style.background = dark?'rgba(255,255,255,0.02)':'rgba(0,0,0,0.02)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

                        <td style={{ padding:'12px 16px' }}>
                          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                            <div style={{ width:34, height:34, borderRadius:'50%', background:gBg, border:`2px solid ${gBdr}`, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:gold, fontSize:'0.9rem', flexShrink:0 }}>
                              {m.name?.charAt(0)?.toUpperCase()}
                            </div>
                            <div style={{ fontWeight:700, fontSize:'0.84rem', color:tx }}>{m.name}</div>
                          </div>
                        </td>

                        <td style={{ padding:'12px 16px', fontSize:'0.76rem', color:tx2 }}>
                          {m.designation || m.role || '—'}
                        </td>

                        <td style={{ padding:'12px 16px', fontFamily:"'Cinzel',serif", fontWeight:700, color:gold, fontSize:'0.9rem', whiteSpace:'nowrap' }}>
                          ₹{(Number(m.salary)||0).toLocaleString('en-IN')}
                        </td>

                        <td style={{ padding:'12px 16px' }}>
                          <span style={{
                            padding:'3px 10px', borderRadius:999, fontSize:'0.65rem', fontWeight:700,
                            background:m.paidThisMonth?'rgba(34,197,94,0.12)':'rgba(245,158,11,0.12)',
                            color:m.paidThisMonth?'#22c55e':'#f59e0b',
                            border:`1px solid ${m.paidThisMonth?'rgba(34,197,94,0.3)':'rgba(245,158,11,0.3)'}`
                          }}>
                            {m.paidThisMonth ? '✅ Paid' : '⏳ Due'}
                          </span>
                        </td>

                        <td style={{ padding:'12px 16px', fontSize:'0.84rem', color:'#22c55e', fontWeight:700, whiteSpace:'nowrap' }}>
                          ₹{(Number(m.totalPaid)||0).toLocaleString('en-IN')}
                        </td>

                        <td style={{ padding:'12px 16px' }}>
                          <button
                            onClick={() => openModal(m)}
                            style={{
                              padding:'8px 18px', borderRadius:9,
                              background:'linear-gradient(135deg,#b45309,#ea580c)',
                              color:'#fff', border:'none', cursor:'pointer',
                              fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.74rem',
                              letterSpacing:'0.04em', whiteSpace:'nowrap',
                              boxShadow:'0 3px 10px rgba(180,83,9,0.3)',
                              transition:'all 0.2s'
                            }}
                            onMouseEnter={e => e.currentTarget.style.transform='translateY(-1px)'}
                            onMouseLeave={e => e.currentTarget.style.transform='translateY(0)'}>
                            💰 Pay Salary
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ padding:40, textAlign:'center', color:tx2, fontSize:'0.84rem' }}>
                          {summary.length === 0
                            ? 'No employees found. Add team members first.'
                            : 'No match found for your search.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── HISTORY TAB ── */}
        {tab === 'history' && (
          <div style={{ borderRadius:16, background:card, border:`1px solid ${bdr}`, overflow:'hidden' }}>
            <div style={{ padding:'14px 20px', borderBottom:`1px solid ${bdr}`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, color:gold, fontSize:'0.88rem' }}>📋 All Salary Payments</div>
              <div style={{ fontSize:'0.72rem', color:tx2 }}>{records.length} records</div>
            </div>
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ background:dark?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.02)' }}>
                    {['Employee','Month / Year','Base','Bonus','Deductions','Net Paid','Attendance','Date'].map(h => (
                      <th key={h} style={{ padding:'11px 14px', textAlign:'left', fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', borderBottom:`1px solid ${bdr}`, whiteSpace:'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {records.map((r, i) => (
                    <tr key={r.id || i}
                      style={{ borderBottom:`1px solid ${bdr}` }}
                      onMouseEnter={e => e.currentTarget.style.background = dark?'rgba(255,255,255,0.02)':'rgba(0,0,0,0.02)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding:'11px 14px', fontSize:'0.84rem', color:tx, fontWeight:700 }}>
                        {r.name || r.member_name || '—'}
                      </td>
                      <td style={{ padding:'11px 14px', fontSize:'0.78rem', color:tx2, whiteSpace:'nowrap' }}>
                        {r.month} {r.year}
                      </td>
                      <td style={{ padding:'11px 14px', fontSize:'0.78rem', color:tx2, whiteSpace:'nowrap' }}>
                        ₹{Number(r.base_salary||0).toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding:'11px 14px', fontSize:'0.78rem', color:'#22c55e', whiteSpace:'nowrap' }}>
                        {Number(r.bonus||0) > 0 ? `+₹${Number(r.bonus).toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td style={{ padding:'11px 14px', fontSize:'0.78rem', color:'#ef4444', whiteSpace:'nowrap' }}>
                        {(Number(r.deductions||0)+Number(r.leave_deductions||0)) > 0
                          ? `-₹${(Number(r.deductions||0)+Number(r.leave_deductions||0)).toLocaleString('en-IN')}`
                          : '—'}
                      </td>
                      <td style={{ padding:'11px 14px', fontFamily:"'Cinzel',serif", fontWeight:900, color:'#22c55e', fontSize:'0.9rem', whiteSpace:'nowrap' }}>
                        ₹{Number(r.amount||0).toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding:'11px 14px', fontSize:'0.75rem', color:tx2, whiteSpace:'nowrap' }}>
                        {Number(r.attendance_days||0)}/{Number(r.working_days||26)} days
                      </td>
                      <td style={{ padding:'11px 14px', fontSize:'0.72rem', color:tx2, whiteSpace:'nowrap' }}>
                        {fmtDate(r.paid_at || r.created_at)}
                      </td>
                    </tr>
                  ))}
                  {records.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ padding:40, textAlign:'center', color:tx2, fontSize:'0.84rem' }}>
                        No salary records yet. Use Employee Summary tab to pay salary.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* ════════════════════════════════════
           PAY SALARY MODAL
          ════════════════════════════════════ */}
      {show && emp && (
        <div
          style={{
            position:'fixed', inset:0, zIndex:9999,
            background:'rgba(0,0,0,0.75)',
            backdropFilter:'blur(8px)',
            display:'flex', alignItems:'center', justifyContent:'center',
            padding:20
          }}
          onClick={closeModal}
        >
          <div
            style={{
              background:dark?'#0f1018':'#ffffff',
              borderRadius:24, padding:0,
              width:'100%', maxWidth:520,
              border:`1px solid ${bdr}`,
              boxShadow:'0 40px 100px rgba(0,0,0,0.6)',
              overflow:'hidden',
              position:'relative',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Gradient top bar */}
            <div style={{ height:5, background:'linear-gradient(90deg,#f59e0b,#22c55e,#3b82f6)' }}/>

            <div style={{ padding:'28px 32px' }}>

              {/* Modal Header */}
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20 }}>
                <div>
                  <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.2rem', color:gold }}>
                    💰 Pay Salary
                  </div>
                  <div style={{ fontSize:'0.8rem', color:tx2, marginTop:6, lineHeight:1.7 }}>
                    <strong style={{ color:tx }}>{emp.name}</strong>
                    &nbsp;·&nbsp;
                    <span style={{ color:'#22c55e', fontWeight:700 }}>
                      ₹{(emp.salary||0).toLocaleString('en-IN')}/month
                    </span>
                    &nbsp;·&nbsp;
                    <span>{emp.designation || emp.role}</span>
                  </div>
                </div>
                <button
                  onClick={closeModal}
                  disabled={paying}
                  style={{ width:32, height:32, borderRadius:'50%', background:card2, border:`1px solid ${bdr}`, cursor:'pointer', color:tx2, fontSize:'1rem', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  ✕
                </button>
              </div>

              {/* Auto-calc loading */}
              {calcing && (
                <div style={{ padding:'11px 14px', borderRadius:10, background:gBg, border:`1px solid ${gBdr}`, marginBottom:16, fontSize:'0.78rem', color:gold, display:'flex', alignItems:'center', gap:10 }}>
                  <div style={{ width:14, height:14, borderRadius:'50%', border:`2px solid ${gold}`, borderTopColor:'transparent', animation:'spin 0.8s linear infinite', flexShrink:0 }}/>
                  Calculating from attendance records...
                </div>
              )}

              {/* Auto-calc result */}
              {calcData && !calcing && (
                <div style={{ padding:'14px 16px', borderRadius:12, background:gBg, border:`1px solid ${gBdr}`, marginBottom:18 }}>
                  <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, color:gold, fontSize:'0.76rem', marginBottom:10 }}>
                    📊 Auto-Calculated — {calcData.month} {calcData.year}
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'5px 18px', fontSize:'0.76rem' }}>
                    {[
                      ['Present Days', `${calcData.presentDays||0} / ${calcData.workingDays||26}`, tx],
                      ['Half Days',    calcData.halfDays || 0,                                     tx2],
                      ['Absent',       calcData.absentDays || 0,                                  '#ef4444'],
                      ['Leave Dedn.',  `-₹${(calcData.leaveDeduction||0).toLocaleString('en-IN')}`, '#ef4444'],
                      ['Earned',       `₹${(calcData.earnedSalary||0).toLocaleString('en-IN')}`,  '#22c55e'],
                      ['Net Salary',   `₹${(calcData.netSalary||0).toLocaleString('en-IN')}`,     gold],
                    ].map(([l,v,c]) => (
                      <React.Fragment key={l}>
                        <span style={{ color:tx2 }}>{l}:</span>
                        <span style={{ fontWeight:700, color:c }}>{v}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {/* Form */}
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>

                {/* Month + Year */}
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  <div>
                    <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Month</div>
                    <select style={inp} value={fMonth} onChange={e => setFMonth(e.target.value)}>
                      {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Year</div>
                    <input type="number" style={inp} value={fYear} onChange={e => setFYear(e.target.value)} />
                  </div>
                </div>

                {/* Amount */}
                <div>
                  <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>
                    Amount to Pay (₹) *
                  </div>
                  <input
                    type="number"
                    style={{ ...inp, fontSize:'1.2rem', fontWeight:800, color:'#22c55e', background:dark?'rgba(34,197,94,0.06)':'rgba(34,197,94,0.04)', border:'1.5px solid rgba(34,197,94,0.3)' }}
                    value={fAmount}
                    onChange={e => setFAmount(e.target.value)}
                    placeholder="Enter amount"
                    autoFocus
                  />
                </div>

                {/* Bonus + Deductions */}
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  <div>
                    <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Bonus (₹)</div>
                    <input type="number" style={inp} placeholder="0" value={fBonus} onChange={e => setFBonus(e.target.value)} />
                  </div>
                  <div>
                    <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Deductions (₹)</div>
                    <input type="number" style={inp} placeholder="0" value={fDed} onChange={e => setFDed(e.target.value)} />
                  </div>
                </div>

                {/* Note */}
                <div>
                  <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Note (optional)</div>
                  <input style={inp} placeholder="e.g. April 2026 salary" value={fNote} onChange={e => setFNote(e.target.value)} />
                </div>

                {/* Total preview */}
                {fAmount && Number(fAmount) > 0 && (
                  <div style={{ padding:'12px 14px', borderRadius:10, background:'rgba(34,197,94,0.06)', border:'1px solid rgba(34,197,94,0.2)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ fontSize:'0.78rem', color:tx2 }}>Total to transfer:</span>
                    <span style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.1rem', color:'#22c55e' }}>
                      ₹{(Number(fAmount) + (Number(fBonus)||0) - (Number(fDed)||0)).toLocaleString('en-IN')}
                    </span>
                  </div>
                )}

                {/* Buttons */}
                <div style={{ display:'flex', gap:10, marginTop:4 }}>
                  <button
                    onClick={closeModal}
                    disabled={paying}
                    style={{ flex:1, padding:'13px', borderRadius:11, border:`1.5px solid ${bdr}`, background:'transparent', color:tx2, cursor:paying?'not-allowed':'pointer', fontWeight:600, fontSize:'0.84rem' }}>
                    Cancel
                  </button>
                  <button
                    onClick={paySalary}
                    disabled={paying || !fAmount || Number(fAmount) <= 0}
                    style={{
                      flex:2, padding:'13px', borderRadius:11,
                      background:(paying || !fAmount || Number(fAmount) <= 0)
                        ? card2
                        : 'linear-gradient(135deg,#15803d,#22c55e)',
                      color:(paying || !fAmount || Number(fAmount) <= 0) ? tx2 : '#fff',
                      border:'none',
                      cursor:(paying || !fAmount || Number(fAmount) <= 0) ? 'not-allowed' : 'pointer',
                      fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.86rem',
                      letterSpacing:'0.05em',
                      boxShadow:(!paying && fAmount && Number(fAmount)>0) ? '0 5px 18px rgba(34,197,94,0.35)' : 'none',
                      transition:'all 0.2s',
                      opacity:paying?0.7:1
                    }}>
                    {paying
                      ? '⏳ Processing...'
                      : `✅ Confirm Pay ₹${Number(fAmount||0).toLocaleString('en-IN')}`
                    }
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  )
}
