import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import API from '../../utils/api'
import toast from 'react-hot-toast'

export default function Register() {
  const navigate = useNavigate()
  const { setUser } = useAuth()
  const [form, setForm] = useState({ name:'', email:'', phone:'', company:'', address:'', password:'' })
  const [loading, setLoading] = useState(false)
  const set = (k,v) => setForm(f=>({...f,[k]:v}))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name||!form.email||!form.phone||!form.password) return toast.error('Fill all required fields')
    setLoading(true)
    try {
      const r = await API.post('/auth/register-client', form)
      localStorage.setItem('arvika_token', r.data.token)
      setUser(r.data.user)
      toast.success('✅ Account created! Welcome to ARVIKA Tech.')
      navigate('/client')
    } catch (err) { toast.error(err.response?.data?.error || 'Registration failed') }
    setLoading(false)
  }

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', padding:24 }}>
      <div style={{ width:'100%', maxWidth:480 }}>
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <Link to="/" style={{ textDecoration:'none' }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.4rem', color:'var(--gold2)', letterSpacing:'0.08em' }}>ARVIKA TECH</div>
          </Link>
          <p style={{ color:'var(--text3)', marginTop:6, fontSize:'0.85rem' }}>Create your client account</p>
        </div>
        <div className="card" style={{ padding:36 }}>
          <h2 style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'1.1rem', color:'var(--text)', marginBottom:24, textAlign:'center' }}>Client Registration</h2>
          <form onSubmit={handleSubmit}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
              <div><label className="label">Full Name *</label><input className="input" placeholder="Your name" value={form.name} onChange={e=>set('name',e.target.value)} required /></div>
              <div><label className="label">Phone *</label><input className="input" placeholder="+91 XXXXXXXXXX" value={form.phone} onChange={e=>set('phone',e.target.value)} required /></div>
            </div>
            <div style={{ marginBottom:14 }}><label className="label">Email *</label><input className="input" type="email" placeholder="your@email.com" value={form.email} onChange={e=>set('email',e.target.value)} required /></div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
              <div><label className="label">Company / Institute</label><input className="input" placeholder="Optional" value={form.company} onChange={e=>set('company',e.target.value)} /></div>
              <div><label className="label">City / Address</label><input className="input" placeholder="Your city" value={form.address} onChange={e=>set('address',e.target.value)} /></div>
            </div>
            <div style={{ marginBottom:24 }}><label className="label">Password *</label><input className="input" type="password" placeholder="Min 8 characters" value={form.password} onChange={e=>set('password',e.target.value)} required /></div>
            <button type="submit" className="btn btn-gold" style={{ width:'100%', justifyContent:'center', padding:'13px' }} disabled={loading}>
              {loading ? '⏳ Creating Account...' : '✅ Create Account →'}
            </button>
          </form>
          <div style={{ textAlign:'center', marginTop:16, color:'var(--text3)', fontSize:'0.82rem' }}>
            Already have account? <Link to="/login" style={{ color:'var(--gold2)', fontWeight:600, textDecoration:'none' }}>Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
