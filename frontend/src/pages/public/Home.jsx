import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import { useTheme } from '../../context/ThemeContext'
import API from '../../utils/api'
import toast from 'react-hot-toast'

/* ─── DATA ─────────────────────────────────────────── */
const SERVICES = [
  { icon:'🌐', title:'Web Development',   color:'#f59e0b', desc:'React, Next.js, Node.js — MVPs to enterprise portals. SEO-ready, mobile-first.' },
  { icon:'📱', title:'Mobile Apps',       color:'#3b82f6', desc:'iOS + Android with React Native. Native feel, half the timeline & cost.' },
  { icon:'🤖', title:'AI Integration',    color:'#a855f7', desc:'Claude AI, GPT-4, custom ML — chatbots, automation, smart dashboards.' },
  { icon:'⚡', title:'SaaS Products',     color:'#10b981', desc:'Auth, billing, multi-tenancy, analytics — ship-ready SaaS in weeks.' },
  { icon:'🎨', title:'UI / UX Design',    color:'#ec4899', desc:'Every pixel purposeful. Interfaces users love and clients remember.' },
  { icon:'🔗', title:'API & Backend',     color:'#06b6d4', desc:'REST/GraphQL APIs, PostgreSQL, cloud deployments. Rock-solid foundation.' },
]

const CASE_STUDIES = [
  {
    tag:'EdTech · LIVE PRODUCT', title:'Target Elite Classes LMS', kpi:'₹1,35,000',
    kpiLabel:'Revenue Generated', color:'#f59e0b', url:'https://tec-lms.vercel.app',
    before:'Manual admissions, paper certificates, zero online presence. Teachers spending 5hrs/day answering same doubts.',
    after:'100% digital platform, AI tutor, UPI payments, QR certificates. Students self-serve 80% of doubts.',
    metrics:[{v:'₹1,35,000',l:'Real Revenue'},{v:'700+',l:'Active Students'},{v:'60',l:'Days to Build'},{v:'100%',l:'Paperless'}],
    stack:['React','Node.js','PostgreSQL','Claude AI','Cloudinary'],
    pages:10, features:['AI Tutor','Multi-Role Auth','UPI + EMI','QR Certificates','Live Tests'],
  },
  {
    tag:'Air Cargo · Website Redesign', title:'AirCargo Portal Modernization', kpi:'+200%',
    kpiLabel:'Website Performance', color:'#3b82f6', url:'#',
    before:'Legacy PHP website, 2010-era design, 8s load time, zero mobile support, losing corporate clients.',
    after:'Modern React portal, 0.8s load, 100% responsive, admin panel, live tracking integration.',
    metrics:[{v:'+200%',l:'Performance'},{v:'+20%',l:'Traffic'},{v:'0.8s',l:'Load Time'},{v:'100%',l:'Mobile Ready'}],
    stack:['React','Node.js','PostgreSQL','AWS'],
    pages:7, features:['Admin Panel','Live Tracking','SEO Optimized','Client Portal','Analytics'],
  },
  {
    tag:'Government · Exam Portal', title:'Online Examination System', kpi:'+56%',
    kpiLabel:'Student Submissions', color:'#10b981', url:'#',
    before:'Manual paper exams, 2-week result processing, errors in paper checking, high operational cost.',
    after:'Fully automated online exams, instant results, AI-powered paper checking, zero errors.',
    metrics:[{v:'+56%',l:'Submissions'},{v:'70%',l:'Faster Checking'},{v:'0%',l:'Exam Errors'},{v:'100%',l:'Automated'}],
    stack:['React','Node.js','PostgreSQL','Prisma'],
    pages:8, features:['Secure Exam Mode','Auto Grading','Result Portal','Student Login','Analytics'],
  },
  {
    tag:'AI Service · B2B SaaS', title:'CallMate AI Data Extractor', kpi:'91.3%',
    kpiLabel:'AI Accuracy Rate', color:'#a855f7', url:'#',
    before:'Manual call log analysis, 5-person team spending 40hrs/week on data extraction, frequent errors.',
    after:'AI-powered automatic call data extraction, 91.3% accuracy, 53% time saving per task.',
    metrics:[{v:'91.3%',l:'AI Accuracy'},{v:'53%',l:'Time Saved'},{v:'210%',l:'Delivery Speed'},{v:'250%',l:'Data Security'}],
    stack:['React','Python','Claude AI','FastAPI','PostgreSQL'],
    pages:6, features:['AI Extraction','Auto Analysis','Dashboard','API Access','Security'],
  },
]

const WORK_SCREENSHOTS = [
  { img:'work1.jpg', title:'Target Elite Classes LMS', cat:'EdTech Platform', color:'#f59e0b' },
  { img:'work2.jpg', title:'AI Analytics Dashboard', cat:'SaaS Product', color:'#a855f7' },
  { img:'work3.jpg', title:'eCommerce Store', cat:'Online Shopping', color:'#10b981' },
  { img:'work4.jpg', title:'Hospital Website', cat:'Healthcare', color:'#ef4444' },
  { img:'work5.jpg', title:'Coaching Institute Portal', cat:'EdTech', color:'#3b82f6' },
  { img:'work6.jpg', title:'Restaurant App', cat:'Food & Beverage', color:'#f97316' },
  { img:'work7.jpg', title:'Corporate Business Site', cat:'B2B Web', color:'#06b6d4' },
  { img:'work8.jpg', title:'Mobile Finance App', cat:'FinTech App', color:'#22c55e' },
  { img:'work9.jpg', title:'Air Cargo Portal', cat:'Logistics', color:'#84cc16' },
  { img:'work10.jpg', title:'Inventory Dashboard', cat:'Enterprise SaaS', color:'#ec4899' },
]

const CEO_IMAGES = ['ceo1.jpg','ceo2.jpg','ceo3.jpg','ceo4.jpg','ceo5.jpg']

const STATS = [
  { num:500000, prefix:'₹', suffix:'+', label:'Revenue Generated', icon:'💰' },
  { num:10, prefix:'', suffix:'+', label:'Live Products', icon:'🚀' },
  { num:700, prefix:'', suffix:'+', label:'Students Served', icon:'👨‍🎓' },
  { num:35, prefix:'', suffix:'+', label:'Industries', icon:'🏭' },
]

const TESTIMONIALS = [
  { name:'sonu sinha', role:'Director, Target Elite Classes', rating:5, text:'Kumar built our entire LMS from scratch in 60 days. The AI tutor feature alone saved us 5 hours of doubt sessions daily. Revenue hit ₹1,35,000. Best investment ever.', loc:'Lakhisarai, BIHAR' },
  { name:'Priya Sharma', role:'Founder, ShopEase', rating:5, text:'eCommerce store went live in 3 weeks. Razorpay integration and inventory management works flawlessly. Sales tripled in first 2 months. Highly recommend ARVIKA Tech.', loc:'Delhi, NCR' },
  { name:'Amit Patel', role:'CTO, HealthSync', rating:5, text:'Hospital website with 24/7 appointment booking reduced no-shows by 43%. Professional work, on-time delivery, full code ownership. Kumar is a genius.', loc:'Mumbai, Maharashtra' },
]

const TECH_LIST = ['React.js','Node.js','PostgreSQL','MongoDB','React Native','Claude AI','GPT-4','Prisma','Cloudinary','Railway','Vercel','Firebase','Stripe','Razorpay','Tailwind CSS','FastAPI']
const CLIENTS = ['🏫 Coaching','🏥 Healthcare','🛒 eCommerce','🏦 Finance','🍕 Restaurant','🏗️ Construction','📚 Publishing','✈️ Air Cargo','🤖 AI Startups','🏠 Real Estate','⚖️ Legal','🎓 EdTech']

/* ─── YT VIDEO ID — YAHAN APNA ID DAALO ─────────────── */
const YT_VIDEO_ID = 'wweNwe1IqiY'

/* ─── COUNTER ──────────────────────────────────────── */
function Counter({ num, prefix='', suffix='' }) {
  const [v,setV]=useState(0); const r=useRef(); const f=useRef(false)
  useEffect(()=>{
    const obs=new IntersectionObserver(([e])=>{ if(e.isIntersecting&&!f.current){ f.current=true; let s=0; const st=Math.ceil(num/80); const t=setInterval(()=>{ s=Math.min(s+st,num); setV(s); if(s>=num)clearInterval(t) },14); obs.disconnect() } },{threshold:0.4})
    if(r.current)obs.observe(r.current); return()=>obs.disconnect()
  },[num])
  return <span ref={r}>{prefix}{v.toLocaleString('en-IN')}{suffix}</span>
}

