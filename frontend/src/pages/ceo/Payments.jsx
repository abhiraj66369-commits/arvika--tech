import React, { useState, useEffect } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import API from '../../utils/api'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'

const STATUS_COLOR = { paid:'#22c55e', pending:'#f59e0b', failed:'#ef4444', under_review:'#3b82f6' }
const STATUS_BG    = { paid:'rgba(34,197,94,0.1)', pending:'rgba(245,158,11,0.1)', failed:'rgba(239,68,68,0.1)', under_review:'rgba(59,130,246,0.1)' }
const TYPE_ICON    = { project:'📋', salary:'💰', expense:'💸', milestone:'🎯', other:'📄' }

const EMPTY_FORM = {
  clientId:'', projectId:'', amount:'', type:'project',
  status:'pending', note:'', upiId:'arvikatech@upi', reason:''
}

export default function CEOPayments() {
  const { dark } = useTheme()
  const { user } = useAuth()

  const [payments, setPayments] = useState([])
  const [summary,  setSummary]  = useState({ totalRevenue:0, totalExpense:0, profit:0, pending:0, monthRevenue:0, salaryPaid:0 })
  const [clients,  setClients]  = useState([])
  const [projects, setProjects] = useState([])
  const [pageLoading, setPageLoading] = useState(true)
  const [filter,   setFilter]   = useState('all')
  const [search,   setSearch]   = useState('')
  const [showAdd,  setShowAdd]  = useState(false)
  const [form,     setForm]     = useState(EMPTY_FORM)
  const [saving,   setSaving]   = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [expandProof, setExpandProof] = useState(null)

  // ── Theme ──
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
    borderRadius:9, color:tx, fontSize:'0.84rem',
    outline:'none', boxSizing:'border-box',
    fontFamily:"'Raleway',sans-serif"
  }

  // ── Load All Data ──
  const load = async () => {
    setPageLoading(true)
    try {
      const [p, s, cl, pr] = await Promise.all([
        API.get('/payments'),
        API.get('/payments/analytics/summary'),
        API.get('/users?role=CLIENT'),
        API.get('/projects'),
      ])
      setPayments(p.data || [])
      setSummary(s.data || { totalRevenue:0, totalExpense:0, profit:0, pending:0, monthRevenue:0 })
      setClients(cl.data || [])
      setProjects(pr.data || [])
    } catch {
      toast.error('Failed to load payment data')
    }
    setPageLoading(false)
  }

  useEffect(() => { load() }, [])

  // ── Add Payment ──
  const addPayment = async (e) => {
    e.preventDefault()
    if (!form.clientId || !form.amount) return toast.error('Client & amount required')
    setSaving(true)
    try {
      const client  = clients.find(c => c.id === form.clientId)
      const project = projects.find(p => p.id === form.projectId)
      await API.post('/payments', {
        ...form,
        amount:       Number(form.amount),
        clientName:   client?.name || '',
        projectName:  project?.title || project?.name || '',
      })
      toast.success('✅ Payment record added!')
      setShowAdd(false)
      setForm(EMPTY_FORM)
      load()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to add')
    }
    setSaving(false)
  }

  // ── Update Status ──
  const updateStatus = async (id, status) => {
    try {
      await API.patch(`/payments/${id}`, { status })
      toast.success(status === 'paid' ? '✅ Marked as Paid!' : `Marked as ${status}`)
      load() // Full reload to update all analytics
    } catch {
      toast.error('Update failed')
    }
  }

  // ── Verify Proof ──
  const verifyProof = async (id, action) => {
    try {
      await API.patch(`/payments/${id}/verify`, { action })
      toast.success(action === 'accept' ? '✅ Payment verified!' : '❌ Payment rejected')
      load()
    } catch {
      toast.error('Verification failed')
    }
  }

  // ── Delete ──
  const del = async (id) => {
    if (!window.confirm('Delete this payment record? This cannot be undone.')) return
    setDeleting(id)
    try {
      await API.delete(`/payments/${id}`)
      toast.success('Deleted')
      setPayments(prev => prev.filter(p => p.id !== id))
      const s = await API.get('/payments/analytics/summary')
      setSummary(s.data)
    } catch {
      toast.error('Delete failed')
    }
    setDeleting(null)
  }

  // ── Filter + Search ──
  const filtered = payments.filter(p => {
    const matchFilter = filter === 'all' || p.status === filter
    const matchSearch = !search || 
      (p.client_name || p.clientName || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.project_name || p.projectName || '').toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  const fmtDate = (v) => {
    if (!v) return '—'
    try { return new Date(v).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'2-digit' }) }
    catch { return '—' }
  }

  if (pageLoading) return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:16 }}>
        <div className="spinner"/>
        <div style={{ color:tx2, fontSize:'0.8rem' }}>Loading payments...</div>
      </div>
    </div>
  )

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:bg }}>
      <Sidebar/>
      <div style={{ flex:1, marginLeft:220, padding:28, overflowY:'auto' }}>

        {/* ── Header ── */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24, flexWrap:'wrap', gap:14 }}>
          <div>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:gold }}>💳 Payment Manager</div>
            <div style={{ color:tx2, fontSize:'0.82rem', marginTop:4 }}>Track revenue, expenses & client payments</div>
          </div>
          <div style={{ display:'flex', gap:10 }}>
            <button onClick={load} style={{ padding:'9px 16px', borderRadius:9, background:card2, border:`1px solid ${bdr}`, color:tx2, cursor:'pointer', fontSize:'0.78rem', fontWeight:600 }}>
              🔄 Refresh
            </button>
            <button onClick={() => { setShowAdd(true); setForm(EMPTY_FORM) }} style={{ padding:'10px 22px', borderRadius:10, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', border:'none', cursor:'pointer', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.78rem', letterSpacing:'0.05em', boxShadow:'0 4px 14px rgba(180,83,9,0.3)' }}>
              + Add Payment
            </button>
          </div>
        </div>

        {/* ── Analytics Cards ── */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(185px,1fr))', gap:14, marginBottom:24 }}>
          {[
            { l:'Total Revenue',    v:`₹${Number(summary.totalRevenue||0).toLocaleString('en-IN')}`,  c:'#22c55e', i:'💰' },
            { l:'This Month',       v:`₹${Number(summary.monthRevenue||0).toLocaleString('en-IN')}`,  c:'#3b82f6', i:'📅' },
            { l:'Salary Paid',      v:`₹${Number(summary.salaryPaid||0).toLocaleString('en-IN')}`,    c:'#f97316', i:'💼' },
            { l:'Other Expenses',   v:`₹${Math.max(0, Number(summary.totalExpense||0)-Number(summary.salaryPaid||0)).toLocaleString('en-IN')}`, c:'#ef4444', i:'💸' },
            { l:'Net Profit',       v:`₹${Number(summary.profit||0).toLocaleString('en-IN')}`,        c:'#a855f7', i:'📈' },
            { l:'Pending',          v:`₹${Number(summary.pending||0).toLocaleString('en-IN')}`,       c:'#f59e0b', i:'⏳' },
          ].map(s => (
            <div key={s.l} style={{ padding:'18px 16px', borderRadius:16, background:card, border:`1px solid ${bdr}`, borderTop:`3px solid ${s.c}`, transition:'all 0.2s' }}
              onMouseEnter={e=>{ e.currentTarget.style.transform='translateY(-3px)'; e.currentTarget.style.boxShadow=`0 8px 24px ${s.c}18` }}
              onMouseLeave={e=>{ e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow='none' }}>
              <div style={{ fontSize:'1.4rem', marginBottom:7 }}>{s.i}</div>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.2rem', color:s.c, marginBottom:4 }}>{s.v}</div>
              <div style={{ fontSize:'0.63rem', color:tx2, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em' }}>{s.l}</div>
            </div>
          ))}
        </div>

        {/* ── UPI Section ── */}
        <div style={{ padding:'18px 22px', borderRadius:16, background:card, border:`1px solid ${bdr}`, marginBottom:22, display:'flex', gap:20, alignItems:'center', flexWrap:'wrap' }}>
          <div style={{ fontSize:'2rem' }}>📱</div>
          <div style={{ flex:1, minWidth:180 }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.82rem', color:gold, marginBottom:5 }}>◆ Payment QR / UPI</div>
            <div style={{ fontSize:'0.85rem', color:tx, fontWeight:700, marginBottom:3 }}>
              UPI ID: <span style={{ color:gold, fontFamily:'monospace', userSelect:'all' }}>arvikatech@upi</span>
            </div>
            <div style={{ fontSize:'0.72rem', color:tx2 }}>Add your QR in <code style={{ background:gBg, padding:'1px 6px', borderRadius:4, color:gold }}>public/upi-qr.png</code></div>
          </div>
          <img src="/upi-qr.png" alt="UPI QR" style={{ width:90, height:90, borderRadius:10, border:`1px solid ${bdr}`, objectFit:'contain', background:'#fff', padding:4 }}
            onError={e => e.target.style.display='none'}/>
        </div>

        {/* ── Filter + Search ── */}
        <div style={{ display:'flex', gap:10, marginBottom:18, flexWrap:'wrap', alignItems:'center' }}>
          <input
            placeholder="Search client or project..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ ...inp, width:220, flex:'none' }}
          />
          {['all','paid','pending','under_review','failed'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding:'6px 15px', borderRadius:999,
              border:`1.5px solid ${filter===f?gold:bdr}`,
              background:filter===f?gBg:'transparent',
              color:filter===f?gold:tx2,
              cursor:'pointer', fontWeight:700, fontSize:'0.7rem',
              transition:'all 0.18s', whiteSpace:'nowrap'
            }}>
              {f==='all'?`All (${payments.length})`:f==='under_review'?`🔍 Review (${payments.filter(p=>p.status==='under_review').length})`:f.charAt(0).toUpperCase()+f.slice(1)+` (${payments.filter(p=>p.status===f).length})`}
            </button>
          ))}
        </div>

        {/* ── Payments Table ── */}
        <div style={{ borderRadius:16, background:card, border:`1px solid ${bdr}`, overflow:'hidden' }}>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse' }}>
              <thead>
                <tr style={{ background:dark?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.02)' }}>
                  {['Client','Project','Amount','Type','Status','Proof','Date','Actions'].map(h => (
                    <th key={h} style={{ padding:'11px 16px', textAlign:'left', fontSize:'0.62rem', fontWeight:700, color:tx2, letterSpacing:'0.08em', textTransform:'uppercase', borderBottom:`1px solid ${bdr}`, whiteSpace:'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={8} style={{ padding:'40px', textAlign:'center', color:tx2, fontSize:'0.84rem' }}>
                    No payments found. Add a payment record to get started.
                  </td></tr>
                )}
                {filtered.map(p => {
                  const sc = STATUS_COLOR[p.status] || '#94a3b8'
                  const sb = STATUS_BG[p.status]   || 'rgba(148,163,184,0.1)'
                  const amount = Number(p.amount || 0)
                  const isExpense = p.type === 'expense' || p.type === 'salary'
                  return (
                    <tr key={p.id} style={{ borderBottom:`1px solid ${bdr}` }}
                      onMouseEnter={e => e.currentTarget.style.background = dark?'rgba(255,255,255,0.02)':'rgba(0,0,0,0.015)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding:'12px 16px', fontSize:'0.84rem', color:tx, fontWeight:600, whiteSpace:'nowrap', maxWidth:140, overflow:'hidden', textOverflow:'ellipsis' }}>
                        {p.client_name || p.clientName || '—'}
                      </td>
                      <td style={{ padding:'12px 16px', fontSize:'0.78rem', color:tx2, maxWidth:140, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                        {p.project_name || p.projectName || '—'}
                      </td>
                      <td style={{ padding:'12px 16px', fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'0.9rem', color:isExpense?'#ef4444':'#22c55e', whiteSpace:'nowrap' }}>
                        {isExpense ? '−' : '+'}₹{amount.toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding:'12px 16px', fontSize:'0.75rem', color:tx2, whiteSpace:'nowrap' }}>
                        {TYPE_ICON[p.type]||'📄'} {p.type||'—'}
                      </td>
                      <td style={{ padding:'12px 16px' }}>
                        <span style={{ padding:'3px 10px', borderRadius:999, fontSize:'0.65rem', fontWeight:700, background:sb, color:sc, border:`1px solid ${sc}30` }}>
                          {p.status === 'under_review' ? '🔍 Review' : p.status?.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding:'8px 12px' }}>
                        {p.proof_url ? (
                          <div style={{ display:'flex', flexDirection:'column', gap:5, alignItems:'flex-start' }}>
                            {/* Thumbnail preview from Cloudinary */}
                            <a href={p.proof_url} target="_blank" rel="noreferrer" title="Click to view full proof">
                              <img
                                src={p.proof_url}
                                alt="proof"
                                style={{ width:52, height:52, borderRadius:8, objectFit:'cover', border:`1.5px solid ${gBdr}`, display:'block', cursor:'pointer' }}
                                onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='inline-flex' }}
                              />
                              <span style={{ display:'none', padding:'3px 9px', borderRadius:7, background:gBg, border:`1px solid ${gBdr}`, color:gold, fontSize:'0.65rem', fontWeight:700 }}>📷 View</span>
                            </a>
                            <div style={{ fontSize:'0.6rem', color:tx2, maxWidth:80, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.proof_name || 'proof'}</div>
                          </div>
                        ) : <span style={{ color:tx2, fontSize:'0.72rem' }}>—</span>}
                      </td>
                      <td style={{ padding:'12px 16px', fontSize:'0.74rem', color:tx2, whiteSpace:'nowrap' }}>
                        {fmtDate(p.paid_at || p.paidAt || p.created_at || p.createdAt)}
                      </td>
                      <td style={{ padding:'12px 16px' }}>
                        <div style={{ display:'flex', gap:5, flexWrap:'wrap' }}>
                          {/* Verify proof buttons */}
                          {p.status === 'under_review' && (
                            <>
                              <button onClick={() => verifyProof(p.id, 'accept')} style={{ padding:'4px 10px', borderRadius:6, background:'rgba(34,197,94,0.1)', border:'1px solid rgba(34,197,94,0.3)', color:'#22c55e', cursor:'pointer', fontSize:'0.68rem', fontWeight:700, whiteSpace:'nowrap' }}>✓ Accept</button>
                              <button onClick={() => verifyProof(p.id, 'reject')} style={{ padding:'4px 10px', borderRadius:6, background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.3)', color:'#ef4444', cursor:'pointer', fontSize:'0.68rem', fontWeight:700, whiteSpace:'nowrap' }}>✕ Reject</button>
                            </>
                          )}
                          {/* Mark paid */}
                          {p.status !== 'paid' && p.status !== 'under_review' && (
                            <button onClick={() => updateStatus(p.id, 'paid')} style={{ padding:'4px 10px', borderRadius:6, background:'rgba(34,197,94,0.1)', border:'1px solid rgba(34,197,94,0.3)', color:'#22c55e', cursor:'pointer', fontSize:'0.68rem', fontWeight:700, whiteSpace:'nowrap' }}>✓ Paid</button>
                          )}
                          {/* Mark failed */}
                          {p.status === 'pending' && (
                            <button onClick={() => updateStatus(p.id, 'failed')} style={{ padding:'4px 10px', borderRadius:6, background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)', color:'#ef4444', cursor:'pointer', fontSize:'0.68rem', fontWeight:700, whiteSpace:'nowrap' }}>✗ Failed</button>
                          )}
                          {/* Delete */}
                          <button onClick={() => del(p.id)} disabled={deleting===p.id} style={{ padding:'4px 8px', borderRadius:6, background:'rgba(239,68,68,0.07)', border:'1px solid rgba(239,68,68,0.2)', color:'#ef4444', cursor:'pointer', fontSize:'0.72rem' }}>
                            {deleting===p.id ? '⌛' : '🗑'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ──────────────────────────────────────────
          ADD PAYMENT MODAL
      ────────────────────────────────────────── */}
      {showAdd && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.65)', backdropFilter:'blur(8px)', zIndex:9999, display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}
          onClick={() => setShowAdd(false)}>
          <div style={{ background:dark?'#0f1018':'#fff', borderRadius:22, padding:34, width:'100%', maxWidth:500, border:`1px solid ${bdr}`, boxShadow:'0 32px 80px rgba(0,0,0,0.5)', position:'relative' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ height:4, background:'linear-gradient(90deg,#f59e0b,#ea580c)', borderRadius:'12px 12px 0 0', position:'absolute', top:0, left:0, right:0 }}/>

            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:22, marginTop:8 }}>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.1rem', color:gold }}>+ Add Payment Record</div>
              <button onClick={() => setShowAdd(false)} style={{ width:30, height:30, borderRadius:'50%', background:card2, border:`1px solid ${bdr}`, cursor:'pointer', color:tx2, fontSize:'1rem', display:'flex', alignItems:'center', justifyContent:'center' }}>✕</button>
            </div>

            <form onSubmit={addPayment} style={{ display:'flex', flexDirection:'column', gap:13 }}>
              <div>
                <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Client *</div>
                <select style={inp} value={form.clientId} onChange={e => setForm(f=>({...f,clientId:e.target.value}))} required>
                  <option value="">— Select client —</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}{c.company?` (${c.company})`:''}</option>)}
                </select>
              </div>

              <div>
                <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Project (optional)</div>
                <select style={inp} value={form.projectId} onChange={e => setForm(f=>({...f,projectId:e.target.value}))}>
                  <option value="">— Select project —</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.title||p.name}</option>)}
                </select>
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div>
                  <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Amount (₹) *</div>
                  <input type="number" style={{ ...inp, fontWeight:700, color:gold }} placeholder="e.g. 25000"
                    value={form.amount} onChange={e => setForm(f=>({...f,amount:e.target.value}))} required/>
                </div>
                <div>
                  <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Type</div>
                  <select style={inp} value={form.type} onChange={e => setForm(f=>({...f,type:e.target.value}))}>
                    <option value="project">📋 Project</option>
                    <option value="milestone">🎯 Milestone</option>
                    <option value="salary">💰 Salary</option>
                    <option value="expense">💸 Expense</option>
                    <option value="other">📄 Other</option>
                  </select>
                </div>
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div>
                  <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Status</div>
                  <select style={inp} value={form.status} onChange={e => setForm(f=>({...f,status:e.target.value}))}>
                    <option value="pending">⏳ Pending</option>
                    <option value="paid">✅ Paid</option>
                    <option value="failed">❌ Failed</option>
                  </select>
                </div>
                <div>
                  <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>UPI ID</div>
                  <input style={inp} placeholder="upi@bank" value={form.upiId}
                    onChange={e => setForm(f=>({...f,upiId:e.target.value}))}/>
                </div>
              </div>

              <div>
                <div style={{ fontSize:'0.6rem', fontWeight:700, color:tx2, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 }}>Note (optional)</div>
                <input style={inp} placeholder="Payment description..." value={form.note}
                  onChange={e => setForm(f=>({...f,note:e.target.value}))}/>
              </div>

              <div style={{ display:'flex', gap:10, marginTop:6 }}>
                <button type="button" onClick={() => setShowAdd(false)}
                  style={{ flex:1, padding:'12px', borderRadius:10, border:`1.5px solid ${bdr}`, background:'transparent', color:tx2, cursor:'pointer', fontWeight:600 }}>
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  style={{ flex:2, padding:'12px', borderRadius:10, background:saving?card2:'linear-gradient(135deg,#b45309,#ea580c)', color:saving?tx2:'#fff', border:'none', cursor:saving?'not-allowed':'pointer', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.82rem', letterSpacing:'0.05em', opacity:saving?0.7:1, boxShadow:saving?'none':'0 4px 14px rgba(180,83,9,0.3)' }}>
                  {saving ? '⏳ Saving...' : '💳 Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
