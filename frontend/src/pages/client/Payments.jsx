import React, { useState, useEffect } from 'react'
import API from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'

export default function ClientPayments() {
  const { user } = useAuth()
  const { dark } = useTheme()
  const [payments, setPayments] = useState([])
  const [loading, setLoading]   = useState(true)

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
      const r = await API.get('/payments')
      setPayments(r.data || [])
    } catch { toast.error('Failed to load payments') }
    setLoading(false)
  }

  const getUpi = (p) => p.upi_id || p.upiId || 'arvikatech@upi'
  const getAmt = (p) => Number(p.amount || 0)

  const totalPaid    = payments.filter(p => p.status === 'paid').reduce((s,p) => s + getAmt(p), 0)
  const totalPending = payments.filter(p => p.status === 'pending').reduce((s,p) => s + getAmt(p), 0)
  const upiId        = payments.length > 0 ? getUpi(payments[0]) : 'arvikatech@upi'

  const SS = {
    paid:    { bg:'rgba(34,197,94,0.12)',  color:'#22c55e', label:'✅ Paid' },
    pending: { bg:'rgba(245,158,11,0.12)', color:'#f59e0b', label:'⏳ Pending' },
    failed:  { bg:'rgba(239,68,68,0.12)',  color:'#ef4444', label:'❌ Failed' },
  }

  if (loading) return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar />
      <div style={{ flex:1, marginLeft:220, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:14 }}>
        <div className="spinner"/>
        <div style={{ color:text2, fontSize:'0.8rem' }}>Loading payments...</div>
      </div>
    </div>
  )

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, padding:28, overflowY:'auto' }}>

        <div style={{ marginBottom:24 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:gold }}>💳 My Payments</div>
          <div style={{ color:text2, fontSize:'0.82rem', marginTop:4 }}>Payment history & pending dues</div>
        </div>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(170px,1fr))', gap:14, marginBottom:24 }}>
          {[
            { l:'Total Paid',   v:`₹${totalPaid.toLocaleString('en-IN')}`,    c:'#22c55e', i:'✅' },
            { l:'Pending',      v:`₹${totalPending.toLocaleString('en-IN')}`, c:'#f59e0b', i:'⏳' },
            { l:'Transactions', v:payments.length,                            c:'#3b82f6', i:'📋' },
          ].map(s => (
            <div key={s.l} style={{ padding:'20px 16px', borderRadius:16, background:card, border:`1px solid ${border}`, borderTop:`3px solid ${s.c}` }}>
              <div style={{ fontSize:'1.5rem', marginBottom:8 }}>{s.i}</div>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.4rem', color:s.c, marginBottom:4 }}>{s.v}</div>
              <div style={{ fontSize:'0.67rem', color:text2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em' }}>{s.l}</div>
            </div>
          ))}
        </div>

        {/* UPI Pay */}
        {totalPending > 0 && (
          <div style={{ padding:24, borderRadius:18, background:card, border:'1.5px solid rgba(245,158,11,0.3)', marginBottom:24 }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.9rem', color:gold, marginBottom:16 }}>⚡ Pay Now via UPI</div>
            <div style={{ display:'flex', gap:24, alignItems:'center', flexWrap:'wrap' }}>
              <div style={{ flex:1, minWidth:200 }}>
                <div style={{ padding:'14px 16px', borderRadius:12, background:card2, border:`1px solid ${border}`, marginBottom:12 }}>
                  <div style={{ fontSize:'0.65rem', color:text2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Pending Amount</div>
                  <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.6rem', color:'#f59e0b' }}>₹{totalPending.toLocaleString('en-IN')}</div>
                </div>
                <div style={{ fontSize:'0.8rem', color:text2, marginBottom:14 }}>
                  UPI ID: <strong style={{ color:gold, fontFamily:'monospace' }}>{upiId}</strong>
                </div>
                <a href={`upi://pay?pa=${upiId}&am=${totalPending}&cu=INR&tn=ARVIKA+Tech+Payment`}
                  style={{ display:'inline-block', padding:'13px 26px', borderRadius:12, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', textDecoration:'none', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.8rem', letterSpacing:'0.06em', boxShadow:'0 6px 20px rgba(180,83,9,0.32)' }}>
                  💳 Pay ₹{totalPending.toLocaleString('en-IN')} via UPI
                </a>
              </div>
              <div style={{ flexShrink:0, textAlign:'center' }}>
                <img src="/upi-qr.png" alt="UPI QR" style={{ width:110, height:110, borderRadius:12, border:`1px solid ${border}`, objectFit:'contain', background:'#fff', padding:6 }}
                  onError={e=>e.target.style.display='none'}/>
                <div style={{ fontSize:'0.65rem', color:text2, marginTop:5 }}>Scan to pay</div>
              </div>
            </div>
          </div>
        )}

        {/* History */}
        <div style={{ borderRadius:16, background:card, border:`1px solid ${border}`, overflow:'hidden' }}>
          <div style={{ padding:'14px 20px', borderBottom:`1px solid ${border}`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:gold }}>📋 Payment History</div>
            <div style={{ fontSize:'0.72rem', color:text2 }}>{payments.length} records</div>
          </div>

          {payments.length === 0 ? (
            <div style={{ padding:40, textAlign:'center', color:text2 }}>
              <div style={{ fontSize:'2.5rem', marginBottom:12 }}>💳</div>
              <div style={{ fontWeight:700, fontSize:'0.9rem', marginBottom:6, color:text }}>No payment records yet</div>
              <div style={{ fontSize:'0.78rem' }}>CEO will add payment records here</div>
            </div>
          ) : (
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ background:dark?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.02)' }}>
                    {['Project','Amount','Status','UPI ID','Date'].map(h => (
                      <th key={h} style={{ padding:'11px 16px', textAlign:'left', fontSize:'0.65rem', fontWeight:700, color:text2, letterSpacing:'0.08em', textTransform:'uppercase', borderBottom:`1px solid ${border}`, whiteSpace:'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p,i) => {
                    const ss  = SS[p.status] || { bg:'rgba(100,116,139,0.1)', color:'#94a3b8', label:p.status }
                    const dt  = p.paid_at || p.paidAt || p.created_at || p.createdAt
                    return (
                      <tr key={p.id||i} style={{ borderBottom:`1px solid ${border}` }}
                        onMouseEnter={e=>e.currentTarget.style.background=dark?'rgba(255,255,255,0.02)':'rgba(0,0,0,0.02)'}
                        onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                        <td style={{ padding:'12px 16px', fontSize:'0.84rem', color:text, fontWeight:600 }}>{p.project_name||p.projectName||'General'}</td>
                        <td style={{ padding:'12px 16px', fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'0.92rem', color:p.status==='paid'?'#22c55e':'#f59e0b', whiteSpace:'nowrap' }}>
                          ₹{getAmt(p).toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding:'12px 16px' }}>
                          <span style={{ padding:'3px 10px', borderRadius:999, fontSize:'0.65rem', fontWeight:700, background:ss.bg, color:ss.color, border:`1px solid ${ss.color}25` }}>{ss.label}</span>
                        </td>
                        <td style={{ padding:'12px 16px', fontSize:'0.76rem', color:gold, fontFamily:'monospace' }}>{getUpi(p)}</td>
                        <td style={{ padding:'12px 16px', fontSize:'0.76rem', color:text2, whiteSpace:'nowrap' }}>
                          {dt ? new Date(dt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'}) : '—'}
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