/* ─── POPUP ENQUIRY FORM ───────────────────────────── */
function EnquiryPopup({ T, dark, onClose }) {
  const [form,setForm]=useState({name:'',phone:'',email:'',service:'',message:''})
  const [sent,setSent]=useState(false); const [loading,setLoading]=useState(false)
  const inp={width:'100%',padding:'10px 13px',background:dark?'rgba(255,255,255,0.06)':'#f8fafc',border:`1.5px solid ${dark?'rgba(255,255,255,0.1)':'#e2e8f0'}`,borderRadius:9,color:T.text,fontFamily:"'Raleway',sans-serif",fontSize:'0.85rem',outline:'none',transition:'all 0.2s',boxSizing:'border-box'}
  const fo=e=>{e.target.style.borderColor='#f59e0b';e.target.style.boxShadow='0 0 0 3px rgba(245,158,11,0.1)'}
  const bl=e=>{e.target.style.borderColor=dark?'rgba(255,255,255,0.1)':'#e2e8f0';e.target.style.boxShadow='none'}
  const submit=async(e)=>{
    e.preventDefault()
    if(!form.name||!form.phone) return toast.error('Name & phone required')
    setLoading(true)
    try { await API.post('/inquiry',form); setSent(true) }
    catch { toast.error('Something went wrong!') }
    setLoading(false)
  }
  return (
    <div style={{ position:'fixed',inset:0,zIndex:9999,display:'flex',alignItems:'center',justifyContent:'center',padding:20 }} onClick={onClose}>
      <div style={{ position:'absolute',inset:0,background:'rgba(0,0,0,0.75)',backdropFilter:'blur(8px)' }}/>
      <div style={{ position:'relative',zIndex:1,background:dark?'#0f1018':'#ffffff',borderRadius:24,width:'100%',maxWidth:520,boxShadow:'0 40px 120px rgba(0,0,0,0.5)',border:`1px solid ${dark?'rgba(245,158,11,0.2)':'rgba(180,83,9,0.12)'}`,overflow:'hidden',animation:'popIn 0.4s cubic-bezier(0.34,1.56,0.64,1) both' }} onClick={e=>e.stopPropagation()}>
        <div style={{ height:4,background:'linear-gradient(90deg,#f59e0b,#ea580c,#a855f7)' }}/>
        <button onClick={onClose} style={{ position:'absolute',top:16,right:16,width:32,height:32,borderRadius:'50%',background:dark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.06)',border:'none',cursor:'pointer',color:T.text2,fontSize:'1rem',display:'flex',alignItems:'center',justifyContent:'center',transition:'all 0.2s' }} onMouseEnter={e=>e.currentTarget.style.background=dark?'rgba(255,255,255,0.15)':'rgba(0,0,0,0.1)'} onMouseLeave={e=>e.currentTarget.style.background=dark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.06)'}>✕</button>
        {sent ? (
          <div style={{ padding:'48px 40px',textAlign:'center' }}>
            <div style={{ fontSize:'4rem',marginBottom:16,animation:'bounceIn 0.6s ease' }}>🎉</div>
            <h3 style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'1.4rem',color:T.gold,marginBottom:10 }}>Request Received!</h3>
            <p style={{ color:T.text2,fontSize:'0.86rem',lineHeight:1.8,marginBottom:24 }}>Kumar Abhinash will contact you personally within <strong style={{ color:T.text }}>2 hours</strong>.</p>
            <button onClick={onClose} style={{ padding:'10px 24px',borderRadius:10,background:'linear-gradient(135deg,#b45309,#ea580c)',color:'#fff',border:'none',cursor:'pointer',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.75rem',letterSpacing:'0.06em' }}>Close ✓</button>
          </div>
        ) : (
          <div style={{ padding:'32px 36px' }}>
            <div style={{ display:'flex',gap:14,alignItems:'center',marginBottom:24 }}>
              <div style={{ width:48,height:48,borderRadius:14,background:'linear-gradient(135deg,#b45309,#ea580c)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.4rem',flexShrink:0,boxShadow:'0 6px 20px rgba(180,83,9,0.3)' }}>💬</div>
              <div>
                <h2 style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'1.1rem',color:T.text,marginBottom:3 }}>Get a Free Quote</h2>
                <p style={{ fontSize:'0.72rem',color:T.text2 }}>CEO responds within 2 hours · 100% confidential</p>
              </div>
            </div>
            <div style={{ display:'flex',gap:8,marginBottom:22,flexWrap:'wrap' }}>
              {['⚡ 2-Week Delivery','💰 Fixed Price','🔒 NDA Available','🇮🇳 Made in India'].map(b=>(
                <span key={b} style={{ padding:'3px 10px',background:dark?'rgba(245,158,11,0.08)':'rgba(180,83,9,0.05)',border:`1px solid ${dark?'rgba(245,158,11,0.18)':'rgba(180,83,9,0.12)'}`,borderRadius:999,fontSize:'0.62rem',color:T.gold,fontWeight:700 }}>{b}</span>
              ))}
            </div>
            <form onSubmit={submit} style={{ display:'flex',flexDirection:'column',gap:11 }}>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10 }}>
                <div>
                  <div style={{ fontSize:'0.6rem',fontWeight:700,color:T.text2,marginBottom:5,letterSpacing:'0.08em',textTransform:'uppercase' }}>Full Name *</div>
                  <input style={inp} placeholder="Your name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required onFocus={fo} onBlur={bl}/>
                </div>
                <div>
                  <div style={{ fontSize:'0.6rem',fontWeight:700,color:T.text2,marginBottom:5,letterSpacing:'0.08em',textTransform:'uppercase' }}>Phone *</div>
                  <input style={inp} type="tel" placeholder="+91 xxxxxxxxxx" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} required onFocus={fo} onBlur={bl}/>
                </div>
              </div>
              <div>
                <div style={{ fontSize:'0.6rem',fontWeight:700,color:T.text2,marginBottom:5,letterSpacing:'0.08em',textTransform:'uppercase' }}>Email</div>
                <input style={inp} type="email" placeholder="your@email.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} onFocus={fo} onBlur={bl}/>
              </div>
              <div>
                <div style={{ fontSize:'0.6rem',fontWeight:700,color:T.text2,marginBottom:5,letterSpacing:'0.08em',textTransform:'uppercase' }}>Service Needed</div>
                <select style={inp} value={form.service} onChange={e=>setForm({...form,service:e.target.value})} onFocus={fo} onBlur={bl}>
                  <option value="">Select a service</option>
                  {['Web Development','Mobile App','AI Integration','SaaS Product','eCommerce','UI/UX Design','Custom Software'].map(s=><option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <div style={{ fontSize:'0.6rem',fontWeight:700,color:T.text2,marginBottom:5,letterSpacing:'0.08em',textTransform:'uppercase' }}>Brief Your Idea</div>
                <textarea style={{ ...inp,minHeight:72,resize:'vertical' }} placeholder="What do you want to build? (optional)" value={form.message} onChange={e=>setForm({...form,message:e.target.value})} onFocus={fo} onBlur={bl}/>
              </div>
              <button type="submit" disabled={loading} style={{ padding:'13px',borderRadius:10,background:loading?'rgba(180,83,9,0.4)':'linear-gradient(135deg,#b45309,#ea580c)',color:'#fff',border:'none',cursor:loading?'not-allowed':'pointer',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.8rem',letterSpacing:'0.06em',boxShadow:'0 6px 20px rgba(180,83,9,0.3)',transition:'all 0.25s',marginTop:4 }} onMouseEnter={e=>{if(!loading)e.currentTarget.style.transform='translateY(-2px)'}} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
                {loading?'⏳ Sending...':'🚀 Send Request → Get Free Quote'}
              </button>
              <div style={{ textAlign:'center',fontSize:'0.66rem',color:T.text3 }}>No spam. No hidden charges. Response guaranteed within 2 hours.</div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── WORKS GALLERY ────────────────────────────────── */
function WorksGallery({ T, dark }) {
  const [active,setActive]=useState(0)
  const [paused,setPaused]=useState(false)
  useEffect(()=>{ if(paused) return; const t=setInterval(()=>setActive(a=>(a+1)%WORK_SCREENSHOTS.length),2800); return()=>clearInterval(t) },[paused])
  const w=WORK_SCREENSHOTS[active]
  return (
    <section id="work" style={{ padding:'100px 0',background:dark?'#0a0b12':'#ffffff',overflow:'hidden',position:'relative' }}>
      <div style={{ position:'absolute',inset:0,backgroundImage:`radial-gradient(circle,${dark?'rgba(255,255,255,0.02)':'rgba(0,0,0,0.03)'} 1px,transparent 1px)`,backgroundSize:'32px 32px',pointerEvents:'none' }}/>
      <div style={{ maxWidth:1200,margin:'0 auto',padding:'0 24px' }}>
        <div style={{ display:'flex',alignItems:'flex-end',justifyContent:'space-between',marginBottom:52,flexWrap:'wrap',gap:16 }}>
          <div>
            <div style={{ display:'inline-block',padding:'5px 14px',background:dark?'rgba(245,158,11,0.08)':'rgba(146,64,14,0.06)',border:`1px solid ${dark?'rgba(245,158,11,0.18)':'rgba(146,64,14,0.14)'}`,borderRadius:999,fontFamily:"'Cinzel',serif",fontSize:'0.58rem',letterSpacing:'0.2em',color:dark?'#fbbf24':'#92400e',fontWeight:700,marginBottom:14 }}>◆ OUR WORK</div>
            <h2 style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'clamp(1.8rem,4vw,2.8rem)',color:dark?'#f1f5f9':'#0a0b12',lineHeight:1.1 }}>10 Products. <span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b,#ea580c)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text' }}>Real Clients.</span></h2>
          </div>
          <Link to="/catalog" style={{ padding:'11px 22px',borderRadius:10,background:'linear-gradient(135deg,#b45309,#ea580c)',color:'#fff',textDecoration:'none',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.74rem',letterSpacing:'0.06em',boxShadow:'0 6px 20px rgba(180,83,9,0.3)',transition:'all 0.25s',flexShrink:0 }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>View Full Catalog →</Link>
        </div>
        <div style={{ display:'grid',gridTemplateColumns:'1fr 380px',gap:24,alignItems:'start' }} className="works-main">
          <div style={{ position:'relative',borderRadius:24,overflow:'hidden',background:dark?'#14151f':'#f0f2f8',aspectRatio:'16/10',boxShadow:dark?`0 40px 80px rgba(0,0,0,0.6)`:`0 40px 80px ${w.color}15`,border:`2px solid ${w.color}30`,transition:'border-color 0.5s,box-shadow 0.5s' }} onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}>
            <div style={{ position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',background:`linear-gradient(135deg,${w.color}18,${w.color}06)` }}>
              <div style={{ fontSize:'4rem',marginBottom:16,filter:`drop-shadow(0 8px 24px ${w.color}40)` }}>🖥️</div>
              <div style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'1.1rem',color:dark?'#f1f5f9':'#0a0b12',marginBottom:6 }}>{w.title}</div>
              <div style={{ fontSize:'0.72rem',color:w.color,fontWeight:700,letterSpacing:'0.08em',textTransform:'uppercase' }}>{w.cat}</div>
              <div style={{ fontSize:'0.65rem',color:dark?'rgba(255,255,255,0.3)':'rgba(0,0,0,0.3)',marginTop:10 }}>Place {w.img} in /public/works/</div>
            </div>
            <img src={`/works/${w.img}`} alt={w.title} style={{ position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',display:'block',transition:'opacity 0.4s' }} onError={e=>e.target.style.opacity=0} onLoad={e=>e.target.style.opacity=1}/>
            <div style={{ position:'absolute',bottom:0,left:0,right:0,height:'50%',background:`linear-gradient(to top,${dark?'rgba(10,11,18,0.95)':'rgba(255,255,255,0.95)'} 0%,transparent 100%)`,pointerEvents:'none' }}/>
            <div style={{ position:'absolute',bottom:0,left:0,right:0,padding:'24px 28px' }}>
              <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                <span style={{ padding:'4px 12px',background:w.color,borderRadius:999,fontSize:'0.6rem',color:'#fff',fontWeight:900,letterSpacing:'0.1em',boxShadow:`0 4px 12px ${w.color}55` }}>{w.cat}</span>
                {!paused && <span style={{ fontSize:'0.6rem',color:dark?'rgba(255,255,255,0.4)':'rgba(0,0,0,0.4)' }}>Auto-playing</span>}
                {paused && <span style={{ fontSize:'0.6rem',color:dark?'rgba(255,255,255,0.4)':'rgba(0,0,0,0.4)' }}>Paused on hover</span>}
              </div>
              <div style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'1.3rem',color:dark?'#f1f5f9':'#0a0b12',marginTop:8,lineHeight:1.2 }}>{w.title}</div>
            </div>
            <div style={{ position:'absolute',top:0,left:0,right:0,height:3,background:'rgba(255,255,255,0.1)' }}>
              {!paused && <div key={active} style={{ height:'100%',background:w.color,animation:'progressBar 2.8s linear forwards' }}/>}
            </div>
          </div>
          <div style={{ display:'flex',flexDirection:'column',gap:8,maxHeight:480,overflowY:'auto' }}>
            {WORK_SCREENSHOTS.map((ws,i)=>(
              <div key={i} onClick={()=>{setActive(i);setPaused(true)}}
                style={{ display:'flex',gap:12,alignItems:'center',padding:'12px 14px',borderRadius:14,border:`1.5px solid ${i===active?ws.color+'55':dark?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.07)'}`,background:i===active?(dark?`${ws.color}12`:`${ws.color}08`):dark?'rgba(255,255,255,0.02)':'rgba(0,0,0,0.02)',cursor:'pointer',transition:'all 0.25s',transform:i===active?'translateX(4px)':'translateX(0)' }}
                onMouseEnter={e=>{ if(i!==active){ e.currentTarget.style.borderColor=`${ws.color}35`; e.currentTarget.style.transform='translateX(4px)' }}}
                onMouseLeave={e=>{ if(i!==active){ e.currentTarget.style.borderColor=dark?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.07)'; e.currentTarget.style.transform='translateX(0)' }}}>
                <div style={{ width:52,height:40,borderRadius:8,overflow:'hidden',background:`linear-gradient(135deg,${ws.color}20,${ws.color}08)`,flexShrink:0,border:`1px solid ${ws.color}25`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.2rem',position:'relative' }}>
                  <img src={`/works/${ws.img}`} alt={ws.title} style={{ position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover' }} onError={e=>e.target.style.display='none'}/>🖥️
                </div>
                <div style={{ flex:1,minWidth:0 }}>
                  <div style={{ fontSize:'0.72rem',fontWeight:700,color:i===active?ws.color:(dark?'#f1f5f9':'#0a0b12'),fontFamily:"'Cinzel',serif",lineHeight:1.3,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis' }}>{ws.title}</div>
                  <div style={{ fontSize:'0.6rem',color:dark?'rgba(255,255,255,0.4)':'rgba(0,0,0,0.4)',marginTop:2 }}>{ws.cat}</div>
                </div>
                {i===active && <div style={{ width:6,height:6,borderRadius:'50%',background:ws.color,flexShrink:0,boxShadow:`0 0 8px ${ws.color}` }}/>}
              </div>
            ))}
          </div>
        </div>
        <div style={{ display:'flex',gap:8,justifyContent:'center',marginTop:24 }}>
          {WORK_SCREENSHOTS.map((_,i)=>(
            <button key={i} onClick={()=>{setActive(i);setPaused(true)}} style={{ width:i===active?24:8,height:8,borderRadius:4,background:i===active?WORK_SCREENSHOTS[i].color:'rgba(100,116,139,0.3)',border:'none',cursor:'pointer',transition:'all 0.3s' }}/>
          ))}
        </div>
      </div>
      <style>{`@keyframes progressBar { from{width:0} to{width:100%} }`}</style>
    </section>
  )
}

/* ─── CEO SLIDER ───────────────────────────────────── */
function CEOSlider({ T, dark }) {
  const [idx,setIdx]=useState(0); const [dir,setDir]=useState(1)
  const go=useCallback((d)=>{ setDir(d); setIdx(i=>(i+d+CEO_IMAGES.length)%CEO_IMAGES.length) },[])
  useEffect(()=>{ const t=setInterval(()=>go(1),4000); return()=>clearInterval(t) },[go])
  const img=CEO_IMAGES[idx]
  return (
    <div style={{ position:'relative',width:'100%',maxWidth:440,margin:'0 auto' }}>
      <div style={{ position:'absolute',top:20,left:20,right:-20,bottom:-20,borderRadius:28,background:dark?'rgba(245,158,11,0.05)':'rgba(180,83,9,0.04)',border:`1px solid ${dark?'rgba(245,158,11,0.1)':'rgba(180,83,9,0.08)'}` }}/>
      <div style={{ position:'relative',borderRadius:24,overflow:'hidden',border:`2px solid ${dark?'rgba(245,158,11,0.25)':'rgba(180,83,9,0.15)'}`,background:dark?'#14151f':'#f0f2f8',aspectRatio:'4/5',boxShadow:dark?'0 40px 80px rgba(0,0,0,0.5)':'0 40px 80px rgba(0,0,0,0.1)' }}>
        <div style={{ position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',background:'linear-gradient(135deg,rgba(234,88,12,0.12),rgba(10,11,18,0.5))' }}>
          <div style={{ fontSize:'6rem',marginBottom:16 }}>👨‍💻</div>
          <div style={{ fontFamily:"'Cinzel',serif",fontWeight:900,color:dark?'#fbbf24':'#92400e',fontSize:'1rem' }}>Kumar Abhinash</div>
          <div style={{ fontSize:'0.7rem',color:dark?'rgba(255,255,255,0.4)':'rgba(0,0,0,0.4)',marginTop:6 }}>Add {img} in /public/ceo/</div>
        </div>
        <img key={idx} src={`/ceo/${img}`} alt={`Kumar Abhinash ${idx+1}`}
          style={{ position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',objectPosition:'top',animation:`${dir>0?'slideInRight':'slideInLeft'} 0.5s cubic-bezier(0.4,0,0.2,1) both` }}
          onError={e=>e.target.style.display='none'} onLoad={e=>e.target.style.display='block'}/>
        <div style={{ position:'absolute',bottom:0,left:0,right:0,height:'45%',background:`linear-gradient(to top,${dark?'rgba(10,11,18,0.95)':'rgba(255,255,255,0.96)'} 0%,transparent 100%)`,pointerEvents:'none' }}/>
        <div style={{ position:'absolute',bottom:0,left:0,right:0,padding:'20px 22px' }}>
          <div style={{ fontFamily:"'Cinzel',serif",fontWeight:900,color:dark?'#fbbf24':'#92400e',fontSize:'0.92rem' }}>Kumar Abhinash</div>
          <div style={{ fontSize:'0.62rem',color:dark?'rgba(255,255,255,0.5)':'rgba(0,0,0,0.5)',letterSpacing:'0.08em',textTransform:'uppercase',marginTop:3 }}>Founder & CEO — ARVIKA Tech</div>
        </div>
        <div style={{ position:'absolute',top:0,left:0,right:0,height:3,background:'linear-gradient(90deg,#f59e0b,#ea580c)' }}/>
        {[[-1,'←',{left:12}],[1,'→',{right:12}]].map(([d,icon,pos])=>(
          <button key={d} onClick={()=>go(d)} style={{ position:'absolute',top:'50%',transform:'translateY(-50%)',...pos,width:36,height:36,borderRadius:'50%',background:'rgba(0,0,0,0.55)',backdropFilter:'blur(8px)',border:'1px solid rgba(255,255,255,0.15)',color:'#fff',cursor:'pointer',fontSize:'0.9rem',display:'flex',alignItems:'center',justifyContent:'center',transition:'all 0.2s' }} onMouseEnter={e=>e.currentTarget.style.background='rgba(245,158,11,0.8)'} onMouseLeave={e=>e.currentTarget.style.background='rgba(0,0,0,0.55)'}>{icon}</button>
        ))}
      </div>
      <div style={{ display:'flex',gap:6,justifyContent:'center',marginTop:16 }}>
        {CEO_IMAGES.map((_,i)=>(
          <button key={i} onClick={()=>{setDir(i>idx?1:-1);setIdx(i)}} style={{ width:i===idx?20:7,height:7,borderRadius:4,background:i===idx?(dark?'#fbbf24':'#92400e'):'rgba(100,116,139,0.3)',border:'none',cursor:'pointer',transition:'all 0.3s' }}/>
        ))}
      </div>
    </div>
  )
}

/* ─── VIDEO SHOWCASE ───────────────────────────────────── */
function VideoShowcase({ T, dark }) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const videoRef = useRef()
  const VIDEOS = [
    { src:'/videos/demo1.mp4', poster:'/videos/demo1-thumb.jpg', title:'ARVIKA Tech — Product Demo', sub:'See how we build world-class digital products', tag:'Product Demo', color:'#f59e0b' },
    { src:'/videos/demo2.mp4', poster:'/videos/demo2-thumb.jpg', title:'Target Elite LMS — Live Product', sub:'AI-powered EdTech platform generating real revenue', tag:'Live Case Study', color:'#a855f7' },
  ]
  const v = VIDEOS[active]
  const handlePlay = () => { if(videoRef.current){ if(playing){videoRef.current.pause();setPlaying(false)}else{videoRef.current.play();setPlaying(true)} } }
  useEffect(()=>{ if(videoRef.current){videoRef.current.pause();setPlaying(false);videoRef.current.load()} },[active])
  return (
    <section style={{ padding:'100px 0', background:dark?'linear-gradient(180deg,#0a0b12 0%,#0f1018 100%)':'linear-gradient(180deg,#f8f9fc 0%,#ffffff 100%)', position:'relative', overflow:'hidden', borderTop:`1px solid ${T.border}` }}>
      <div style={{ position:'absolute', top:'30%', left:'50%', transform:'translate(-50%,-50%)', width:700, height:400, borderRadius:'50%', background:dark?'radial-gradient(circle,rgba(245,158,11,0.07) 0%,transparent 65%)':'radial-gradient(circle,rgba(253,230,138,0.35) 0%,transparent 65%)', pointerEvents:'none' }}/>
      <div style={{ maxWidth:1200, margin:'0 auto', padding:'0 24px' }}>
        <div style={{ textAlign:'center', marginBottom:52 }}>
          <div style={{ display:'inline-block', padding:'5px 14px', background:T.goldBg, border:`1px solid ${T.goldBorder}`, borderRadius:999, fontFamily:"'Cinzel',serif", fontSize:'0.58rem', letterSpacing:'0.2em', color:T.gold, fontWeight:700, marginBottom:14 }}>◆ SEE US IN ACTION</div>
          <h2 style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'clamp(1.8rem,4vw,2.8rem)', color:T.text, lineHeight:1.1, marginBottom:10 }}>Watch What We <span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b,#ea580c)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text' }}>Build.</span></h2>
          <p style={{ color:T.text2, fontSize:'0.9rem', maxWidth:480, margin:'0 auto' }}>Real product demos. See the quality, speed and innovation that ARVIKA Tech delivers.</p>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 300px', gap:24, alignItems:'start' }} className="video-g">
          <div style={{ position:'relative', borderRadius:24, overflow:'hidden', background:'#000', boxShadow:dark?`0 40px 80px rgba(0,0,0,0.7), 0 0 0 1px ${v.color}30`:`0 40px 80px rgba(0,0,0,0.12), 0 0 0 1px ${v.color}25`, aspectRatio:'16/9', transition:'box-shadow 0.5s' }}>
            <video ref={videoRef} src={v.src} poster={v.poster} style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>{ setPlaying(false); setActive(a=>(a+1)%VIDEOS.length) }} playsInline/>
            {!playing && (
              <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,0.35)', backdropFilter:'blur(2px)', cursor:'pointer', transition:'all 0.3s' }} onClick={handlePlay} onMouseEnter={e=>e.currentTarget.style.background='rgba(0,0,0,0.2)'} onMouseLeave={e=>e.currentTarget.style.background='rgba(0,0,0,0.35)'}>
                <div style={{ width:80, height:80, borderRadius:'50%', background:`linear-gradient(135deg,${v.color},${v.color}aa)`, display:'flex', alignItems:'center', justifyContent:'center', boxShadow:`0 8px 32px ${v.color}60`, transition:'all 0.3s', animation:'pulsePl 2s ease-in-out infinite' }}>
                  <div style={{ width:0, height:0, borderTop:'16px solid transparent', borderBottom:'16px solid transparent', borderLeft:'26px solid #fff', marginLeft:5 }}/>
                </div>
              </div>
            )}
            {playing && (
              <div style={{ position:'absolute', bottom:16, right:16, cursor:'pointer', opacity:0, transition:'opacity 0.3s' }} className="video-pause-btn" onClick={handlePlay}>
                <div style={{ width:40, height:40, borderRadius:'50%', background:'rgba(0,0,0,0.6)', backdropFilter:'blur(8px)', display:'flex', alignItems:'center', justifyContent:'center', gap:4 }}>
                  {[0,1].map(i=><div key={i} style={{ width:4, height:16, background:'#fff', borderRadius:2 }}/>)}
                </div>
              </div>
            )}
            <div style={{ position:'absolute', top:0, left:0, right:0, height:3, background:`linear-gradient(90deg,${v.color},${v.color}80)` }}/>
            <div style={{ position:'absolute', bottom:0, left:0, right:0, padding:'60px 24px 20px', background:'linear-gradient(to top,rgba(0,0,0,0.85) 0%,transparent 100%)', pointerEvents:'none' }}>
              <span style={{ padding:'4px 12px', background:v.color, borderRadius:999, fontSize:'0.6rem', color:'#fff', fontWeight:900, letterSpacing:'0.1em', boxShadow:`0 4px 12px ${v.color}55` }}>{v.tag}</span>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.15rem', color:'#fff', marginTop:8, lineHeight:1.2 }}>{v.title}</div>
              <div style={{ fontSize:'0.72rem', color:'rgba(255,255,255,0.65)', marginTop:4 }}>{v.sub}</div>
            </div>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <div style={{ fontSize:'0.65rem', fontWeight:700, color:T.text2, letterSpacing:'0.12em', textTransform:'uppercase', marginBottom:4, fontFamily:"'Cinzel',serif" }}>SELECT VIDEO</div>
            {VIDEOS.map((vid, i) => (
              <div key={i} onClick={()=>setActive(i)} style={{ borderRadius:16, overflow:'hidden', border:`2px solid ${i===active?vid.color+'60':T.border}`, cursor:'pointer', transition:'all 0.3s', transform:i===active?'translateX(4px)':'translateX(0)', background:i===active?(dark?`${vid.color}10`:`${vid.color}06`):T.card }}>
                <div style={{ position:'relative', aspectRatio:'16/9', background:`linear-gradient(135deg,${vid.color}18,${vid.color}06)`, display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden' }}>
                  <img src={vid.poster} alt={vid.title} style={{ position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover' }} onError={e=>e.target.style.display='none'}/>
                  <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.2)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <div style={{ width:36, height:36, borderRadius:'50%', background:i===active?vid.color:'rgba(255,255,255,0.25)', display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.3s', boxShadow:i===active?`0 4px 16px ${vid.color}60`:'none' }}>
                      {i===active && playing ? <div style={{ display:'flex', gap:3 }}>{[0,1].map(j=><div key={j} style={{ width:3,height:12,background:'#fff',borderRadius:2 }}/>)}</div>
                        : <div style={{ width:0, height:0, borderTop:'8px solid transparent', borderBottom:'8px solid transparent', borderLeft:'13px solid #fff', marginLeft:2 }}/>}
                    </div>
                  </div>
                  {i===active && <div style={{ position:'absolute', top:0, left:0, right:0, height:3, background:`linear-gradient(90deg,${vid.color},${vid.color}80)` }}/>}
                </div>
                <div style={{ padding:'12px 14px' }}>
                  <div style={{ fontSize:'0.62rem', color:vid.color, fontWeight:700, letterSpacing:'0.08em', marginBottom:4 }}>{vid.tag}</div>
                  <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.8rem', color:T.text, lineHeight:1.3 }}>{vid.title}</div>
                </div>
              </div>
            ))}
            <div style={{ padding:'14px', borderRadius:12, background:T.bg3, border:`1px dashed ${T.border}`, marginTop:4 }}>
              <div style={{ fontSize:'0.68rem', color:T.text2, lineHeight:1.7 }}>
                📁 <strong style={{ color:T.text }}>Add videos:</strong><br/>
                <code style={{ fontSize:'0.62rem', color:T.gold }}>public/videos/demo1.mp4</code><br/>
                <code style={{ fontSize:'0.62rem', color:T.gold }}>public/videos/demo2.mp4</code>
              </div>
            </div>
          </div>
        </div>
      </div>
      <style>{`@keyframes pulsePl{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}} .video-pause-btn{opacity:0!important} div:hover>.video-pause-btn{opacity:1!important}`}</style>
    </section>
  )
}

/* ─── MAIN ─────────────────────────────────────────── */
export default function Home() {
  const { dark } = useTheme()
  const [form,setForm]=useState({name:'',email:'',phone:'',service:'',budget:'',message:''})
  const [loading,setLoading]=useState(false)
  const [caseIdx,setCaseIdx]=useState(0)
  const [testIdx,setTestIdx]=useState(0)
  const [offerVisible,setOfferVisible]=useState(true)
  const [showPopup,setShowPopup]=useState(false)
  const techRef=useRef(); const clientRef=useRef()

  useEffect(()=>{ const t=setTimeout(()=>setShowPopup(true),3000); return()=>clearTimeout(t) },[])
  useEffect(()=>{ const t=setInterval(()=>setTestIdx(i=>(i+1)%TESTIMONIALS.length),5000); return()=>clearInterval(t) },[])
  useEffect(()=>{
    [{ r:techRef,s:0.55 },{ r:clientRef,s:0.4 }].forEach(({ r,s })=>{
      const el=r.current; if(!el) return
      let x=0; const loop=()=>{ x-=s; if(x<-el.scrollWidth/2) x=0; el.style.transform=`translateX(${x}px)`; raf=requestAnimationFrame(loop) }
      let raf=requestAnimationFrame(loop)
    })
  },[])

  const submitContact=async(e)=>{
    e.preventDefault()
    if(!form.name||!form.email||!form.phone||!form.message) return toast.error('Fill all required fields')
    setLoading(true)
    try { await API.post('/inquiry',form); toast.success('✅ Request received! Kumar will respond in 2 hours.'); setForm({name:'',email:'',phone:'',service:'',budget:'',message:''}) }
    catch { toast.error('Something went wrong. Try WhatsApp!') }
    setLoading(false)
  }

  const T={
    bg:dark?'#0a0b12':'#ffffff', bg2:dark?'#0f1018':'#f8f9fc', bg3:dark?'#14151f':'#f0f2f8',
    card:dark?'rgba(255,255,255,0.04)':'rgba(0,0,0,0.025)',
    border:dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.08)',
    text:dark?'#f1f5f9':'#0a0b12', text2:dark?'#94a3b8':'#475569', text3:dark?'rgba(255,255,255,0.2)':'rgba(0,0,0,0.25)',
    gold:dark?'#fbbf24':'#92400e',
    goldBg:dark?'rgba(251,191,36,0.08)':'rgba(146,64,14,0.06)',
    goldBorder:dark?'rgba(251,191,36,0.18)':'rgba(146,64,14,0.14)',
  }

  const inp={width:'100%',padding:'12px 14px',background:T.card,border:`1.5px solid ${T.border}`,borderRadius:10,color:T.text,fontFamily:"'Raleway',sans-serif",fontSize:'0.88rem',outline:'none',transition:'all 0.2s',boxSizing:'border-box'}
  const fo=e=>{ e.target.style.borderColor='#f59e0b'; e.target.style.boxShadow='0 0 0 3px rgba(245,158,11,0.1)' }
  const bl=e=>{ e.target.style.borderColor=T.border; e.target.style.boxShadow='none' }
  const cs=CASE_STUDIES[caseIdx]

  return (
    <div style={{ background:T.bg,color:T.text,fontFamily:"'Raleway',sans-serif" }}>
      <Navbar />

      {showPopup && <EnquiryPopup T={T} dark={dark} onClose={()=>setShowPopup(false)} />}

      {/* ━━━ FLOATING WHATSAPP ━━━ */}
      <a href="https://wa.me/917250632523?text=Hi%20Kumar!%20I%20want%20to%20discuss%20a%20project." target="_blank" rel="noreferrer"
        style={{ position:'fixed',bottom:28,right:28,width:58,height:58,borderRadius:'50%',background:'#22c55e',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.7rem',textDecoration:'none',zIndex:998,boxShadow:'0 6px 24px rgba(34,197,94,0.45)',animation:'waPulse 2.5s infinite' }}>
        💬
      </a>

      {/* ━━━ OFFER BAR ━━━ */}
      {offerVisible && (
        <div style={{ background:'linear-gradient(135deg,#b45309,#ea580c)',padding:'10px 24px',marginTop:60,position:'relative' }}>
          <div style={{ maxWidth:1200,margin:'0 auto',display:'flex',alignItems:'center',justifyContent:'center',gap:18,flexWrap:'wrap' }}>
            <span style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.72rem',color:'#fff',letterSpacing:'0.08em' }}>🎉 LIMITED TIME</span>
            <span style={{ color:'rgba(255,255,255,0.8)',fontSize:'0.8rem' }}>Professional Website in 2 weeks — Guaranteed!</span>
            <span style={{ padding:'3px 12px',background:'rgba(255,255,255,0.2)',borderRadius:999,fontSize:'0.7rem',color:'#fff',fontWeight:700 }}>Up to 49% OFF All Packages</span>
            <Link to="/catalog" style={{ padding:'5px 16px',background:'#fff',borderRadius:999,fontSize:'0.68rem',color:'#b45309',fontWeight:900,textDecoration:'none',fontFamily:"'Cinzel',serif",letterSpacing:'0.04em' }}>Claim Offer →</Link>
            <button onClick={()=>setOfferVisible(false)} style={{ background:'none',border:'none',color:'rgba(255,255,255,0.7)',cursor:'pointer',fontSize:'1rem',position:'absolute',right:16,top:'50%',transform:'translateY(-50%)' }}>✕</button>
          </div>
        </div>
      )}

      {/* ━━━ HERO — YOUTUBE BACKGROUND ━━━ */}
      <section  style={{ minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:dark?'radial-gradient(ellipse 100% 80% at 50% -10%,rgba(245,158,11,0.14) 0%,transparent 55%),#0a0b12':'radial-gradient(ellipse 100% 80% at 50% -10%,rgba(254,243,199,0.8) 0%,transparent 60%),#ffffff',position:'relative',overflow:'hidden',padding:'80px 24px 60px' }}>

        {/* ── YOUTUBE IFRAME BACKGROUND ── */}
        {YT_VIDEO_ID !== 'YAHAN_APNA_VIDEO_ID' && (
          <div style={{ position:'absolute',inset:0,zIndex:0,overflow:'hidden',pointerEvents:'none' }}>
            <iframe
              src={`https://www.youtube.com/embed/${YT_VIDEO_ID}?autoplay=1&mute=1&loop=1&playlist=${YT_VIDEO_ID}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&disablekb=1`}
              style={{ position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',width:'177.78vh',height:'56.25vw',minWidth:'100%',minHeight:'100%',border:'none',opacity:0.4 }}
              allow="autoplay; encrypted-media"
            />
            <div style={{ position:'absolute',inset:0,background:dark?'rgba(10,11,18,0.72)':'rgba(255,255,255,0.55)' }}/>
          </div>
        )}

        {/* Dot grid */}
        <div style={{ position:'absolute',inset:0,zIndex:1,backgroundImage:`radial-gradient(circle,${dark?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.04)'} 1px,transparent 1px)`,backgroundSize:'32px 32px',pointerEvents:'none' }}/>
        {/* Blobs */}
        <div style={{ position:'absolute',top:'12%',right:'4%',width:480,height:480,borderRadius:'50%',background:dark?'radial-gradient(circle,rgba(245,158,11,0.07) 0%,transparent 65%)':'radial-gradient(circle,rgba(253,230,138,0.4) 0%,transparent 65%)',pointerEvents:'none',animation:'blob1 8s ease-in-out infinite',zIndex:1 }}/>
        <div style={{ position:'absolute',bottom:'10%',left:'3%',width:360,height:360,borderRadius:'50%',background:dark?'radial-gradient(circle,rgba(168,85,247,0.06) 0%,transparent 65%)':'radial-gradient(circle,rgba(233,213,255,0.5) 0%,transparent 65%)',pointerEvents:'none',animation:'blob2 10s ease-in-out infinite 2s',zIndex:1 }}/>

        {/* Main content */}
        <div style={{ maxWidth:1200,width:'100%',display:'grid',gridTemplateColumns:'1fr 1fr',gap:64,alignItems:'center',position:'relative',zIndex:2 }} className="hero-g">
          <div style={{ animation:'fadeUp 0.8s ease both' }}>
            <div style={{ display:'inline-flex',alignItems:'center',gap:8,padding:'6px 16px',background:T.goldBg,border:`1px solid ${T.goldBorder}`,borderRadius:999,marginBottom:24 }}>
              <span style={{ width:7,height:7,borderRadius:'50%',background:'#22c55e',boxShadow:'0 0 8px #22c55e',animation:'blk 1.5s infinite',flexShrink:0 }}/>
              <span style={{ fontFamily:"'Cinzel',serif",fontSize:'0.58rem',letterSpacing:'0.22em',color:T.gold,fontWeight:700 }}>INDIA'S NEXT-GEN SOFTWARE STARTUP · EST. 2026</span>
            </div>
            <h1 style={{ fontFamily:"'Cinzel',serif",fontWeight:900,lineHeight:1.05,marginBottom:18,color:T.text,fontSize:'clamp(2.2rem,5.5vw,4rem)' }}>
              We Build<br/>
              <span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b 0%,#ea580c 50%,#dc2626 100%)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text' }}>Digital India.</span>
            </h1>
            <blockquote style={{ margin:'0 0 22px',padding:'12px 18px',borderLeft:`3px solid #f59e0b`,background:T.goldBg,borderRadius:'0 10px 10px 0' }}>
              <div style={{ fontFamily:"'Cinzel',serif",fontSize:'0.76rem',color:T.gold,fontStyle:'italic',marginBottom:4 }}>"Karmanye Vadhikaraste Ma Phaleshu Kadachana"</div>
              <div style={{ fontSize:'0.66rem',color:T.text2 }}>Work with dedication, let the impact speak. — Bhagavad Gita 2.47</div>
            </blockquote>
            <p style={{ fontSize:'1rem',color:T.text2,lineHeight:1.85,marginBottom:32,maxWidth:480 }}>ARVIKA Tech delivers world-class web, mobile & AI solutions — built in India, trusted globally.</p>
            <div style={{ display:'flex',gap:12,flexWrap:'wrap',marginBottom:40 }}>
              <button onClick={()=>setShowPopup(true)} style={{ padding:'14px 28px',borderRadius:10,background:'linear-gradient(135deg,#b45309,#ea580c)',color:'#fff',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.78rem',letterSpacing:'0.06em',border:'none',cursor:'pointer',boxShadow:'0 8px 24px rgba(180,83,9,0.35)',transition:'all 0.25s' }} onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-3px)';e.currentTarget.style.boxShadow='0 14px 36px rgba(180,83,9,0.45)'}} onMouseLeave={e=>{e.currentTarget.style.transform='translateY(0)';e.currentTarget.style.boxShadow='0 8px 24px rgba(180,83,9,0.35)'}}>Get Free Quote →</button>
              <Link to="/catalog" style={{ padding:'13px 26px',borderRadius:10,background:T.goldBg,border:`1.5px solid ${T.goldBorder}`,color:T.gold,fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.78rem',letterSpacing:'0.06em',textDecoration:'none',transition:'all 0.25s',display:'flex',alignItems:'center',gap:6 }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>📋 View Catalog</Link>
              <a href="https://wa.me/917250632523" target="_blank" rel="noreferrer" style={{ padding:'13px 20px',borderRadius:10,background:'rgba(34,197,94,0.1)',border:'1.5px solid rgba(34,197,94,0.25)',color:'#22c55e',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.78rem',letterSpacing:'0.06em',textDecoration:'none',transition:'all 0.25s',display:'flex',alignItems:'center',gap:6 }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>💬 WhatsApp</a>
            </div>
            <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12 }}>
              {STATS.map((s,i)=>(
                <div key={i} style={{ padding:'16px 10px',borderRadius:14,background:T.card,border:`1px solid ${T.border}`,textAlign:'center',transition:'all 0.25s' }} onMouseEnter={e=>{e.currentTarget.style.borderColor='rgba(245,158,11,0.35)';e.currentTarget.style.transform='translateY(-3px)'}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.transform='translateY(0)'}}>
                  <div style={{ fontSize:'1.3rem',marginBottom:5 }}>{s.icon}</div>
                  <div style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'1.2rem',color:T.gold,lineHeight:1,marginBottom:4 }}><Counter num={s.num} prefix={s.prefix} suffix={s.suffix}/></div>
                  <div style={{ fontSize:'0.56rem',color:T.text2,fontWeight:700,letterSpacing:'0.08em',textTransform:'uppercase' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* CEO card */}
          <div className="hero-r" style={{ display:'flex',justifyContent:'center' }}>
            <div style={{ position:'relative',width:'100%',maxWidth:320 }}>
              <div style={{ position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',width:380,height:380,borderRadius:'50%',border:`1px solid ${dark?'rgba(245,158,11,0.07)':'rgba(180,83,9,0.06)'}`,animation:'slowSpin 40s linear infinite',pointerEvents:'none' }}/>
              <div style={{ background:T.card,backdropFilter:'blur(24px)',border:`1px solid ${T.border}`,borderRadius:24,padding:28,textAlign:'center',position:'relative',zIndex:2,boxShadow:dark?'0 32px 80px rgba(0,0,0,0.6)':'0 32px 80px rgba(0,0,0,0.1)',animation:'floatY 5s ease-in-out infinite' }}>
                <div style={{ position:'absolute',top:0,left:28,right:28,height:2,background:'linear-gradient(90deg,transparent,#f59e0b 40%,#ea580c 60%,transparent)',borderRadius:1 }}/>
                <div style={{ position:'relative',display:'inline-block',marginBottom:14 }}>
                  <div style={{ width:96,height:96,borderRadius:'50%',overflow:'hidden',border:`3px solid ${dark?'rgba(245,158,11,0.35)':'rgba(180,83,9,0.2)'}`,margin:'0 auto',background:'linear-gradient(135deg,#ea580c,#0a0b12)' }}>
                    <img src="/ceo.png" alt="Kumar Abhinash" style={{ width:'100%',height:'100%',objectFit:'cover' }} onError={e=>{ e.target.style.display='none'; e.target.parentNode.innerHTML='<span style="font-size:2.4rem;display:flex;align-items:center;justify-content:center;height:100%">👨‍💻</span>' }}/>
                  </div>
                  <div style={{ position:'absolute',bottom:3,right:0,width:18,height:18,borderRadius:'50%',background:'#22c55e',border:`2.5px solid ${T.bg}`,boxShadow:'0 0 10px #22c55e' }}/>
                </div>
                <div style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'1rem',color:T.gold,marginBottom:2 }}>Kumar Abhinash</div>
                <div style={{ fontSize:'0.6rem',color:'#ea580c',fontWeight:700,letterSpacing:'0.14em',marginBottom:12,textTransform:'uppercase' }}>Founder & CEO</div>
                <div style={{ display:'flex',gap:5,justifyContent:'center',marginBottom:12 }}>
                  {['Full Stack','AI','Architect'].map(s=><span key={s} style={{ padding:'2px 8px',background:T.goldBg,border:`1px solid ${T.goldBorder}`,borderRadius:999,fontSize:'0.56rem',color:T.gold,fontWeight:700 }}>{s}</span>)}
                </div>
                <p style={{ fontSize:'0.72rem',color:T.text2,lineHeight:1.7,fontStyle:'italic',marginBottom:14 }}>"Built ₹1,35,000 revenue solo. Now scaling ARVIKA Tech globally."</p>
                <button onClick={()=>setShowPopup(true)} style={{ width:'100%',padding:'10px',borderRadius:9,background:'linear-gradient(135deg,#b45309,#ea580c)',color:'#fff',border:'none',cursor:'pointer',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.7rem',letterSpacing:'0.05em',boxShadow:'0 4px 14px rgba(180,83,9,0.3)',transition:'all 0.2s' }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>Hire Me →</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ TECH MARQUEE ━━━ */}
      <div style={{ borderTop:`1px solid ${T.border}`,borderBottom:`1px solid ${T.border}`,padding:'14px 0',overflow:'hidden',background:T.bg2 }}>
        <div ref={techRef} style={{ display:'flex',gap:36,whiteSpace:'nowrap',willChange:'transform' }}>
          {[...TECH_LIST,...TECH_LIST,...TECH_LIST].map((t,i)=><span key={i} style={{ fontFamily:"'Cinzel',serif",fontSize:'0.64rem',fontWeight:700,letterSpacing:'0.12em',color:T.text2,textTransform:'uppercase',flexShrink:0 }}>◆ {t}</span>)}
        </div>
      </div>

      {/* ━━━ PROMO CARDS ━━━ */}
      <section style={{ padding:'40px 24px',background:dark?'linear-gradient(135deg,rgba(245,158,11,0.1),rgba(234,88,12,0.06))':'linear-gradient(135deg,rgba(254,243,199,0.8),rgba(255,237,213,0.6))',borderBottom:`1px solid ${T.border}` }}>
        <div style={{ maxWidth:1200,margin:'0 auto',display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:16 }} className="promo-g">
          {[
            { icon:'⚡',title:'Website in 2 Weeks',sub:'Fixed price. Guaranteed delivery. No excuses.',clr:'#f59e0b',cta:'See All Products →',href:'/catalog' },
            { icon:'🤖',title:'Free AI Chatbot',sub:'Add Claude AI chatbot FREE with Professional & Enterprise plans.',clr:'#a855f7',cta:'View Packages →',href:'/catalog#packages' },
            { icon:'🎁',title:'49% OFF This Month',sub:'Starter website from just ₹8,999! Limited spots.',clr:'#ef4444',cta:'Grab Offer →',href:'/catalog' },
          ].map(({ icon,title,sub,clr,cta,href })=>(
            <div key={title} style={{ padding:'20px 22px',borderRadius:16,background:T.card,border:`1.5px solid ${clr}25`,display:'flex',gap:16,alignItems:'flex-start',transition:'all 0.25s' }} onMouseEnter={e=>{e.currentTarget.style.borderColor=`${clr}55`;e.currentTarget.style.transform='translateY(-3px)'}} onMouseLeave={e=>{e.currentTarget.style.borderColor=`${clr}25`;e.currentTarget.style.transform='translateY(0)'}}>
              <div style={{ width:46,height:46,borderRadius:12,background:`${clr}15`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.5rem',flexShrink:0,border:`1px solid ${clr}25` }}>{icon}</div>
              <div>
                <div style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'0.88rem',color:T.text,marginBottom:5 }}>{title}</div>
                <div style={{ fontSize:'0.72rem',color:T.text2,lineHeight:1.65,marginBottom:10 }}>{sub}</div>
                <Link to={href} style={{ fontSize:'0.72rem',fontWeight:700,color:clr,textDecoration:'none',fontFamily:"'Cinzel',serif",letterSpacing:'0.04em' }}>{cta}</Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ━━━ SERVICES ━━━ */}
      <section id="services" style={{ padding:'100px 24px',background:T.bg }}>
        <div style={{ maxWidth:1200,margin:'0 auto' }}>
          <div style={{ display:'grid',gridTemplateColumns:'1fr 2fr',gap:60,alignItems:'start' }} className="section-g">
            <div style={{ position:'sticky',top:100 }}>
              <div style={{ display:'inline-block',padding:'5px 14px',background:T.goldBg,border:`1px solid ${T.goldBorder}`,borderRadius:999,fontFamily:"'Cinzel',serif",fontSize:'0.58rem',letterSpacing:'0.2em',color:T.gold,fontWeight:700,marginBottom:18 }}>◆ WHAT WE BUILD</div>
              <h2 style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'clamp(1.8rem,4vw,2.8rem)',color:T.text,lineHeight:1.1,marginBottom:18 }}>Our<br/><span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b,#ea580c)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text' }}>Services.</span></h2>
              <p style={{ color:T.text2,fontSize:'0.88rem',lineHeight:1.85,marginBottom:22 }}>Full-stack from concept to deployment. We engineer products that generate real business value.</p>
              <Link to="/catalog" style={{ padding:'12px 22px',borderRadius:10,background:'linear-gradient(135deg,#b45309,#ea580c)',color:'#fff',textDecoration:'none',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.74rem',letterSpacing:'0.06em',display:'inline-flex',alignItems:'center',gap:6,boxShadow:'0 6px 20px rgba(180,83,9,0.3)',transition:'all 0.25s' }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>See Full Catalog →</Link>
            </div>
            <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:14 }}>
              {SERVICES.map((s,i)=>(
                <div key={i} style={{ padding:24,borderRadius:16,background:T.card,border:`1px solid ${T.border}`,transition:'all 0.3s' }} onMouseEnter={e=>{ e.currentTarget.style.background=dark?`${s.color}0e`:`${s.color}06`; e.currentTarget.style.borderColor=`${s.color}35`; e.currentTarget.style.transform='translateY(-4px)' }} onMouseLeave={e=>{ e.currentTarget.style.background=T.card; e.currentTarget.style.borderColor=T.border; e.currentTarget.style.transform='translateY(0)' }}>
                  <div style={{ fontSize:'1.9rem',marginBottom:12 }}>{s.icon}</div>
                  <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.88rem',color:T.text,marginBottom:7 }}>{s.title}</div>
                  <p style={{ fontSize:'0.76rem',color:T.text2,lineHeight:1.75 }}>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ WORKS GALLERY ━━━ */}
      <WorksGallery T={T} dark={dark} />

      {/* ━━━ VIDEO SHOWCASE ━━━ */}
      <VideoShowcase T={T} dark={dark} />

      {/* ━━━ INDUSTRY MARQUEE ━━━ */}
      <div style={{ padding:'16px 0',borderTop:`1px solid ${T.border}`,borderBottom:`1px solid ${T.border}`,background:T.bg2,overflow:'hidden' }}>
        <div style={{ fontSize:'0.62rem',fontWeight:700,color:T.text2,textAlign:'center',marginBottom:8,letterSpacing:'0.14em',fontFamily:"'Cinzel',serif" }}>300+ CLIENTS ACROSS 35+ INDUSTRIES</div>
        <div ref={clientRef} style={{ display:'flex',gap:20,whiteSpace:'nowrap',willChange:'transform' }}>
          {[...CLIENTS,...CLIENTS,...CLIENTS].map((c,i)=>(
            <span key={i} style={{ fontSize:'0.74rem',fontWeight:700,color:T.text2,flexShrink:0,padding:'4px 12px',background:T.card,borderRadius:999,border:`1px solid ${T.border}` }}>{c}</span>
          ))}
        </div>
      </div>

      {/* ━━━ CASE STUDIES ━━━ */}
      <section style={{ padding:'100px 24px',background:T.bg,borderTop:`1px solid ${T.border}` }}>
        <div style={{ maxWidth:1200,margin:'0 auto' }}>
          <div style={{ textAlign:'center',marginBottom:52 }}>
            <div style={{ display:'inline-block',padding:'5px 14px',background:T.goldBg,border:`1px solid ${T.goldBorder}`,borderRadius:999,fontFamily:"'Cinzel',serif",fontSize:'0.58rem',letterSpacing:'0.2em',color:T.gold,fontWeight:700,marginBottom:14 }}>◆ CASE STUDIES</div>
            <h2 style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'clamp(1.6rem,4vw,2.6rem)',color:T.text,marginBottom:10 }}>Story Telling With <span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b,#ea580c)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text' }}>Creative Courage.</span></h2>
            <p style={{ color:T.text2,fontSize:'0.9rem',maxWidth:500,margin:'0 auto' }}>First-hand insight into how we solved real business problems with technology.</p>
          </div>
          <div style={{ display:'flex',gap:8,justifyContent:'center',marginBottom:36,flexWrap:'wrap' }}>
            {CASE_STUDIES.map((c,i)=>(
              <button key={i} onClick={()=>setCaseIdx(i)} style={{ padding:'8px 18px',borderRadius:999,border:`1.5px solid ${i===caseIdx?c.color+'55':T.border}`,background:i===caseIdx?`${c.color}10`:T.card,color:i===caseIdx?c.color:T.text2,cursor:'pointer',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.66rem',letterSpacing:'0.06em',transition:'all 0.22s' }}>
                {c.tag.split(' · ')[0]}
              </button>
            ))}
          </div>
          <div key={caseIdx} style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:28,animation:'fadeUp 0.4s ease' }} className="case-g">
            <div style={{ padding:36,borderRadius:20,background:T.card,border:`1.5px solid ${cs.color}30`,position:'relative',overflow:'hidden' }}>
              <div style={{ position:'absolute',top:0,left:0,bottom:0,width:4,background:`linear-gradient(180deg,${cs.color},${cs.color}60)` }}/>
              <div style={{ display:'flex',gap:8,marginBottom:16 }}>
                <span style={{ padding:'4px 12px',background:`${cs.color}14`,border:`1px solid ${cs.color}28`,borderRadius:999,fontSize:'0.62rem',color:cs.color,fontWeight:700 }}>{cs.tag}</span>
                <a href={cs.url} target="_blank" rel="noreferrer" style={{ padding:'4px 12px',background:'rgba(34,197,94,0.1)',border:'1px solid rgba(34,197,94,0.25)',borderRadius:999,fontSize:'0.62rem',color:'#22c55e',fontWeight:700,textDecoration:'none' }}>✓ {cs.kpi} {cs.kpiLabel}</a>
              </div>
              <h3 style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'1.2rem',color:T.text,marginBottom:20,lineHeight:1.25 }}>{cs.title}</h3>
              <div style={{ display:'flex',flexDirection:'column',gap:12,marginBottom:22 }}>
                <div style={{ padding:'14px',borderRadius:12,background:'rgba(239,68,68,0.08)',border:'1px solid rgba(239,68,68,0.2)' }}>
                  <div style={{ fontSize:'0.62rem',fontWeight:700,color:'#ef4444',letterSpacing:'0.08em',marginBottom:6 }}>❌ BEFORE</div>
                  <div style={{ fontSize:'0.78rem',color:T.text2,lineHeight:1.7 }}>{cs.before}</div>
                </div>
                <div style={{ padding:'14px',borderRadius:12,background:'rgba(34,197,94,0.08)',border:'1px solid rgba(34,197,94,0.2)' }}>
                  <div style={{ fontSize:'0.62rem',fontWeight:700,color:'#22c55e',letterSpacing:'0.08em',marginBottom:6 }}>✅ AFTER</div>
                  <div style={{ fontSize:'0.78rem',color:T.text2,lineHeight:1.7 }}>{cs.after}</div>
                </div>
              </div>
              <div style={{ display:'flex',gap:6,flexWrap:'wrap' }}>
                {cs.stack.map(s=><span key={s} style={{ padding:'3px 9px',background:T.bg3,border:`1px solid ${T.border}`,borderRadius:999,fontSize:'0.62rem',color:T.text2,fontWeight:600 }}>⚡ {s}</span>)}
              </div>
            </div>
            <div style={{ display:'flex',flexDirection:'column',gap:14 }}>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:14 }}>
                {cs.metrics.map((m,i)=>(
                  <div key={i} style={{ padding:'22px 18px',borderRadius:16,background:T.card,border:`1px solid ${T.border}`,textAlign:'center',transition:'all 0.25s' }} onMouseEnter={e=>{e.currentTarget.style.borderColor=`${cs.color}40`;e.currentTarget.style.transform='translateY(-4px)'}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.transform='translateY(0)'}}>
                    <div style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'1.6rem',color:cs.color,lineHeight:1,marginBottom:8 }}>{m.v}</div>
                    <div style={{ fontSize:'0.65rem',color:T.text2,fontWeight:700,letterSpacing:'0.06em',textTransform:'uppercase' }}>{m.l}</div>
                  </div>
                ))}
              </div>
              <div style={{ padding:22,borderRadius:16,background:T.card,border:`1px solid ${T.border}`,flex:1 }}>
                <div style={{ fontSize:'0.65rem',fontWeight:700,color:T.text2,letterSpacing:'0.1em',textTransform:'uppercase',marginBottom:14 }}>Key Features Delivered</div>
                {cs.features.map((f,i)=>(
                  <div key={i} style={{ display:'flex',alignItems:'center',gap:8,fontSize:'0.78rem',color:T.text2,marginBottom:9 }}>
                    <span style={{ color:cs.color,fontSize:'0.7rem',flexShrink:0,fontWeight:700 }}>✓</span>{f}
                  </div>
                ))}
                <div style={{ marginTop:16,padding:'10px 14px',borderRadius:10,background:`${cs.color}08`,border:`1px solid ${cs.color}20`,fontSize:'0.72rem',color:T.text2 }}>
                  📋 <strong>{cs.pages} Pages</strong> · Full source code · 100% ownership
                </div>
              </div>
              {cs.url !== '#' ? (
                <a href={cs.url} target="_blank" rel="noreferrer" style={{ display:'block',padding:'14px',borderRadius:14,background:`linear-gradient(135deg,${cs.color},${cs.color}cc)`,color:'#fff',textDecoration:'none',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.76rem',letterSpacing:'0.06em',textAlign:'center',boxShadow:`0 8px 24px ${cs.color}30`,transition:'all 0.25s' }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>Visit Live Project ↗</a>
              ) : (
                <button onClick={()=>setShowPopup(true)} style={{ display:'block',width:'100%',padding:'14px',borderRadius:14,background:`linear-gradient(135deg,${cs.color},${cs.color}cc)`,color:'#fff',border:'none',cursor:'pointer',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.76rem',letterSpacing:'0.06em',textAlign:'center',boxShadow:`0 8px 24px ${cs.color}30`,transition:'all 0.25s' }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>Build Similar Project →</button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ TESTIMONIALS ━━━ */}
      <section style={{ padding:'80px 24px',background:T.bg2,borderTop:`1px solid ${T.border}` }}>
        <div style={{ maxWidth:860,margin:'0 auto',textAlign:'center' }}>
          <div style={{ display:'inline-block',padding:'5px 14px',background:T.goldBg,border:`1px solid ${T.goldBorder}`,borderRadius:999,fontFamily:"'Cinzel',serif",fontSize:'0.58rem',letterSpacing:'0.2em',color:T.gold,fontWeight:700,marginBottom:14 }}>◆ CLIENT TESTIMONIALS</div>
          <h2 style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'clamp(1.5rem,3.5vw,2.2rem)',color:T.text,marginBottom:44 }}>Excellence Is Nothing But a <span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b,#ea580c)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text' }}>Client's Smile.</span></h2>
          <div style={{ position:'relative',minHeight:220 }}>
            {TESTIMONIALS.map((t,i)=>(
              <div key={i} style={{ padding:'36px 40px',borderRadius:20,background:T.card,border:`1px solid ${T.border}`,position:i===testIdx?'relative':'absolute',top:0,left:0,right:0,opacity:i===testIdx?1:0,transform:i===testIdx?'translateY(0)':'translateY(16px)',transition:'all 0.55s',pointerEvents:i===testIdx?'auto':'none' }}>
                <div style={{ display:'flex',justifyContent:'center',gap:4,marginBottom:16 }}>
                  {[...Array(t.rating)].map((_,j)=><span key={j} style={{ color:'#f59e0b',fontSize:'1.1rem' }}>★</span>)}
                </div>
                <p style={{ fontSize:'0.92rem',color:T.text2,lineHeight:1.88,fontStyle:'italic',marginBottom:22,maxWidth:580,margin:'0 auto 22px' }}>"{t.text}"</p>
                <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.88rem',color:T.text }}>{t.name}</div>
                <div style={{ fontSize:'0.72rem',color:T.gold,fontWeight:600,marginTop:3 }}>{t.role}</div>
                <div style={{ fontSize:'0.65rem',color:T.text2,marginTop:2 }}>📍 {t.loc}</div>
              </div>
            ))}
          </div>
          <div style={{ display:'flex',gap:8,justifyContent:'center',marginTop:24 }}>
            {TESTIMONIALS.map((_,i)=><button key={i} onClick={()=>setTestIdx(i)} style={{ width:i===testIdx?24:8,height:8,borderRadius:4,background:i===testIdx?T.gold:'rgba(100,116,139,0.3)',border:'none',cursor:'pointer',transition:'all 0.3s' }}/>)}
          </div>
        </div>
      </section>

      {/* ━━━ ABOUT / FOUNDER + CEO SLIDER ━━━ */}
      <section id="about" style={{ padding:'100px 24px',background:T.bg,borderTop:`1px solid ${T.border}` }}>
        <div style={{ maxWidth:1200,margin:'0 auto' }}>
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:72,alignItems:'center' }} className="about-g">
            <CEOSlider T={T} dark={dark} />
            <div>
              <div style={{ display:'inline-block',padding:'5px 14px',background:T.goldBg,border:`1px solid ${T.goldBorder}`,borderRadius:999,fontFamily:"'Cinzel',serif",fontSize:'0.58rem',letterSpacing:'0.2em',color:T.gold,fontWeight:700,marginBottom:20 }}>◆ THE FOUNDER</div>
              <h2 style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'clamp(1.6rem,4vw,2.4rem)',color:T.text,lineHeight:1.12,marginBottom:18 }}>India Gave the World Zero.<br/><span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b,#ea580c)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text' }}>We Give the World More.</span></h2>
              <p style={{ color:T.text2,fontSize:'0.9rem',lineHeight:1.9,marginBottom:28 }}>ARVIKA Tech was founded by <strong style={{ color:T.gold }}>Kumar Abhinash</strong> — a full-stack developer who built, deployed, and monetized a complete AI-powered EdTech platform solo from scratch, generating ₹1,35,000 in real revenue in under 60 days.</p>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:28 }}>
                {[['⚡','Fast Delivery','MVP in 2–4 weeks. No delays.'],['🔒','Full Ownership','100% code yours. No lock-in.'],['💰','Fixed Pricing','Quote upfront. Zero surprises.'],['🤝','CEO Direct','Kumar handles every project.']].map(([ic,t,s])=>(
                  <div key={t} style={{ padding:'14px',borderRadius:12,background:T.card,border:`1px solid ${T.border}`,transition:'border 0.2s' }} onMouseEnter={e=>e.currentTarget.style.borderColor='rgba(245,158,11,0.3)'} onMouseLeave={e=>e.currentTarget.style.borderColor=T.border}>
                    <div style={{ fontSize:'1.2rem',marginBottom:7 }}>{ic}</div>
                    <div style={{ fontWeight:700,fontSize:'0.83rem',color:T.text,marginBottom:3 }}>{t}</div>
                    <div style={{ fontSize:'0.7rem',color:T.text2 }}>{s}</div>
                  </div>
                ))}
              </div>
              <div style={{ padding:'16px 18px',background:T.goldBg,border:`1px solid ${T.goldBorder}`,borderRadius:14 }}>
                <div style={{ fontFamily:"'Cinzel',serif",fontSize:'0.6rem',letterSpacing:'0.18em',color:T.gold,marginBottom:12,fontWeight:700 }}>◆ THE NAME ARVIKA</div>
                <div style={{ display:'flex',gap:6 }}>
                  {[['A','Alpana','#f59e0b'],['R','Rajesh','#ea580c'],['V','Vishwa','#22c55e'],['I','India','#ef4444'],['K','Kranti','#a855f7'],['A','Abhyudaya','#3b82f6']].map(([l,m,c])=>(
                    <div key={l+m} style={{ flex:1,textAlign:'center',padding:'7px 3px',borderRadius:9,background:`${c}10`,border:`1px solid ${c}20`,transition:'all 0.2s' }} onMouseEnter={e=>{e.currentTarget.style.background=`${c}18`;e.currentTarget.style.transform='translateY(-2px)'}} onMouseLeave={e=>{e.currentTarget.style.background=`${c}10`;e.currentTarget.style.transform='translateY(0)'}}>
                      <div style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'1.1rem',color:c }}>{l}</div>
                      <div style={{ fontSize:'0.46rem',color:T.text2,fontWeight:600,lineHeight:1.4,marginTop:2 }}>{m}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ marginTop:20 }}>
                <button onClick={()=>setShowPopup(true)} style={{ padding:'13px 28px',borderRadius:10,background:'linear-gradient(135deg,#b45309,#ea580c)',color:'#fff',border:'none',cursor:'pointer',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.78rem',letterSpacing:'0.06em',boxShadow:'0 6px 20px rgba(180,83,9,0.3)',transition:'all 0.25s' }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>🚀 Start a Project with Kumar</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ CTA BANNER ━━━ */}
      <section style={{ padding:'0 24px 80px' }}>
        <div style={{ maxWidth:1200,margin:'0 auto' }}>
          <div style={{ borderRadius:24,overflow:'hidden',background:'linear-gradient(135deg,#0f172a,#1e1b4b)',padding:'48px 52px',position:'relative',display:'grid',gridTemplateColumns:'1fr auto',gap:40,alignItems:'center' }} className="cta-ban">
            <div style={{ position:'absolute',top:0,left:0,right:0,height:3,background:'linear-gradient(90deg,#f59e0b,#ea580c,#a855f7)' }}/>
            <div style={{ position:'absolute',inset:0,backgroundImage:'radial-gradient(circle at 80% 50%,rgba(245,158,11,0.08) 0%,transparent 55%)',pointerEvents:'none' }}/>
            <div style={{ position:'relative' }}>
              <div style={{ fontFamily:"'Cinzel',serif",fontSize:'0.62rem',letterSpacing:'0.2em',color:'rgba(251,191,36,0.7)',fontWeight:700,marginBottom:10 }}>◆ FREE CONSULTATION</div>
              <h2 style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'clamp(1.4rem,3.5vw,2.2rem)',color:'#f1f5f9',lineHeight:1.15,marginBottom:10 }}>Ready to Build Something Extraordinary?</h2>
              <p style={{ color:'rgba(255,255,255,0.5)',fontSize:'0.86rem',lineHeight:1.75 }}>Kumar personally reviews every request. Response in 2 hours.</p>
            </div>
            <div style={{ display:'flex',flexDirection:'column',gap:10,flexShrink:0,position:'relative' }}>
              <button onClick={()=>setShowPopup(true)} style={{ padding:'14px 28px',borderRadius:12,background:'linear-gradient(135deg,#f59e0b,#ea580c)',color:'#fff',border:'none',cursor:'pointer',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.78rem',letterSpacing:'0.06em',textAlign:'center',boxShadow:'0 8px 24px rgba(245,158,11,0.4)',transition:'all 0.25s',whiteSpace:'nowrap' }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>Get Free Quote →</button>
              <a href="https://wa.me/917250632523" target="_blank" rel="noreferrer" style={{ padding:'11px 28px',borderRadius:12,background:'rgba(34,197,94,0.15)',color:'#22c55e',textDecoration:'none',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.74rem',letterSpacing:'0.06em',textAlign:'center',border:'1px solid rgba(34,197,94,0.25)',transition:'all 0.25s',whiteSpace:'nowrap' }} onMouseEnter={e=>e.currentTarget.style.background='rgba(34,197,94,0.22)'} onMouseLeave={e=>e.currentTarget.style.background='rgba(34,197,94,0.15)'}>💬 WhatsApp Now</a>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ CONTACT ━━━ */}
      <section id="contact" style={{ padding:'100px 24px',background:T.bg2,borderTop:`1px solid ${T.border}` }}>
        <div style={{ maxWidth:1200,margin:'0 auto' }}>
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:64,alignItems:'start' }} className="contact-g">
            <div>
              <div style={{ display:'inline-block',padding:'5px 14px',background:T.goldBg,border:`1px solid ${T.goldBorder}`,borderRadius:999,fontFamily:"'Cinzel',serif",fontSize:'0.58rem',letterSpacing:'0.2em',color:T.gold,fontWeight:700,marginBottom:20 }}>◆ START A PROJECT</div>
              <h2 style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'clamp(1.8rem,4vw,2.8rem)',color:T.text,lineHeight:1.1,marginBottom:18 }}>Let's Build<br/><span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b,#ea580c)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text' }}>Together.</span></h2>
              <p style={{ color:T.text2,fontSize:'0.9rem',lineHeight:1.85,marginBottom:32 }}>Kumar personally reviews every request. We bring it to life with Indian precision and global standards.</p>
              {[['📧','Email','abhiraj66369@gmail.com'],['💬','WhatsApp','wa.me/917250632523'],['🌐','Website','arvikatech.vercel.app'],['⏱️','Response Time','Within 2 hours']].map(([icon,label,val])=>(
                <div key={label} style={{ display:'flex',gap:14,alignItems:'center',padding:'14px 0',borderBottom:`1px solid ${T.border}` }}>
                  <div style={{ width:42,height:42,borderRadius:11,background:T.goldBg,border:`1px solid ${T.goldBorder}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.1rem',flexShrink:0 }}>{icon}</div>
                  <div>
                    <div style={{ fontSize:'0.62rem',color:T.text2,fontWeight:700,letterSpacing:'0.1em',textTransform:'uppercase',marginBottom:3 }}>{label}</div>
                    <div style={{ fontSize:'0.86rem',color:T.text,fontWeight:600 }}>{val}</div>
                  </div>
                </div>
              ))}
              <div style={{ marginTop:22 }}>
                <div style={{ fontSize:'0.62rem',color:T.text2,fontWeight:700,letterSpacing:'0.1em',textTransform:'uppercase',marginBottom:12 }}>Follow Us</div>
                <div style={{ display:'flex',gap:10 }}>
                  {[['📧','mailto:abhiraj66369@gmail.com'],['💼','https://linkedin.com'],['🐙','https://github.com'],['🐦','https://twitter.com'],['📸','https://instagram.com'],['▶️','https://youtube.com']].map(([icon,href])=>(
                    <a key={href} href={href} target="_blank" rel="noreferrer" style={{ width:40,height:40,borderRadius:10,background:T.card,border:`1px solid ${T.border}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1rem',textDecoration:'none',transition:'all 0.2s' }} onMouseEnter={e=>{ e.currentTarget.style.background=T.goldBg; e.currentTarget.style.borderColor=T.goldBorder; e.currentTarget.style.transform='translateY(-3px)' }} onMouseLeave={e=>{ e.currentTarget.style.background=T.card; e.currentTarget.style.borderColor=T.border; e.currentTarget.style.transform='translateY(0)' }}>{icon}</a>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ padding:36,borderRadius:22,background:T.card,border:`1px solid ${T.border}`,boxShadow:dark?'0 32px 80px rgba(0,0,0,0.4)':'0 32px 80px rgba(0,0,0,0.06)' }}>
              <form onSubmit={submitContact} style={{ display:'flex',flexDirection:'column',gap:14 }}>
                {[['name','Full Name *','text','Your name'],['phone','Phone *','tel','+91 xxxxxxxxxx'],['email','Email *','email','your@email.com']].map(([k,label,type,ph])=>(
                  <div key={k}>
                    <div style={{ fontSize:'0.64rem',fontWeight:700,color:T.text2,marginBottom:5,letterSpacing:'0.08em',textTransform:'uppercase' }}>{label}</div>
                    <input style={inp} type={type} placeholder={ph} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})} required={label.includes('*')} onFocus={fo} onBlur={bl}/>
                  </div>
                ))}
                <div>
                  <div style={{ fontSize:'0.64rem',fontWeight:700,color:T.text2,marginBottom:5,letterSpacing:'0.08em',textTransform:'uppercase' }}>Service & Budget</div>
                  <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10 }}>
                    <select style={inp} value={form.service} onChange={e=>setForm({...form,service:e.target.value})} onFocus={fo} onBlur={bl}>
                      <option value="">Service</option>
                      {['Web Dev','Mobile App','AI Integration','SaaS','eCommerce','UI/UX','Custom'].map(s=><option key={s}>{s}</option>)}
                    </select>
                    <select style={inp} value={form.budget} onChange={e=>setForm({...form,budget:e.target.value})} onFocus={fo} onBlur={bl}>
                      <option value="">Budget</option>
                      {['< ₹15k','₹15k-30k','₹30k-60k','₹60k-1L','> ₹1L','Discuss'].map(b=><option key={b}>{b}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize:'0.64rem',fontWeight:700,color:T.text2,marginBottom:5,letterSpacing:'0.08em',textTransform:'uppercase' }}>Project Details *</div>
                  <textarea style={{ ...inp,minHeight:96,resize:'vertical' }} placeholder="What do you want to build?" value={form.message} onChange={e=>setForm({...form,message:e.target.value})} required onFocus={fo} onBlur={bl}/>
                </div>
                <button type="submit" disabled={loading} style={{ padding:'14px',borderRadius:10,background:loading?'rgba(180,83,9,0.4)':'linear-gradient(135deg,#b45309,#ea580c)',color:'#fff',border:'none',cursor:loading?'not-allowed':'pointer',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.8rem',letterSpacing:'0.06em',boxShadow:'0 6px 20px rgba(180,83,9,0.3)',transition:'all 0.25s' }} onMouseEnter={e=>{if(!loading)e.currentTarget.style.transform='translateY(-2px)'}} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
                  {loading?'⏳ Sending...':'🚀 Send Project Request →'}
                </button>
                <div style={{ textAlign:'center',fontSize:'0.7rem',color:T.text3 }}>Response in 2 hours · Confidential · No spam</div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ FOOTER ━━━ */}
      <footer style={{ background:dark?'#060710':'#0f172a',padding:'60px 24px 24px',position:'relative',overflow:'hidden' }}>
        <div style={{ position:'absolute',top:0,left:0,right:0,height:3,background:'linear-gradient(90deg,#FF6700 33.33%,#ffffff 33.33% 66.66%,#046A38 66.66%)' }}/>
        <div style={{ maxWidth:1200,margin:'0 auto' }}>
          <div style={{ display:'grid',gridTemplateColumns:'2.2fr 1fr 1fr 1fr',gap:44,marginBottom:48 }} className="footer-g">
            <div>
              <div style={{ display:'flex',alignItems:'center',gap:12,marginBottom:18 }}>
                <div style={{ width:42,height:42,borderRadius:11,overflow:'hidden',border:'2px solid rgba(180,83,9,0.3)',background:'linear-gradient(135deg,#ea580c,#0a0b12)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                  <img src="/logo.png" alt="AR" style={{ width:'100%',height:'100%',objectFit:'cover' }} onError={e=>{e.target.style.display='none';e.target.parentNode.innerHTML='<span style="color:#fbbf24;font-weight:900;font-size:0.95rem">AR</span>'}}/>
                </div>
                <div>
                  <div style={{ fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:'0.95rem',color:'#fbbf24',letterSpacing:'0.06em' }}>ARVIKA TECH</div>
                  <div style={{ fontSize:'0.47rem',color:'rgba(251,191,36,0.4)',letterSpacing:'0.16em',fontWeight:600 }}>EMPOWERING BHARAT · EST. 2026</div>
                </div>
              </div>
              <p style={{ color:'rgba(255,255,255,0.3)',fontSize:'0.82rem',lineHeight:1.85,maxWidth:280,marginBottom:18 }}>Where Ancient Wisdom Meets Modern Innovation. Built in India, trusted globally.</p>
              <div style={{ fontFamily:"'Cinzel',serif",fontSize:'0.65rem',color:'#ea580c',fontStyle:'italic',marginBottom:4 }}>"Karmanye Vadhikaraste Ma Phaleshu Kadachana"</div>
              <div style={{ fontSize:'0.57rem',color:'rgba(255,255,255,0.18)' }}>— Bhagavad Gita 2.47</div>
              <div style={{ display:'flex',gap:8,marginTop:20 }}>
                {[['📧','mailto:abhiraj66369@gmail.com'],['💼','https://linkedin.com'],['🐙','https://github.com'],['🐦','https://twitter.com'],['📸','https://instagram.com']].map(([icon,href])=>(
                  <a key={href} href={href} target="_blank" rel="noreferrer" style={{ width:34,height:34,borderRadius:9,background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'0.9rem',textDecoration:'none',transition:'all 0.2s' }} onMouseEnter={e=>{e.currentTarget.style.background='rgba(180,83,9,0.2)';e.currentTarget.style.borderColor='rgba(180,83,9,0.4)';e.currentTarget.style.transform='translateY(-3px)'}} onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,255,255,0.05)';e.currentTarget.style.borderColor='rgba(255,255,255,0.08)';e.currentTarget.style.transform='translateY(0)'}}>{icon}</a>
                ))}
              </div>
            </div>
            {[
              { title:'NAVIGATE',links:[['/', 'Home'],['#services', 'Services'],['#work', 'Work'],['#about', 'About'],['#contact', 'Contact'],['/catalog', 'Product Catalog']] },
              { title:'PORTALS',links:[['/login', '🔐 CEO Login'],['/login', '👥 Employee Login'],['/login', '🤝 Client Login'],['/register-employee', '📝 Employee Register'],['/register', '🆕 Client Register']] },
              { title:'SERVICES',links:[['#', 'Web Development'],['#', 'Mobile Apps'],['#', 'AI Integration'],['#', 'SaaS Products'],['#', 'UI/UX Design'],['#', 'API & Backend']] },
            ].map(col=>(
              <div key={col.title}>
                <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:'0.62rem',color:'#fbbf24',letterSpacing:'0.2em',marginBottom:18 }}>{col.title}</div>
                {col.links.map(([href,label])=>(
                  href.startsWith('/') ? (
                    <Link key={label} to={href} style={{ display:'block',color:'rgba(255,255,255,0.3)',textDecoration:'none',marginBottom:9,fontSize:'0.8rem',fontWeight:500,transition:'color 0.2s' }} onMouseEnter={e=>e.currentTarget.style.color='#fbbf24'} onMouseLeave={e=>e.currentTarget.style.color='rgba(255,255,255,0.3)'}>▸ {label}</Link>
                  ) : (
                    <a key={label} href={href} style={{ display:'block',color:'rgba(255,255,255,0.3)',textDecoration:'none',marginBottom:9,fontSize:'0.8rem',fontWeight:500,transition:'color 0.2s' }} onMouseEnter={e=>e.currentTarget.style.color='#fbbf24'} onMouseLeave={e=>e.currentTarget.style.color='rgba(255,255,255,0.3)'}>▸ {label}</a>
                  )
                ))}
              </div>
            ))}
          </div>
          <div style={{ height:1,background:'rgba(255,255,255,0.06)',marginBottom:20 }}/>
          <div style={{ display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:10 }}>
            <div style={{ color:'rgba(255,255,255,0.2)',fontSize:'0.72rem' }}>© 2026 ARVIKA Tech. All rights reserved. Made with 🇮🇳 in India.</div>
            <div style={{ color:'rgba(255,255,255,0.2)',fontSize:'0.72rem' }}>Founder & CEO — <span style={{ color:'#fbbf24' }}>Kumar Abhinash</span></div>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:translateY(0)}}
        @keyframes floatY{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
        @keyframes blob1{0%,100%{transform:scale(1) translate(0,0)}50%{transform:scale(1.08) translate(-20px,10px)}}
        @keyframes blob2{0%,100%{transform:scale(1) translate(0,0)}50%{transform:scale(1.05) translate(10px,-15px)}}
        @keyframes blk{0%,100%{opacity:1}50%{opacity:0.2}}
        @keyframes slowSpin{from{transform:translate(-50%,-50%) rotate(0deg)}to{transform:translate(-50%,-50%) rotate(360deg)}}
        @keyframes waPulse{0%,100%{box-shadow:0 6px 24px rgba(34,197,94,0.45),0 0 0 0 rgba(34,197,94,0.4)}70%{box-shadow:0 6px 24px rgba(34,197,94,0.45),0 0 0 12px rgba(34,197,94,0)}}
        @keyframes popIn{from{opacity:0;transform:scale(0.88) translateY(20px)}to{opacity:1;transform:scale(1) translateY(0)}}
        @keyframes bounceIn{0%{transform:scale(0)}60%{transform:scale(1.15)}100%{transform:scale(1)}}
        @keyframes slideInRight{from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:translateX(0)}}
        @keyframes slideInLeft{from{opacity:0;transform:translateX(-60px)}to{opacity:1;transform:translateX(0)}}
        @media(max-width:960px){
          .hero-g,.about-g,.contact-g,.case-g{grid-template-columns:1fr!important;gap:40px!important}
          .hero-r{display:none!important}
          .section-g{grid-template-columns:1fr!important}
          .cta-ban{grid-template-columns:1fr!important;padding:32px 24px!important}
          .footer-g{grid-template-columns:1fr 1fr!important;gap:28px!important}
          .promo-g{grid-template-columns:1fr!important}
          .works-main{grid-template-columns:1fr!important}
          .video-g{grid-template-columns:1fr!important}
        }
        @media(max-width:600px){.footer-g{grid-template-columns:1fr!important}}
      `}</style>
    </div>
  )
}
