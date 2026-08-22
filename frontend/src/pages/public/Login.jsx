import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import toast from 'react-hot-toast'

export default function Login() {
  const { login } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email:'', password:'' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      toast.success(`Welcome back, ${user.name}!`)
      if (user.role === 'CEO') navigate('/ceo')
      else if (user.role === 'CLIENT') navigate('/client')
      else navigate('/team')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed')
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', padding:24 }}>
      <div style={{ width:'100%', maxWidth:420 }}>
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <Link to="/" style={{ textDecoration:'none' }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:'var(--gold2)', letterSpacing:'0.08em' }}>ARVIKA TECH</div>
          </Link>
          <p style={{ color:'var(--text3)', marginTop:6, fontSize:'0.88rem' }}>Sign in to your portal</p>
        </div>
        <div className="card" style={{ padding:36 }}>
          <h2 style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'1.2rem', color:'var(--text)', marginBottom:24, textAlign:'center' }}>Welcome Back</h2>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom:16 }}>
              <label className="label">Email Address</label>
              <input className="input" type="email" placeholder="your@email.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required />
            </div>
            <div style={{ marginBottom:24 }}>
              <label className="label">Password</label>
              <input className="input" type="password" placeholder="••••••••" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required />
            </div>
            <button type="submit" className="btn btn-gold" style={{ width:'100%', justifyContent:'center', padding:'13px' }} disabled={loading}>
              {loading ? '⏳ Signing In...' : '🔐 Sign In →'}
            </button>
          </form>
          <div style={{ textAlign:'center', marginTop:20, color:'var(--text3)', fontSize:'0.82rem' }}>
            New client? <Link to="/register" style={{ color:'var(--gold2)', fontWeight:600, textDecoration:'none' }}>Create Account</Link>
          </div>
          <div style={{ textAlign:'center', marginTop:8 }}>
            <Link to="/" style={{ color:'var(--text3)', fontSize:'0.78rem', textDecoration:'none' }}>← Back to Home</Link>
          </div>
        </div>
        <div style={{ textAlign:'center', marginTop:16 }}>
          <button onClick={toggle} style={{ background:'none', border:'none', color:'var(--text3)', cursor:'pointer', fontSize:'0.8rem' }}>
            {dark ? '☀️ Light Mode' : '🌙 Dark Mode'}
          </button>
        </div>
      </div>
    </div>
  )
}
