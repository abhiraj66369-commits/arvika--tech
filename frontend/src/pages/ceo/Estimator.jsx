import React, { useState } from 'react'
import Sidebar from '../../components/Sidebar'
import API from '../../utils/api'
import { useTheme } from '../../context/ThemeContext'
import toast from 'react-hot-toast'

const FEATURES = ['Admin Panel','Payment Gateway','Mobile App','AI Integration','Real-time Chat','Push Notifications','Analytics Dashboard','Multi-language','Email Automation','API Documentation','Dark Mode','Social Auth']

export default function Estimator() {
  const { dark } = useTheme()
  const [form, setForm] = useState({ type:'web', pages:5, features:[], deadline:'' })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const T = {
    bg: dark?'#0a0b12':'#f8fafc', card: dark?'rgba(255,255,255,0.04)':'#fff',
    border: dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.08)',
    text: dark?'#f1f5f9':'#0f172a', text2: dark?'#94a3b8':'#64748b',
    gold: dark?'#fbbf24':'#b45309', goldBg: dark?'rgba(251,191,36,0.08)':'rgba(180,83,9,0.05)',
    goldBorder: dark?'rgba(251,191,36,0.18)':'rgba(180,83,9,0.14)',
  }

  const toggleFeature = (f) => {
    setForm(prev => ({
      ...prev,
      features: prev.features.includes(f) ? prev.features.filter(x=>x!==f) : [...prev.features, f]
    }))
    setResult(null)
  }

  const estimate = async () => {
    setLoading(true)
    try {
      const r = await API.post('/analytics/estimate', form)
      setResult(r.data)
    } catch { toast.error('Estimation failed') }
    setLoading(false)
  }

  const inp = { width:'100%', padding:'10px 13px', background:dark?'rgba(255,255,255,0.05)':'#f8fafc', border:`1.5px solid ${T.border}`, borderRadius:9, color:T.text, fontSize:'0.85rem', outline:'none', boxSizing:'border-box', fontFamily:"'Raleway',sans-serif" }

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:T.bg }}>
      <Sidebar />
      <div style={{ flex:1, marginLeft:220, padding:'24px 28px' }}>

        <div style={{ marginBottom:28 }}>
          <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:T.gold, marginBottom:4 }}>🤖 AI Project Estimator</div>
          <div style={{ fontSize:'0.82rem', color:T.text2 }}>Get instant price & timeline estimates powered by AI analysis</div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:24, alignItems:'start' }}>

          {/* Form */}
          <div style={{ padding:28, borderRadius:20, background:T.card, border:`1px solid ${T.border}` }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:T.gold, marginBottom:20 }}>◆ Project Details</div>

            <div style={{ marginBottom:16 }}>
              <div style={{ fontSize:'0.65rem', fontWeight:700, color:T.text2, marginBottom:8, letterSpacing:'0.08em', textTransform:'uppercase' }}>Project Type</div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8 }}>
                {[['web','🌐 Web'],['mobile','📱 Mobile'],['saas','⚡ SaaS'],['ai','🤖 AI/ML'],['ecommerce','🛒 eCommerce'],['edtech','🎓 EdTech'],['dashboard','📊 Dashboard']].map(([v,l])=>(
                  <button key={v} onClick={()=>{setForm(p=>({...p,type:v}));setResult(null)}} style={{ padding:'10px 8px', borderRadius:9, border:`1.5px solid ${form.type===v?T.gold:T.border}`, background:form.type===v?T.goldBg:'transparent', color:form.type===v?T.gold:T.text2, cursor:'pointer', fontSize:'0.72rem', fontWeight:700, transition:'all 0.2s' }}>
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom:16 }}>
              <div style={{ fontSize:'0.65rem', fontWeight:700, color:T.text2, marginBottom:8, letterSpacing:'0.08em', textTransform:'uppercase' }}>Number of Pages: <span style={{ color:T.gold }}>{form.pages}</span></div>
              <input type="range" min="1" max="30" value={form.pages} onChange={e=>{setForm(p=>({...p,pages:+e.target.value}));setResult(null)}} style={{ width:'100%', accentColor:'#f59e0b' }} />
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.62rem', color:T.text2, marginTop:4 }}>
                <span>1 page</span><span>30 pages</span>
              </div>
            </div>

            <div style={{ marginBottom:16 }}>
              <div style={{ fontSize:'0.65rem', fontWeight:700, color:T.text2, marginBottom:8, letterSpacing:'0.08em', textTransform:'uppercase' }}>Features Needed</div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                {FEATURES.map(f=>(
                  <button key={f} onClick={()=>toggleFeature(f)} style={{ padding:'5px 12px', borderRadius:999, border:`1.5px solid ${form.features.includes(f)?T.gold:T.border}`, background:form.features.includes(f)?T.goldBg:'transparent', color:form.features.includes(f)?T.gold:T.text2, cursor:'pointer', fontSize:'0.68rem', fontWeight:700, transition:'all 0.2s' }}>
                    {form.features.includes(f)?'✓ ':''}{f}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom:24 }}>
              <div style={{ fontSize:'0.65rem', fontWeight:700, color:T.text2, marginBottom:8, letterSpacing:'0.08em', textTransform:'uppercase' }}>Deadline (Optional)</div>
              <input type="date" style={inp} value={form.deadline} onChange={e=>{setForm(p=>({...p,deadline:e.target.value}));setResult(null)}} />
            </div>

            <button onClick={estimate} disabled={loading} style={{ width:'100%', padding:'14px', borderRadius:12, background:loading?'rgba(180,83,9,0.4)':'linear-gradient(135deg,#7c3aed,#a855f7)', color:'#fff', border:'none', cursor:loading?'not-allowed':'pointer', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.82rem', letterSpacing:'0.06em', boxShadow:'0 6px 20px rgba(124,58,237,0.3)', transition:'all 0.25s' }}
              onMouseEnter={e=>{if(!loading)e.currentTarget.style.transform='translateY(-2px)'}}
              onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
              {loading ? '⏳ Calculating...' : '🤖 Generate AI Estimate →'}
            </button>
          </div>

          {/* Result */}
          <div>
            {!result && (
              <div style={{ padding:40, borderRadius:20, background:T.card, border:`1px dashed ${T.border}`, textAlign:'center' }}>
                <div style={{ fontSize:'3rem', marginBottom:16 }}>🤖</div>
                <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.9rem', color:T.text, marginBottom:8 }}>AI Estimator Ready</div>
                <div style={{ fontSize:'0.8rem', color:T.text2 }}>Fill in the project details and click Generate to get an instant AI-powered estimate with pricing and timeline.</div>
              </div>
            )}

            {result && (
              <div style={{ padding:28, borderRadius:20, background:T.card, border:`1px solid ${T.goldBorder}`, animation:'fadeUp 0.4s ease' }}>
                <div style={{ height:4, background:'linear-gradient(90deg,#7c3aed,#a855f7)', borderRadius:'8px 8px 0 0', margin:'-28px -28px 24px' }}/>

                <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.88rem', color:T.gold, marginBottom:20 }}>◆ AI Estimate Results</div>

                {/* Price Range */}
                <div style={{ padding:'22px', borderRadius:16, background:T.goldBg, border:`1px solid ${T.goldBorder}`, marginBottom:18, textAlign:'center' }}>
                  <div style={{ fontSize:'0.68rem', color:T.text2, fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:8 }}>Recommended Price</div>
                  <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'2rem', color:T.gold, marginBottom:4 }}>₹{result.recommended.toLocaleString('en-IN')}</div>
                  <div style={{ fontSize:'0.76rem', color:T.text2 }}>Range: ₹{result.min.toLocaleString('en-IN')} – ₹{result.max.toLocaleString('en-IN')}</div>
                </div>

                {/* Timeline */}
                <div style={{ padding:'16px', borderRadius:14, background:'rgba(59,130,246,0.08)', border:'1px solid rgba(59,130,246,0.2)', marginBottom:18, display:'flex', alignItems:'center', gap:14 }}>
                  <div style={{ fontSize:'1.8rem' }}>⏱️</div>
                  <div>
                    <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.2rem', color:'#3b82f6' }}>{result.deliveryDays} Days</div>
                    <div style={{ fontSize:'0.72rem', color:T.text2 }}>Estimated delivery timeline</div>
                  </div>
                </div>

                {/* Breakdown */}
                <div style={{ marginBottom:18 }}>
                  <div style={{ fontSize:'0.68rem', fontWeight:700, color:T.text2, letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:12 }}>Price Breakdown</div>
                  {[
                    ['🏗️ Base Price', result.breakdown.base],
                    [`📄 ${form.pages} Pages`, result.breakdown.pageAdd],
                    [`⚡ ${form.features.length} Features`, result.breakdown.featureAdd],
                  ].map(([l,v])=>(
                    <div key={l} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 0', borderBottom:`1px solid ${T.border}` }}>
                      <span style={{ fontSize:'0.82rem', color:T.text }}>{l}</span>
                      <span style={{ fontFamily:"'Cinzel',serif", fontWeight:700, color:T.gold }}>₹{v.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                  {result.breakdown.urgency !== 'Normal rate' && (
                    <div style={{ display:'flex', justifyContent:'space-between', padding:'10px 0', borderBottom:`1px solid ${T.border}` }}>
                      <span style={{ fontSize:'0.82rem', color:'#ef4444' }}>🔥 Rush Fee (30%)</span>
                      <span style={{ fontSize:'0.76rem', color:'#ef4444', fontWeight:700}}>{result.breakdown.urgency}</span>
                    </div>
                  )}
                </div>

                <div style={{ padding:'14px', borderRadius:12, background:'rgba(34,197,94,0.08)', border:'1px solid rgba(34,197,94,0.2)', fontSize:'0.76rem', color:T.text2, lineHeight:1.7 }}>
                  💡 <strong style={{ color:'var(--text)' }}>Tip:</strong> Share this estimate with the client. Standard terms: 60% upfront, 40% on delivery. NDA available on request.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
