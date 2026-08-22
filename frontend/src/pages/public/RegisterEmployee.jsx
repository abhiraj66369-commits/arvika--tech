import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTheme } from '../../context/ThemeContext'
import API from '../../utils/api'
import toast from 'react-hot-toast'

const ROLES = [
  { value:'TEAM', label:'Developer' }, { value:'TEAM', label:'Frontend Developer' },
  { value:'TEAM', label:'Backend Developer' }, { value:'TEAM', label:'Full Stack Developer' },
  { value:'HR', label:'HR Manager' }, { value:'TEAM', label:'UI/UX Designer' },
  { value:'TEAM', label:'Project Manager' }, { value:'TEAM', label:'QA Engineer' },
  { value:'TEAM', label:'DevOps Engineer' }, { value:'TEAM', label:'Data Analyst' },
  { value:'TEAM', label:'Content Writer' }, { value:'TEAM', label:'Digital Marketer' },
  { value:'TEAM', label:'Peon / Office Boy' }, { value:'TEAM', label:'Other' },
]

export default function RegisterEmployee() {
  const { dark } = useTheme()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ name:'', email:'', password:'', phone:'', gender:'', dob:'', designation:'', role:'TEAM' })
  const [identityProof, setIdentityProof] = useState(null)
  const [employeeImage, setEmployeeImage] = useState(null)
  const [done, setDone] = useState(false)
  const set = (k,v) => setForm(f=>({...f,[k]:v}))

  const submitForm = async () => {
    if (!form.name||!form.email||!form.password||!form.phone) return toast.error('Fill all required fields')
    setLoading(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k,v]) => fd.append(k,v))
      if (identityProof) fd.append('identityProof', identityProof)
      if (employeeImage) fd.append('employeeImage', employeeImage)
      await API.post('/auth/register-employee', fd)
      setDone(true)
    } catch (err) { toast.error(err.response?.data?.error||'Registration failed') }
    setLoading(false)
  }

  if (done) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background: dark?'#0a0c14':'#fafaf8', padding:24 }}>
      <div style={{ textAlign:'center', maxWidth:440 }}>
        <div style={{ fontSize:'4rem', marginBottom:20, animation:'float 3s ease-in-out infinite' }}>🎉</div>
        <h2 style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.6rem', color: dark?'#fbbf24':'#92400e', marginBottom:12 }}>Application Submitted!</h2>
        <p style={{ color: dark?'rgba(255,255,255,0.6)':'rgba(15,23,42,0.6)', lineHeight:1.8, marginBottom:24, fontSize:'0.9rem' }}>
          Your registration has been sent to CEO <strong style={{ color: dark?'#fbbf24':'#92400e' }}>Kumar Abhinash</strong> for review. You will be notified once your account is activated (usually within 24 hours).
        </p>
        <div style={{ padding:'16px 20px', background: dark?'rgba(180,83,9,0.08)':'rgba(180,83,9,0.04)', border:`1px solid ${dark?'rgba(180,83,9,0.25)':'rgba(180,83,9,0.12)'}`, borderRadius:12, marginBottom:24, fontSize:'0.82rem', color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)' }}>
          📧 Contact: <strong>abhiraj66369@gmail.com</strong>
        </div>
        <Link to="/login" style={{ padding:'12px 28px', background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', borderRadius:10, textDecoration:'none', fontWeight:700, fontFamily:"'Cinzel',serif", fontSize:'0.8rem', letterSpacing:'0.06em' }}>Go to Login</Link>
      </div>
    </div>
  )

  const inputStyle = { width:'100%', padding:'11px 14px', background: dark?'rgba(255,255,255,0.04)':'#f8fafc', border:`1.5px solid ${dark?'rgba(255,255,255,0.08)':'#e2e8f0'}`, borderRadius:10, color: dark?'#f1f5f9':'#0f172a', fontFamily:"'Raleway',sans-serif", fontSize:'0.88rem', outline:'none', transition:'all 0.25s', boxSizing:'border-box' }

  return (
    <div style={{ minHeight:'100vh', background: dark?'#0a0c14':'#fafaf8', padding:'80px 24px 40px', display:'flex', alignItems:'flex-start', justifyContent:'center' }}>
      <div style={{ width:'100%', maxWidth:520 }}>
        {/* Header */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <Link to="/" style={{ textDecoration:'none' }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.3rem', color: dark?'#fbbf24':'#92400e', letterSpacing:'0.08em' }}>ARVIKA TECH</div>
          </Link>
          <h1 style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.4rem', color: dark?'#f1f5f9':'#0f172a', marginTop:12, marginBottom:6 }}>Employee Registration</h1>
          <p style={{ color: dark?'rgba(255,255,255,0.45)':'rgba(15,23,42,0.5)', fontSize:'0.84rem' }}>Step {step} of 2 — Fill your details to join ARVIKA Tech</p>
          {/* Progress */}
          <div style={{ height:4, background: dark?'rgba(255,255,255,0.06)':'#e2e8f0', borderRadius:2, marginTop:16, overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${step===1?50:100}%`, background:'linear-gradient(90deg,#b45309,#ea580c)', borderRadius:2, transition:'width 0.4s' }} />
          </div>
        </div>

        <div style={{ background: dark?'rgba(255,255,255,0.03)':'#ffffff', border:`1px solid ${dark?'rgba(255,255,255,0.07)':'#e2e8f0'}`, borderRadius:18, padding:32, boxShadow: dark?'0 20px 60px rgba(0,0,0,0.4)':'0 8px 40px rgba(0,0,0,0.06)' }}>
          
          {step === 1 && (
            <>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <div style={{ gridColumn:'1/-1' }}>
                  <label style={{ display:'block', fontSize:'0.72rem', fontWeight:700, color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)', marginBottom:6, letterSpacing:'0.06em' }}>FULL NAME *</label>
                  <input style={inputStyle} placeholder="Your full name" value={form.name} onChange={e=>set('name',e.target.value)}
                    onFocus={e=>{e.target.style.borderColor='#b45309';e.target.style.boxShadow='0 0 0 3px rgba(180,83,9,0.1)'}}
                    onBlur={e=>{e.target.style.borderColor=dark?'rgba(255,255,255,0.08)':'#e2e8f0';e.target.style.boxShadow='none'}} />
                </div>
                <div>
                  <label style={{ display:'block', fontSize:'0.72rem', fontWeight:700, color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)', marginBottom:6, letterSpacing:'0.06em' }}>EMAIL *</label>
                  <input style={inputStyle} type="email" placeholder="your@email.com" value={form.email} onChange={e=>set('email',e.target.value)}
                    onFocus={e=>{e.target.style.borderColor='#b45309';e.target.style.boxShadow='0 0 0 3px rgba(180,83,9,0.1)'}}
                    onBlur={e=>{e.target.style.borderColor=dark?'rgba(255,255,255,0.08)':'#e2e8f0';e.target.style.boxShadow='none'}} />
                </div>
                <div>
                  <label style={{ display:'block', fontSize:'0.72rem', fontWeight:700, color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)', marginBottom:6, letterSpacing:'0.06em' }}>PHONE *</label>
                  <input style={inputStyle} placeholder="+91 XXXXXXXXXX" value={form.phone} onChange={e=>set('phone',e.target.value)}
                    onFocus={e=>{e.target.style.borderColor='#b45309';e.target.style.boxShadow='0 0 0 3px rgba(180,83,9,0.1)'}}
                    onBlur={e=>{e.target.style.borderColor=dark?'rgba(255,255,255,0.08)':'#e2e8f0';e.target.style.boxShadow='none'}} />
                </div>
                <div>
                  <label style={{ display:'block', fontSize:'0.72rem', fontWeight:700, color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)', marginBottom:6, letterSpacing:'0.06em' }}>GENDER</label>
                  <select style={inputStyle} value={form.gender} onChange={e=>set('gender',e.target.value)}>
                    <option value="">Select</option>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
                <div>
                  <label style={{ display:'block', fontSize:'0.72rem', fontWeight:700, color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)', marginBottom:6, letterSpacing:'0.06em' }}>DATE OF BIRTH</label>
                  <input style={inputStyle} type="date" value={form.dob} onChange={e=>set('dob',e.target.value)} />
                </div>
                <div>
                  <label style={{ display:'block', fontSize:'0.72rem', fontWeight:700, color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)', marginBottom:6, letterSpacing:'0.06em' }}>DESIGNATION / ROLE *</label>
                  <select style={inputStyle} value={form.designation} onChange={e => {
                    const found = ROLES.find(r=>r.label===e.target.value)
                    set('designation', e.target.value)
                    if (found) set('role', found.value)
                  }}>
                    <option value="">Select your role</option>
                    {ROLES.map(r=><option key={r.label} value={r.label}>{r.label}</option>)}
                  </select>
                </div>
                <div style={{ gridColumn:'1/-1' }}>
                  <label style={{ display:'block', fontSize:'0.72rem', fontWeight:700, color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)', marginBottom:6, letterSpacing:'0.06em' }}>PASSWORD *</label>
                  <input style={inputStyle} type="password" placeholder="Min 8 characters" value={form.password} onChange={e=>set('password',e.target.value)}
                    onFocus={e=>{e.target.style.borderColor='#b45309';e.target.style.boxShadow='0 0 0 3px rgba(180,83,9,0.1)'}}
                    onBlur={e=>{e.target.style.borderColor=dark?'rgba(255,255,255,0.08)':'#e2e8f0';e.target.style.boxShadow='none'}} />
                </div>
              </div>
              <button onClick={()=>{ if(!form.name||!form.email||!form.phone||!form.password||!form.designation) return toast.error('Fill all required fields'); setStep(2) }}
                style={{ width:'100%', marginTop:20, padding:'13px', borderRadius:10, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', border:'none', cursor:'pointer', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.82rem', letterSpacing:'0.06em', boxShadow:'0 6px 20px rgba(180,83,9,0.35)', transition:'all 0.25s' }}
                onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'}
                onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
                Continue → Upload Documents
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
                <div style={{ padding:'14px', background: dark?'rgba(180,83,9,0.06)':'rgba(180,83,9,0.03)', border:`1px solid ${dark?'rgba(180,83,9,0.2)':'rgba(180,83,9,0.1)'}`, borderRadius:10, fontSize:'0.8rem', color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)', lineHeight:1.7 }}>
                  ℹ️ Upload your identity proof (Aadhar/PAN/Passport as PDF) and a clear photo. These will be reviewed by CEO.
                </div>

                {/* Employee Photo */}
                <div>
                  <label style={{ display:'block', fontSize:'0.72rem', fontWeight:700, color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)', marginBottom:10, letterSpacing:'0.06em' }}>YOUR PHOTO</label>
                  <label style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:8, padding:'28px', background: dark?'rgba(255,255,255,0.02)':'#f8fafc', border:`2px dashed ${dark?'rgba(255,255,255,0.1)':'#e2e8f0'}`, borderRadius:12, cursor:'pointer', transition:'all 0.25s' }}
                    onMouseEnter={e=>{e.currentTarget.style.borderColor='#b45309';e.currentTarget.style.background=dark?'rgba(180,83,9,0.05)':'rgba(180,83,9,0.02)'}}
                    onMouseLeave={e=>{e.currentTarget.style.borderColor=dark?'rgba(255,255,255,0.1)':'#e2e8f0';e.currentTarget.style.background=dark?'rgba(255,255,255,0.02)':'#f8fafc'}}>
                    <div style={{ fontSize:'2rem' }}>📸</div>
                    <div style={{ fontWeight:600, fontSize:'0.84rem', color: dark?'rgba(255,255,255,0.6)':'rgba(15,23,42,0.6)' }}>{employeeImage ? `✅ ${employeeImage.name}` : 'Click to upload photo'}</div>
                    <div style={{ fontSize:'0.7rem', color: dark?'rgba(255,255,255,0.3)':'rgba(15,23,42,0.3)' }}>JPG, PNG (max 5MB)</div>
                    <input type="file" accept="image/*" onChange={e=>setEmployeeImage(e.target.files[0])} style={{ display:'none' }} />
                  </label>
                </div>

                {/* Identity Proof */}
                <div>
                  <label style={{ display:'block', fontSize:'0.72rem', fontWeight:700, color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)', marginBottom:10, letterSpacing:'0.06em' }}>IDENTITY PROOF (PDF)</label>
                  <label style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:8, padding:'28px', background: dark?'rgba(255,255,255,0.02)':'#f8fafc', border:`2px dashed ${dark?'rgba(255,255,255,0.1)':'#e2e8f0'}`, borderRadius:12, cursor:'pointer', transition:'all 0.25s' }}
                    onMouseEnter={e=>{e.currentTarget.style.borderColor='#b45309';e.currentTarget.style.background=dark?'rgba(180,83,9,0.05)':'rgba(180,83,9,0.02)'}}
                    onMouseLeave={e=>{e.currentTarget.style.borderColor=dark?'rgba(255,255,255,0.1)':'#e2e8f0';e.currentTarget.style.background=dark?'rgba(255,255,255,0.02)':'#f8fafc'}}>
                    <div style={{ fontSize:'2rem' }}>📄</div>
                    <div style={{ fontWeight:600, fontSize:'0.84rem', color: dark?'rgba(255,255,255,0.6)':'rgba(15,23,42,0.6)' }}>{identityProof ? `✅ ${identityProof.name}` : 'Click to upload PDF'}</div>
                    <div style={{ fontSize:'0.7rem', color: dark?'rgba(255,255,255,0.3)':'rgba(15,23,42,0.3)' }}>Aadhar / PAN / Passport (PDF)</div>
                    <input type="file" accept=".pdf,image/*" onChange={e=>setIdentityProof(e.target.files[0])} style={{ display:'none' }} />
                  </label>
                </div>
              </div>

              <div style={{ display:'flex', gap:10, marginTop:20 }}>
                <button onClick={()=>setStep(1)} style={{ padding:'12px 20px', borderRadius:10, border:`1.5px solid ${dark?'rgba(255,255,255,0.1)':'#e2e8f0'}`, background:'transparent', color: dark?'rgba(255,255,255,0.5)':'rgba(15,23,42,0.5)', cursor:'pointer', fontWeight:600, fontSize:'0.85rem' }}>← Back</button>
                <button onClick={submitForm} disabled={loading} style={{ flex:1, padding:'13px', borderRadius:10, background: loading?'rgba(180,83,9,0.5)':'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', border:'none', cursor: loading?'not-allowed':'pointer', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.82rem', letterSpacing:'0.06em', boxShadow:'0 6px 20px rgba(180,83,9,0.3)' }}>
                  {loading ? '⏳ Submitting...' : '🚀 Submit Registration'}
                </button>
              </div>
            </>
          )}
        </div>

        <div style={{ textAlign:'center', marginTop:20, color: dark?'rgba(255,255,255,0.35)':'rgba(15,23,42,0.4)', fontSize:'0.78rem' }}>
          Already registered? <Link to="/login" style={{ color:'#b45309', fontWeight:700, textDecoration:'none' }}>Login here</Link>
        </div>
      </div>
    </div>
  )
}
