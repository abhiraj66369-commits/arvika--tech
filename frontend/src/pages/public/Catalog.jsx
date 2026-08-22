import React, { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../../context/ThemeContext'
import Navbar from '../../components/Navbar'

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   DATA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

const CATS = ['All', 'Web', 'Mobile App', 'AI / ML', 'EdTech', 'eCommerce']

const DEMOS = [
  {
    id:1, cat:'EdTech', badge:'LIVE', badgeClr:'#22c55e',
    emoji:'🎓', accent:'#f59e0b',
    title:'Target Elite Classes LMS',
    sub:'AI-Powered Learning Management System',
    desc:'Full EdTech platform — AI doubt-solving tutor, multi-role portals, QR-verified digital certificates, UPI + EMI payments, NEET/JEE prep. LIVE with real students & real revenue.',
    url:'https://tec-lms.vercel.app',
    pages:['Home','Student Dashboard','Teacher Portal','Director Analytics','Course Player','Vidya AI Tutor','Certificate Generator','Fee Manager','Results & Leaderboard','NCERT Books'],
    features:['AI Tutor (Claude API)','Multi-Role JWT Auth','QR Digital Certificates','UPI + 12-month EMI','NCERT 6-12 Library','OMR + AI Tests','Attendance Tracker','Fee Defaulter Auto-block','Cloudinary Media','Gemini AI Chatbot'],
    tech:['React.js','Node.js','PostgreSQL','Prisma','Claude AI','Cloudinary','Railway','Vercel'],
    metrics:[{v:'₹1.35L',l:'Revenue'},{v:'700+',l:'Students'},{v:'3',l:'Portals'},{v:'60 days',l:'Built In'}],
    days:45, price:55000, mrp:95000, disc:42,
    case:{before:'Manual admissions, paper certificates, zero online presence', after:'100% digital, AI-powered, auto-certificates, UPI collections', metrics:['₹1,35,000 revenue generated','700+ active students','0% certificate fraud (QR verified)','60% faster doubt resolution with AI']},
  },
  {
    id:2, cat:'Web', badge:'POPULAR', badgeClr:'#f59e0b',
    emoji:'🌐', accent:'#3b82f6',
    title:'Corporate Business Website',
    sub:'Premium Multi-Page Business Presence',
    desc:'Professional 7-page corporate website with animated hero, services grid, portfolio with case studies, team profiles, blog, WhatsApp integration and full SEO.',
    url:'#demo',
    pages:['Animated Home','About Us','Services (6-grid)','Portfolio + Case Studies','Team Profiles','Blog + Articles','Contact + Map'],
    features:['Animated Hero Section','Advanced SEO (meta, schema)','WhatsApp Float Button','Lead Gen Contact Form','Google Maps Embed','100% Mobile Responsive','Blog CMS Ready','Social Media Links','Cookie Consent','Analytics Setup'],
    tech:['React.js','Node.js','Tailwind CSS'],
    metrics:[{v:'7',l:'Pages'},{v:'95+',l:'PageSpeed'},{v:'100%',l:'Responsive'},{v:'14 days',l:'Delivery'}],
    days:14, price:14999, mrp:28000, disc:46,
    case:{before:'No online presence, losing clients to competitors', after:'Professional digital presence, 3x more enquiries', metrics:['50% increase in form fill-ups','100% session duration increase','36% bounce rate reduction','24% engagement rate increase']},
  },
  {
    id:3, cat:'eCommerce', badge:'HOT', badgeClr:'#ef4444',
    emoji:'🛒', accent:'#10b981',
    title:'Full eCommerce Store',
    sub:'Complete Online Shopping Platform',
    desc:'End-to-end eCommerce — smart product catalog, cart, checkout, order tracking, admin panel, inventory management, Razorpay/UPI gateway and auto GST invoice.',
    url:'#demo',
    pages:['Home + Featured','Product Catalog + Filter','Product Detail','Cart + Wishlist','Checkout','Order Tracking','Admin Panel','Inventory Dashboard','Reports'],
    features:['Smart Product Search + Filter','Cart & Wishlist','Razorpay + UPI Gateway','Auto SMS on Order','Admin Dashboard','Inventory Management','Reviews & Star Ratings','Coupon / Promo Codes','Auto GST Invoice','WhatsApp Order'],
    tech:['React.js','Node.js','MongoDB','Razorpay','Cloudinary'],
    metrics:[{v:'∞',l:'Products'},{v:'Auto',l:'GST Invoice'},{v:'SMS',l:'Alerts'},{v:'30 days',l:'Delivery'}],
    days:30, price:38000, mrp:68000, disc:44,
    case:{before:'Only physical store, losing online customers', after:'Full online store with automated operations', metrics:['3x sales growth in 3 months','85% reduction in manual order processing','Zero bookkeeping errors','0% invoice delay']},
  },
  {
    id:4, cat:'Mobile App', badge:'NEW', badgeClr:'#3b82f6',
    emoji:'📱', accent:'#a855f7',
    title:'React Native Mobile App',
    sub:'iOS + Android Cross-Platform Application',
    desc:'Native-feel cross-platform app — 60fps smooth animations, push notifications, offline support, Google social auth, in-app purchases and real-time analytics.',
    url:'#demo',
    pages:['Splash + Onboarding','Home Feed','Profile','Notifications','Settings','In-App Store','Analytics','Dark Mode'],
    features:['iOS + Android Both','Push Notifications','Offline Support','Google Social Auth','In-App Purchase','Real-time Chat','Deep Linking','Usage Analytics','App Store Deploy Help'],
    tech:['React Native','Firebase','Node.js','Expo','Redux'],
    metrics:[{v:'2',l:'Platforms'},{v:'60fps',l:'Animation'},{v:'Offline',l:'Mode'},{v:'45 days',l:'Delivery'}],
    days:45, price:62000, mrp:1.1*100000, disc:44,
    case:{before:'Only website, no mobile reach, losing Gen-Z users', after:'iOS + Android app, 2x user engagement', metrics:['45% monthly active user growth','60% user retention after 30 days','100% demographic usability','35% increase in conversions']},
  },
  {
    id:5, cat:'AI / ML', badge:'TRENDING', badgeClr:'#a855f7',
    emoji:'🤖', accent:'#ec4899',
    title:'AI-Powered SaaS Tool',
    sub:'Custom AI Integration Platform',
    desc:'Full SaaS with Claude/GPT integration — intelligent chatbot, content generation, data analysis, workflow automation and usage-based Stripe/Razorpay billing.',
    url:'#demo',
    pages:['Landing Page','User Dashboard','AI Chat Interface','Content Generator','Data Analyzer','Workflow Builder','Usage & Billing','Admin Panel','API Docs'],
    features:['Claude/GPT-4 Integration','Custom AI Chatbot','Content Generation Engine','Data Analysis + Charts','Workflow Automation','Usage Analytics','Stripe/Razorpay Billing','REST API Access','White Label Ready','Rate Limit Handling'],
    tech:['React.js','Python FastAPI','Claude AI','OpenAI','PostgreSQL','Stripe'],
    metrics:[{v:'GPT-4',l:'AI Model'},{v:'<1s',l:'Response'},{v:'API',l:'Ready'},{v:'30 days',l:'Delivery'}],
    days:30, price:46000, mrp:82000, disc:44,
    case:{before:'Manual data processing, slow customer support, no automation', after:'AI handles 80% support, automated workflows save 5hrs/day', metrics:['91.3% AI accuracy out of the box','210% faster data processing','53% average time saving per task','250% improvement in data security']},
  },
  {
    id:6, cat:'Web', badge:'', badgeClr:'',
    emoji:'🏥', accent:'#ef4444',
    title:'Hospital / Clinic Website',
    sub:'Healthcare Digital Presence Platform',
    desc:'Doctor profiles, 24/7 online appointment booking, department pages, patient portal, health blog and emergency quick-call — complete healthcare digital platform.',
    url:'#demo',
    pages:['Home','Doctor Profiles','Book Appointment','Departments','Patient Portal','Health Blog','Emergency','Contact + Map'],
    features:['24/7 Appointment Booking','Doctor Profile Cards','SMS Confirmation','Patient Portal Login','Department Pages','Health Blog','Emergency CTA','Insurance Info','GDPR Compliant','Mobile First'],
    tech:['React.js','Node.js','PostgreSQL','Twilio SMS'],
    metrics:[{v:'24/7',l:'Booking'},{v:'SMS',l:'Confirmed'},{v:'GDPR',l:'Compliant'},{v:'21 days',l:'Delivery'}],
    days:21, price:22000, mrp:42000, disc:48,
    case:{before:'Manual appointment calls, paper records, lost patients', after:'Digital booking, SMS reminders, patient portal', metrics:['100% session duration increase','50% reduction in no-shows','43% increase in bookings','Zero appointment conflicts']},
  },
  {
    id:7, cat:'EdTech', badge:'', badgeClr:'',
    emoji:'🏫', accent:'#84cc16',
    title:'Coaching Institute Website',
    sub:'Education Centre Complete Platform',
    desc:'Courses, batch schedules, faculty cards, results display, gallery, online admission form, fee structure PDF download and student login portal.',
    url:'#demo',
    pages:['Home','Courses & Batches','Faculty','Results & Rankings','Gallery','Online Admission','Fee Structure','Student Portal'],
    features:['Course Catalog','Batch Schedule Table','Faculty Profile Cards','Results Display','Online Admission Form','Fee PDF Download','Student Login Portal','WhatsApp Enquiry CTA','Google Reviews Embed','SEO Optimized'],
    tech:['React.js','Node.js','PostgreSQL'],
    metrics:[{v:'8',l:'Pages'},{v:'SEO',l:'Ready'},{v:'Lead',l:'Forms'},{v:'10 days',l:'Delivery'}],
    days:10, price:12000, mrp:22000, disc:45,
    case:{before:'Students call for info, manual admission, paper results', after:'Full digital, online admission, results live', metrics:['56% increase in admissions','70% faster info access','0% manual entry errors','24/7 enquiry capture']},
  },
  {
    id:8, cat:'eCommerce', badge:'', badgeClr:'',
    emoji:'🍕', accent:'#f97316',
    title:'Restaurant / Food Ordering App',
    sub:'Online Ordering, Table Booking & Kitchen Dashboard',
    desc:'Complete restaurant digital platform — online menu, food ordering, table reservation, loyalty points system, kitchen order dashboard and delivery tracking.',
    url:'#demo',
    pages:['Home + Banner','Menu + Categories','Item Detail','Cart','Checkout','Table Booking','My Orders + Track','Loyalty Points','Kitchen Dashboard','Admin Panel'],
    features:['Online Menu with Photos','Food Ordering System','Table Booking','Kitchen Order Dashboard','Delivery Tracking','Loyalty Points System','Coupon Codes','WhatsApp Order Notify','Auto Print Invoice','Revenue Analytics'],
    tech:['React.js','React Native','Node.js','Firebase'],
    metrics:[{v:'Web+App',l:'Both'},{v:'Kitchen',l:'Dashboard'},{v:'Live',l:'Tracking'},{v:'25 days',l:'Delivery'}],
    days:25, price:28000, mrp:55000, disc:49,
    case:{before:'Only dine-in, no delivery, no online orders', after:'Online orders, delivery tracking, 2x revenue', metrics:['100% increase in order volume','0% missed orders','34% reduction in operational errors','85% faster order processing']},
  },
  {
    id:9, cat:'AI / ML', badge:'', badgeClr:'',
    emoji:'📊', accent:'#06b6d4',
    title:'Business Analytics Dashboard',
    sub:'Real-Time KPI & Data Visualization Platform',
    desc:'Live KPI tracking, 20+ interactive chart types, custom automated reports, data export (PDF/Excel), role-based access control and smart email alert system.',
    url:'#demo',
    pages:['Overview KPIs','Sales Analytics','Customer Data','Inventory','Reports Center','Alert Settings','Export Hub','User Mgmt','API Docs'],
    features:['Real-time KPI Cards','20+ Chart Types','Custom Report Builder','PDF + Excel Export','Role-based Access','Smart Email Alerts','API Integration Ready','Predictive Insights (ML)','Mobile Dashboard','White Label'],
    tech:['React.js','Chart.js','Node.js','PostgreSQL','Python ML'],
    metrics:[{v:'Real-time',l:'Data'},{v:'20+',l:'Charts'},{v:'PDF+Excel',l:'Export'},{v:'21 days',l:'Delivery'}],
    days:21, price:28000, mrp:50000, disc:44,
    case:{before:'Excel sheets, manual reports, decisions made on gut', after:'Live dashboard, AI insights, data-driven decisions', metrics:['0% bookkeeping errors','85% ops speed improved','34% reduction in errors','100% real-time visibility']},
  },
  {
    id:10, cat:'Mobile App', badge:'', badgeClr:'',
    emoji:'💰', accent:'#22c55e',
    title:'Personal Finance Tracker App',
    sub:'Smart Money Management Mobile App',
    desc:'Expense tracking, budget planning, investment portfolio tracker, bill reminders, bank sync ready, AI spending insights and financial goal setting.',
    url:'#demo',
    pages:['Dashboard','Add Expense','Budget Planner','Investments','Bill Reminders','Goals Tracker','Reports + Charts','Settings','AI Advisor'],
    features:['Expense Tracking','Budget Planning','Bank Sync Ready','Bill Reminders','AI Spending Insights','Investment Track','Goal Setting & Progress','PDF Reports','Dark Mode','Biometric Lock'],
    tech:['React Native','Firebase','Node.js','Plaid API'],
    metrics:[{v:'AI',l:'Insights'},{v:'Bank',l:'Sync'},{v:'Goals',l:'Tracker'},{v:'40 days',l:'Delivery'}],
    days:40, price:52000, mrp:92000, disc:43,
    case:{before:'No expense awareness, overspending, zero savings', after:'Full visibility, AI advice, consistent savings habit', metrics:['35% average savings increase per user','60% user retention after 30 days','45% monthly active user growth','100% improvement in financial awareness']},
  },
]

const PACKAGES = [
  {
    name:'Starter', icon:'🚀', clr:'#3b82f6', popular:false,
    price:8999, mrp:18000,
    tagline:'For small businesses & individuals',
    delivery:'7 Days', rev:'2 Revisions',
    inc:['5-Page Responsive Website','Mobile Optimized Design','Contact + WhatsApp Form','Basic SEO (meta, sitemap)','Google Analytics Setup','Social Media Links','Free Domain Consultation','1 Month Free Support'],
    exc:['Admin Panel','Payment Gateway','Mobile App','AI Features'],
  },
  {
    name:'Professional', icon:'⚡', clr:'#f59e0b', popular:true,
    price:26999, mrp:55000,
    tagline:'Best for startups & growing businesses',
    delivery:'14 Days', rev:'Unlimited',
    inc:['10-Page Website + Admin Panel','100% Mobile Responsive','Lead Gen Forms + CRM Ready','Advanced SEO + Schema + Blog','Payment Gateway (Razorpay)','Custom API Integration','WhatsApp + Email Auto-Reply','Free Logo Design','3 Months Support','Google My Business Setup','SSL + Security'],
    exc:['Mobile App'],
  },
  {
    name:'Enterprise', icon:'👑', clr:'#a855f7', popular:false,
    price:64999, mrp:140000,
    tagline:'Full digital transformation solution',
    delivery:'30 Days', rev:'Unlimited',
    inc:['Unlimited Pages + Mobile App','Multi-Role Portals (3+)','AI Integration (Claude/GPT)','Payment + Subscription Billing','Analytics Dashboard','6 Months Dedicated Support','Free Hosting 1 Year','Brand Kit Included','Dedicated Project Manager','NDA + Full Code Ownership','Priority 24/7 Support'],
    exc:[],
  },
]

const INDUSTRIES = [
  '🏫 Coaching Institutes','🏥 Healthcare','🛒 eCommerce',
  '🏦 Finance & Banking','🍕 Food & Restaurant','🏗️ Construction',
  '📚 Publishing','✈️ Travel & Cargo','🤖 AI / Tech Startups',
  '🏠 Real Estate','⚖️ Legal Services','🎓 EdTech / Online Learning',
]

const TECH_STRIP = [
  'React.js','Node.js','PostgreSQL','MongoDB','React Native',
  'Claude AI','GPT-4','Prisma ORM','Cloudinary','Railway',
  'Vercel','Supabase','Firebase','Stripe','Razorpay',
  'AWS S3','FastAPI','Tailwind CSS','Redux','GraphQL',
]

const CASE_METRICS = [
  {e:'🎓',t:'EdTech LMS',m:'₹1,35,000',s:'Live Revenue Generated',c:'#f59e0b'},
  {e:'📈',t:'Air Cargo Portal',m:'+200%',s:'Performance Improved',c:'#3b82f6'},
  {e:'🏫',t:'Exam Portal',m:'+56%',s:'Student Submission Rate',c:'#10b981'},
  {e:'🤖',t:'AI Microservice',m:'91.3%',s:'Out-of-box AI Accuracy',c:'#a855f7'},
  {e:'🛒',t:'eCommerce Store',m:'+3x',s:'Sales Growth in 90 Days',c:'#ec4899'},
  {e:'📊',t:'Operator Dashboard',m:'85%',s:'Ops Speed Improved',c:'#f97316'},
]

const WHY = [
  {i:'⚡',t:'Fast Delivery',s:'2–4 week MVP. Fixed deadline. No excuses.',c:'#f59e0b'},
  {i:'💰',t:'Fixed Pricing',s:'Quote upfront. Zero hidden costs ever.',c:'#10b981'},
  {i:'🔒',t:'Full Code Ownership',s:'100% source code yours. No vendor lock-in.',c:'#3b82f6'},
  {i:'🤝',t:'CEO-Level Attention',s:'Kumar Abhinash personally reviews every project.',c:'#a855f7'},
  {i:'🇮🇳',t:'Made in India',s:'Indian pricing. Global quality standards.',c:'#ef4444'},
  {i:'📞',t:'Always Reachable',s:'WhatsApp, call, email — always available.',c:'#f97316'},
  {i:'🔄',t:'Agile Process',s:'Weekly demos, live previews & feedback loops.',c:'#06b6d4'},
  {i:'🛡️',t:'NDA Available',s:'Your idea stays completely confidential.',c:'#84cc16'},
]

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   COUNTER
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
function Counter({ target, prefix='', suffix='' }) {
  const [v, setV] = useState(0)
  const r = useRef(); const f = useRef(false)
  const n = isNaN(target) ? parseInt(String(target).replace(/\D/g,''))||0 : target
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if(e.isIntersecting && !f.current) {
        f.current = true
        let s=0; const st=Math.ceil(n/80)
        const t=setInterval(()=>{ s=Math.min(s+st,n); setV(s); if(s>=n) clearInterval(t) },14)
        obs.disconnect()
      }
    },{threshold:0.4})
    if(r.current) obs.observe(r.current)
    return()=>obs.disconnect()
  },[n])
  return <span ref={r}>{prefix}{v.toLocaleString('en-IN')}{suffix}</span>
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   DEMO CARD
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
function DCard({ d, T, dark }) {
  const [tab, setTab] = useState('features')
  const [hov, setHov] = useState(false)
  const [caseOpen, setCaseOpen] = useState(false)

  return (
    <article style={{ borderRadius:20, background:T.card, border:`1.5px solid ${hov?d.accent+'50':T.border}`, overflow:'hidden', display:'flex', flexDirection:'column', transition:'all 0.32s', transform:hov?'translateY(-8px)':'translateY(0)', boxShadow:hov?`0 28px 60px ${d.accent}14`:'none', position:'relative' }}
      onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}>

      {/* Top bar */}
      <div style={{ height:4, background:`linear-gradient(90deg,${d.accent},${d.accent}80)` }} />

      {/* Badge */}
      {d.badge && (
        <div style={{ position:'absolute', top:14, right:14, padding:'3px 10px', borderRadius:999, background:d.badgeClr, fontSize:'0.55rem', fontWeight:900, color:'#fff', letterSpacing:'0.14em', display:'flex', alignItems:'center', gap:5, boxShadow:`0 4px 12px ${d.badgeClr}55` }}>
          {d.badge==='LIVE' && <span style={{ width:5,height:5,borderRadius:'50%',background:'#fff',animation:'blk 1.2s infinite' }}/>}
          {d.badge}
        </div>
      )}

      {/* Header */}
      <div style={{ padding:'22px 22px 16px', background:`linear-gradient(135deg,${d.accent}08,transparent)`, borderBottom:`1px solid ${T.border}` }}>
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          <div style={{ width:52, height:52, borderRadius:14, background:`${d.accent}14`, border:`1px solid ${d.accent}28`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.6rem', flexShrink:0 }}>{d.emoji}</div>
          <div>
            <div style={{ fontSize:'0.58rem', color:d.accent, fontWeight:700, letterSpacing:'0.16em', marginBottom:4, textTransform:'uppercase' }}>{d.cat}</div>
            <h3 style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'0.96rem', color:T.text, lineHeight:1.2, marginBottom:3 }}>{d.title}</h3>
            <div style={{ fontSize:'0.7rem', color:T.text2 }}>{d.sub}</div>
          </div>
        </div>
      </div>

      <div style={{ padding:'18px 22px', flex:1, display:'flex', flexDirection:'column' }}>
        <p style={{ fontSize:'0.78rem', color:T.text2, lineHeight:1.78, marginBottom:14 }}>{d.desc}</p>

        {/* Metrics */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:6, marginBottom:16 }}>
          {d.metrics.map((m,i)=>(
            <div key={i} style={{ textAlign:'center', padding:'7px 4px', borderRadius:9, background:`${d.accent}09`, border:`1px solid ${d.accent}18` }}>
              <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'0.8rem', color:d.accent, lineHeight:1 }}>{m.v}</div>
              <div style={{ fontSize:'0.48rem', color:T.text2, marginTop:3, fontWeight:700, letterSpacing:'0.06em', textTransform:'uppercase' }}>{m.l}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', background:T.bg3, borderRadius:9, padding:3, marginBottom:12, gap:2 }}>
          {['features','pages','tech'].map(t=>(
            <button key={t} onClick={()=>setTab(t)} style={{ flex:1, padding:'6px 4px', borderRadius:7, border:'none', background:tab===t?T.card:'transparent', color:tab===t?d.accent:T.text2, cursor:'pointer', fontSize:'0.6rem', fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase', transition:'all 0.18s', boxShadow:tab===t?`0 2px 6px ${d.accent}18`:'none' }}>
              {t}
            </button>
          ))}
        </div>

        <div style={{ minHeight:100, marginBottom:14 }}>
          {tab==='features' && (
            <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
              {d.features.slice(0,6).map((f,i)=>(
                <div key={i} style={{ display:'flex', alignItems:'center', gap:7, fontSize:'0.73rem', color:T.text2 }}>
                  <span style={{ color:d.accent, fontSize:'0.65rem', flexShrink:0, fontWeight:700 }}>✓</span>{f}
                </div>
              ))}
              {d.features.length>6 && <div style={{ fontSize:'0.64rem', color:d.accent, fontWeight:700, marginTop:3 }}>+{d.features.length-6} more features →</div>}
            </div>
          )}
          {tab==='pages' && (
            <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
              {d.pages.map((p,i)=>(
                <span key={i} style={{ padding:'3px 9px', background:`${d.accent}10`, border:`1px solid ${d.accent}22`, borderRadius:999, fontSize:'0.62rem', color:d.accent, fontWeight:600 }}>{p}</span>
              ))}
            </div>
          )}
          {tab==='tech' && (
            <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
              {d.tech.map((t,i)=>(
                <span key={i} style={{ padding:'3px 9px', background:T.bg3, border:`1px solid ${T.border}`, borderRadius:999, fontSize:'0.62rem', color:T.text2, fontWeight:600 }}>⚡ {t}</span>
              ))}
            </div>
          )}
        </div>

        {/* Case study accordion */}
        <div style={{ marginBottom:14 }}>
          <button onClick={()=>setCaseOpen(!caseOpen)} style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'8px 12px', borderRadius:9, background:`${d.accent}08`, border:`1px solid ${d.accent}20`, cursor:'pointer', fontSize:'0.68rem', color:d.accent, fontWeight:700, letterSpacing:'0.05em' }}>
            <span>📋 View Case Study</span>
            <span>{caseOpen?'▲':'▼'}</span>
          </button>
          {caseOpen && (
            <div style={{ padding:'12px', background:T.bg3, borderRadius:'0 0 9px 9px', marginTop:-4, border:`1px solid ${T.border}`, borderTop:'none', fontSize:'0.72rem' }}>
              <div style={{ color:'#ef4444', marginBottom:6 }}><strong>Before:</strong> <span style={{ color:T.text2 }}>{d.case.before}</span></div>
              <div style={{ color:'#22c55e', marginBottom:8 }}><strong>After:</strong> <span style={{ color:T.text2 }}>{d.case.after}</span></div>
              {d.case.metrics.map((m,i)=>(
                <div key={i} style={{ display:'flex', alignItems:'center', gap:6, color:T.text2, marginBottom:4 }}>
                  <span style={{ color:d.accent, flexShrink:0 }}>→</span>{m}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Delivery + pricing */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'8px 10px', background:T.bg3, borderRadius:9, marginBottom:14 }}>
          <div style={{ fontSize:'0.7rem', color:T.text2 }}>⏱ Delivery: <strong style={{ color:T.text }}>{d.days} Days</strong></div>
          <span style={{ fontSize:'0.6rem', color:'#22c55e', fontWeight:700, background:'rgba(34,197,94,0.1)', padding:'2px 8px', borderRadius:999 }}>GUARANTEED</span>
        </div>

        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
          <div>
            <div style={{ display:'flex', alignItems:'baseline', gap:8 }}>
              <span style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.3rem', color:d.accent }}>₹{d.price.toLocaleString('en-IN')}</span>
              <span style={{ fontSize:'0.76rem', color:T.text3, textDecoration:'line-through' }}>₹{d.mrp.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ fontSize:'0.58rem', color:T.text2 }}>Starting price · GST extra</div>
          </div>
          <div style={{ padding:'5px 12px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:999, fontSize:'0.68rem', color:'#ef4444', fontWeight:900 }}>
            {d.disc}% OFF
          </div>
        </div>

        {/* CTAs */}
        <div style={{ display:'flex', gap:8, marginTop:'auto' }}>
          {d.url !== '#demo' ? (
            <a href={d.url} target="_blank" rel="noreferrer" style={{ flex:1, padding:'10px', borderRadius:10, background:`linear-gradient(135deg,${d.accent},${d.accent}cc)`, color:'#fff', textAlign:'center', textDecoration:'none', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.68rem', letterSpacing:'0.05em', transition:'all 0.22s', boxShadow:`0 6px 18px ${d.accent}28` }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
              Live Demo ↗
            </a>
          ) : (
            <div style={{ flex:1, padding:'10px', borderRadius:10, background:`${d.accent}12`, color:d.accent, textAlign:'center', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.68rem', letterSpacing:'0.05em', border:`1px solid ${d.accent}28`, cursor:'not-allowed', opacity:0.7 }}>
              Demo Soon
            </div>
          )}
          <a href="#get-quote" style={{ padding:'10px 14px', borderRadius:10, border:`1.5px solid ${d.accent}30`, color:d.accent, textDecoration:'none', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.68rem', transition:'all 0.22s' }} onMouseEnter={e=>e.currentTarget.style.background=`${d.accent}10`} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
            Quote
          </a>
        </div>
      </div>
    </article>
  )
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   PACKAGE CARD
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
function PCard({ pkg, T, dark }) {
  const [hov, setHov] = useState(false)
  const disc = Math.round((1-(pkg.price/pkg.mrp))*100)
  return (
    <div style={{ borderRadius:22, border:`2px solid ${pkg.popular?pkg.clr+'60':hov?pkg.clr+'30':T.border}`, padding:'32px 26px', position:'relative', overflow:'hidden', transition:'all 0.3s', transform:hov?'translateY(-6px)':'translateY(0)', boxShadow:hov?`0 24px 50px ${pkg.clr}14`:'none',
      background:pkg.popular?(dark?`linear-gradient(135deg,${pkg.clr}08,${pkg.clr}03)`:`linear-gradient(135deg,rgba(254,243,199,0.45),rgba(255,237,213,0.25))`):T.card }}
      onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}>

      {pkg.popular && <div style={{ position:'absolute', top:0, left:0, right:0, height:3, background:`linear-gradient(90deg,${pkg.clr},#ea580c)` }}/>}
      {pkg.popular && (
        <div style={{ position:'absolute', top:14, right:-28, background:`linear-gradient(135deg,${pkg.clr},#ea580c)`, color:'#fff', fontSize:'0.55rem', fontWeight:900, letterSpacing:'0.14em', padding:'4px 44px', transform:'rotate(45deg)', boxShadow:`0 4px 12px ${pkg.clr}40` }}>BEST VALUE</div>
      )}

      <div style={{ fontSize:'2rem', marginBottom:12 }}>{pkg.icon}</div>
      <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.15rem', color:T.text, marginBottom:5 }}>{pkg.name}</div>
      <div style={{ fontSize:'0.74rem', color:T.text2, marginBottom:20 }}>{pkg.tagline}</div>

      <div style={{ marginBottom:22 }}>
        <div style={{ display:'flex', alignItems:'baseline', gap:9, marginBottom:5 }}>
          <span style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.75rem', color:pkg.clr }}>₹{pkg.price.toLocaleString('en-IN')}</span>
          <span style={{ fontSize:'0.78rem', color:T.text3, textDecoration:'line-through' }}>₹{pkg.mrp.toLocaleString('en-IN')}</span>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          <span style={{ fontSize:'0.66rem', color:'#ef4444', fontWeight:700, background:'rgba(239,68,68,0.1)', padding:'2px 9px', borderRadius:999 }}>{disc}% OFF</span>
          <span style={{ fontSize:'0.66rem', color:T.text2 }}>· {pkg.delivery} · {pkg.rev}</span>
        </div>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:7, marginBottom:24 }}>
        {pkg.inc.map((f,i)=>(
          <div key={i} style={{ display:'flex', alignItems:'flex-start', gap:8, fontSize:'0.76rem', color:T.text2 }}>
            <span style={{ color:pkg.clr, flexShrink:0, marginTop:1 }}>✓</span>{f}
          </div>
        ))}
        {pkg.exc.map((f,i)=>(
          <div key={i} style={{ display:'flex', alignItems:'center', gap:8, fontSize:'0.72rem', color:T.text3, opacity:0.5 }}>
            <span style={{ flexShrink:0 }}>✗</span>{f}
          </div>
        ))}
      </div>

      <a href="#get-quote" style={{ display:'block', textAlign:'center', padding:'13px', borderRadius:12, textDecoration:'none', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.74rem', letterSpacing:'0.06em', transition:'all 0.25s',
        background:pkg.popular?`linear-gradient(135deg,${pkg.clr},#ea580c)`:'transparent',
        color:pkg.popular?'#fff':pkg.clr, border:`2px solid ${pkg.popular?'transparent':pkg.clr+'45'}`,
        boxShadow:pkg.popular?`0 8px 24px ${pkg.clr}35`:'none' }}
        onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'}
        onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
        Get Started →
      </a>
    </div>
  )
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   MAIN PAGE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export default function Catalog() {
  const { dark } = useTheme()
  const [cat, setCat] = useState('All')
  const [form, setForm] = useState({ name:'', phone:'', email:'', interest:'', budget:'', message:'' })
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const techRef = useRef()
  const indRef = useRef()

  const T = {
    bg:dark?'#0a0b12':'#ffffff', bg2:dark?'#0f1018':'#f8f9fc', bg3:dark?'#14151f':'#f0f2f8',
    card:dark?'rgba(255,255,255,0.04)':'rgba(0,0,0,0.025)',
    border:dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.08)',
    text:dark?'#f1f5f9':'#0a0b12', text2:dark?'#94a3b8':'#475569',
    text3:dark?'rgba(255,255,255,0.2)':'rgba(0,0,0,0.25)',
    gold:dark?'#fbbf24':'#92400e',
    goldBg:dark?'rgba(251,191,36,0.08)':'rgba(146,64,14,0.06)',
    goldBorder:dark?'rgba(251,191,36,0.18)':'rgba(146,64,14,0.14)',
  }

  useEffect(()=>{ window.scrollTo(0,0) },[])

  useEffect(()=>{
    [{ ref:techRef,spd:0.55 },{ ref:indRef,spd:0.4 }].forEach(({ ref,spd })=>{
      const el=ref.current; if(!el) return
      let x=0; const loop=()=>{ x-=spd; if(x<-el.scrollWidth/2) x=0; el.style.transform=`translateX(${x}px)`; raf=requestAnimationFrame(loop) }
      let raf=requestAnimationFrame(loop)
    })
  },[])

  const filtered = cat==='All'?DEMOS:DEMOS.filter(d=>d.cat===cat)
  const inp={width:'100%',padding:'11px 14px',background:T.card,border:`1.5px solid ${T.border}`,borderRadius:10,color:T.text,fontFamily:"'Raleway',sans-serif",fontSize:'0.88rem',outline:'none',transition:'all 0.2s',boxSizing:'border-box'}
  const fo=e=>{e.target.style.borderColor='#f59e0b';e.target.style.boxShadow='0 0 0 3px rgba(245,158,11,0.1)'}
  const bl=e=>{e.target.style.borderColor=T.border;e.target.style.boxShadow='none'}
  const submit=e=>{e.preventDefault();setSending(true);setTimeout(()=>{setSending(false);setSent(true)},1200)}

  return (
    <div style={{ background:T.bg, color:T.text, fontFamily:"'Raleway',sans-serif" }}>
      <Navbar />

      {/* ── OFFER BANNER (Dimakh style) ── */}
      <div style={{ background:'linear-gradient(135deg,#b45309,#ea580c)', padding:'11px 24px', marginTop:60 }}>
        <div style={{ maxWidth:1200, margin:'0 auto', display:'flex', alignItems:'center', justifyContent:'center', gap:20, flexWrap:'wrap' }}>
          <span style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.72rem', color:'rgba(255,255,255,0.9)', letterSpacing:'0.1em' }}>🎉 LIMITED TIME OFFER</span>
          <span style={{ color:'rgba(255,255,255,0.75)', fontSize:'0.8rem' }}>Professional Website in just 2 weeks — Guaranteed Delivery!</span>
          <span style={{ padding:'4px 14px', background:'rgba(255,255,255,0.18)', borderRadius:999, fontSize:'0.7rem', color:'#fff', fontWeight:700 }}>Up to 49% OFF All Packages</span>
          <a href="#packages" style={{ padding:'6px 18px', background:'#fff', borderRadius:999, fontSize:'0.68rem', color:'#b45309', fontWeight:900, textDecoration:'none', fontFamily:"'Cinzel',serif", letterSpacing:'0.04em', flexShrink:0, transition:'all 0.2s' }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-1px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>Claim Now →</a>
        </div>
      </div>

      {/* ── HERO ── */}
      <section style={{ padding:'72px 24px 56px', background:dark?'radial-gradient(ellipse 100% 55% at 50% 0%,rgba(245,158,11,0.12) 0%,transparent 55%),#0a0b12':'radial-gradient(ellipse 100% 55% at 50% 0%,rgba(254,243,199,0.7) 0%,transparent 60%),#ffffff', textAlign:'center', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', inset:0, backgroundImage:`radial-gradient(circle,${dark?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.04)'} 1px,transparent 1px)`, backgroundSize:'28px 28px', pointerEvents:'none' }}/>
        <div style={{ position:'relative', zIndex:1, maxWidth:760, margin:'0 auto' }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'6px 16px', background:T.goldBg, border:`1px solid ${T.goldBorder}`, borderRadius:999, marginBottom:22 }}>
            <span style={{ width:7,height:7,borderRadius:'50%',background:'#22c55e',boxShadow:'0 0 8px #22c55e',animation:'blk 1.5s infinite' }}/>
            <span style={{ fontFamily:"'Cinzel',serif", fontSize:'0.58rem', letterSpacing:'0.22em', color:T.gold, fontWeight:700 }}>ARVIKA TECH — PRODUCT CATALOG & DEMO CENTER</span>
          </div>
          <h1 style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'clamp(2rem,5vw,3.4rem)', color:T.text, lineHeight:1.08, marginBottom:14 }}>
            We Build <span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b,#ea580c,#dc2626)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text' }}>Anything Digital.</span>
          </h1>
          <p style={{ color:T.text2, fontSize:'1rem', lineHeight:1.85, marginBottom:32, maxWidth:540, margin:'0 auto 32px' }}>
            Explore our complete product catalog — live demos, exact features, real case studies and transparent pricing. No surprises. No hidden costs.
          </p>
          <div style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
            <a href="#demos" style={{ padding:'13px 28px', borderRadius:10, background:'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', textDecoration:'none', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.78rem', letterSpacing:'0.06em', boxShadow:'0 8px 24px rgba(180,83,9,0.35)', transition:'all 0.25s' }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>Browse All Demos ↓</a>
            <a href="#packages" style={{ padding:'12px 24px', borderRadius:10, background:T.goldBg, border:`1.5px solid ${T.goldBorder}`, color:T.gold, textDecoration:'none', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.78rem', letterSpacing:'0.06em', transition:'all 0.25s' }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>View Packages</a>
            <a href="https://wa.me/91XXXXXXXXXX" target="_blank" rel="noreferrer" style={{ padding:'12px 22px', borderRadius:10, background:'rgba(34,197,94,0.1)', border:'1.5px solid rgba(34,197,94,0.25)', color:'#22c55e', textDecoration:'none', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.78rem', letterSpacing:'0.06em', transition:'all 0.25s', display:'flex', alignItems:'center', gap:7 }} onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>💬 WhatsApp Us</a>
          </div>
        </div>
      </section>

      {/* ── TECH MARQUEE ── */}
      <div style={{ borderTop:`1px solid ${T.border}`, borderBottom:`1px solid ${T.border}`, padding:'14px 0', overflow:'hidden', background:T.bg2 }}>
        <div ref={techRef} style={{ display:'flex', gap:36, whiteSpace:'nowrap', willChange:'transform' }}>
          {[...TECH_STRIP,...TECH_STRIP,...TECH_STRIP].map((t,i)=>(
            <span key={i} style={{ fontFamily:"'Cinzel',serif", fontSize:'0.64rem', fontWeight:700, letterSpacing:'0.12em', color:T.text2, textTransform:'uppercase', flexShrink:0 }}>◆ {t}</span>
          ))}
        </div>
      </div>

      {/* ── CASE STUDY METRICS (ThinkToShare style) ── */}
      <section style={{ padding:'60px 24px', background:T.bg }}>
        <div style={{ maxWidth:1200, margin:'0 auto' }}>
          <div style={{ textAlign:'center', marginBottom:36 }}>
            <div style={{ display:'inline-block', padding:'4px 14px', background:T.goldBg, border:`1px solid ${T.goldBorder}`, borderRadius:999, fontFamily:"'Cinzel',serif", fontSize:'0.58rem', letterSpacing:'0.2em', color:T.gold, fontWeight:700, marginBottom:12 }}>◆ PROVEN RESULTS</div>
            <h2 style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'clamp(1.3rem,3vw,1.9rem)', color:T.text }}>Real Impact. Measurable Results.</h2>
          </div>
          <div className="grid6" style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:12 }}>
            {CASE_METRICS.map((c,i)=>(
              <div key={i} style={{ textAlign:'center', padding:'18px 10px', borderRadius:16, background:T.card, border:`1px solid ${T.border}`, transition:'all 0.25s', cursor:'default' }} onMouseEnter={e=>{e.currentTarget.style.borderColor=`${c.c}40`;e.currentTarget.style.transform='translateY(-4px)'}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.transform='translateY(0)'}}>
                <div style={{ fontSize:'1.7rem', marginBottom:8 }}>{c.e}</div>
                <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.15rem', color:c.c, marginBottom:4 }}><Counter target={c.m.replace(/[^0-9.]/g,'')||0} prefix={c.m.match(/^[₹+]/)?.[0]||''} suffix={c.m.match(/[%x]/)?.[0]||''}/></div>
                <div style={{ fontSize:'0.58rem', color:T.text, fontWeight:700, marginBottom:2, letterSpacing:'0.04em' }}>{c.t}</div>
                <div style={{ fontSize:'0.54rem', color:T.text2 }}>{c.s}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── INDUSTRY MARQUEE (ThinkToShare: 35+ Industries) ── */}
      <div style={{ padding:'16px 0', borderTop:`1px solid ${T.border}`, borderBottom:`1px solid ${T.border}`, background:T.bg2, overflow:'hidden' }}>
        <div style={{ fontSize:'0.68rem', fontWeight:700, color:T.text2, textAlign:'center', marginBottom:8, letterSpacing:'0.12em' }}>INDUSTRIES WE SERVE</div>
        <div ref={indRef} style={{ display:'flex', gap:28, whiteSpace:'nowrap', willChange:'transform' }}>
          {[...INDUSTRIES,...INDUSTRIES,...INDUSTRIES].map((c,i)=>(
            <span key={i} style={{ fontSize:'0.76rem', fontWeight:700, color:T.text2, flexShrink:0, padding:'4px 14px', background:T.card, borderRadius:999, border:`1px solid ${T.border}` }}>{c}</span>
          ))}
        </div>
      </div>

      {/* ── DEMO CATALOG (Acodez portfolio filter style) ── */}
      <section id="demos" style={{ padding:'80px 24px', background:T.bg2, borderTop:`1px solid ${T.border}` }}>
        <div style={{ maxWidth:1200, margin:'0 auto' }}>
          <div style={{ textAlign:'center', marginBottom:48 }}>
            <div style={{ display:'inline-block', padding:'4px 14px', background:T.goldBg, border:`1px solid ${T.goldBorder}`, borderRadius:999, fontFamily:"'Cinzel',serif", fontSize:'0.58rem', letterSpacing:'0.2em', color:T.gold, fontWeight:700, marginBottom:14 }}>◆ {DEMOS.length} PRODUCTS IN CATALOG</div>
            <h2 style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'clamp(1.6rem,4vw,2.5rem)', color:T.text, marginBottom:10 }}>
              Explore Our <span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b,#ea580c)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text' }}>Demo Products</span>
            </h2>
            <p style={{ color:T.text2, fontSize:'0.9rem', maxWidth:500, margin:'0 auto' }}>Filter by category · Click any card for features, pages & case study · Get instant quote</p>
          </div>

          {/* Category filter pills */}
          <div style={{ display:'flex', gap:8, flexWrap:'wrap', justifyContent:'center', marginBottom:44 }}>
            {CATS.map(c=>(
              <button key={c} onClick={()=>setCat(c)} style={{ padding:'8px 20px', borderRadius:999, border:`1.5px solid ${cat===c?'#f59e0b':T.border}`, background:cat===c?'linear-gradient(135deg,#b45309,#ea580c)':T.card, color:cat===c?'#fff':T.text2, cursor:'pointer', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.68rem', letterSpacing:'0.08em', transition:'all 0.22s', boxShadow:cat===c?'0 4px 14px rgba(180,83,9,0.3)':'none' }}>
                {c} {c==='All'?`(${DEMOS.length})`:`(${DEMOS.filter(d=>d.cat===c).length})`}
              </button>
            ))}
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(330px,1fr))', gap:22 }}>
            {filtered.map(d=><DCard key={d.id} d={d} T={T} dark={dark}/>)}
          </div>
        </div>
      </section>

      {/* ── PACKAGES (Webhopers + Dimakh pricing style) ── */}
      <section id="packages" style={{ padding:'80px 24px', background:T.bg, borderTop:`1px solid ${T.border}` }}>
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <div style={{ textAlign:'center', marginBottom:52 }}>
            <div style={{ display:'inline-block', padding:'4px 14px', background:T.goldBg, border:`1px solid ${T.goldBorder}`, borderRadius:999, fontFamily:"'Cinzel',serif", fontSize:'0.58rem', letterSpacing:'0.2em', color:T.gold, fontWeight:700, marginBottom:14 }}>◆ PRICING PACKAGES</div>
            <h2 style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'clamp(1.6rem,4vw,2.5rem)', color:T.text, marginBottom:10 }}>
              Transparent <span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b,#ea580c)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text' }}>Pricing.</span>
            </h2>
            <p style={{ color:T.text2, fontSize:'0.9rem', maxWidth:440, margin:'0 auto 16px' }}>No hidden costs. Fixed-price delivery. 60% upfront, 40% on completion.</p>
            <div style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'8px 20px', background:'rgba(34,197,94,0.08)', border:'1px solid rgba(34,197,94,0.2)', borderRadius:999, fontSize:'0.72rem', color:'#22c55e', fontWeight:700 }}>
              🎁 Free Domain Advice + 15-Day Money-Back Guarantee on All Plans
            </div>
          </div>

          <div className="grid3" style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:20 }}>
            {PACKAGES.map((p,i)=><PCard key={i} pkg={p} T={T} dark={dark}/>)}
          </div>

          {/* Add-ons */}
          <div style={{ marginTop:36, padding:'26px 30px', borderRadius:18, background:T.card, border:`1px solid ${T.border}` }}>
            <div style={{ fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.68rem', letterSpacing:'0.16em', color:T.gold, marginBottom:16 }}>◆ OPTIONAL ADD-ONS</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(195px,1fr))', gap:10 }}>
              {[['🤖','AI Chatbot (Claude)','₹8,000'],['📱','Mobile App Add-on','₹25,000'],['📊','Analytics Dashboard','₹10,000'],['🔒','Advanced Security','₹4,000'],['📧','Email Marketing Setup','₹3,500'],['☁️','Hosting 1 Year','₹5,500'],['📝','Content Writing (10pg)','₹5,000'],['🎨','Logo + Brand Kit','₹6,000']].map(([icon,name,price])=>(
                <div key={name} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 13px', borderRadius:10, background:T.bg3, border:`1px solid ${T.border}`, fontSize:'0.76rem', transition:'border 0.2s' }} onMouseEnter={e=>e.currentTarget.style.borderColor='rgba(245,158,11,0.3)'} onMouseLeave={e=>e.currentTarget.style.borderColor=T.border}>
                  <span style={{ color:T.text2 }}>{icon} {name}</span>
                  <span style={{ color:T.gold, fontWeight:700, fontFamily:"'Cinzel',serif", fontSize:'0.7rem', flexShrink:0, marginLeft:8 }}>{price}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── WHY ARVIKA (ThinkToShare benefits style) ── */}
      <section style={{ padding:'72px 24px', background:T.bg2, borderTop:`1px solid ${T.border}` }}>
        <div style={{ maxWidth:1200, margin:'0 auto' }}>
          <div style={{ textAlign:'center', marginBottom:48 }}>
            <div style={{ display:'inline-block', padding:'4px 14px', background:T.goldBg, border:`1px solid ${T.goldBorder}`, borderRadius:999, fontFamily:"'Cinzel',serif", fontSize:'0.58rem', letterSpacing:'0.2em', color:T.gold, fontWeight:700, marginBottom:14 }}>◆ WHY ARVIKA TECH</div>
            <h2 style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'clamp(1.5rem,3.5vw,2.2rem)', color:T.text }}>With Us Behind the Wheels, Growth Is the Only Option.</h2>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(235px,1fr))', gap:16 }}>
            {WHY.map(({i,t,s,c})=>(
              <div key={t} style={{ padding:'20px 18px', borderRadius:14, background:T.card, border:`1px solid ${T.border}`, transition:'all 0.25s' }} onMouseEnter={e=>{e.currentTarget.style.borderColor=`${c}35`;e.currentTarget.style.transform='translateY(-3px)'}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.transform='translateY(0)'}}>
                <div style={{ fontSize:'1.6rem', marginBottom:10 }}>{i}</div>
                <div style={{ fontWeight:700, fontSize:'0.88rem', color:T.text, marginBottom:5 }}>{t}</div>
                <div style={{ fontSize:'0.74rem', color:T.text2, lineHeight:1.65 }}>{s}</div>
              </div>
            ))}
          </div>

          {/* Awards / Trust badges (like Acodez, ThinkToShare) */}
          <div style={{ marginTop:48, padding:'24px 32px', borderRadius:18, background:T.card, border:`1px solid ${T.border}`, display:'flex', alignItems:'center', justifyContent:'center', gap:32, flexWrap:'wrap' }}>
            {[['⭐','4.9 / 5','Client Rating'],['🏆','Clutch','Top Agency'],['✅','100%','On-time Delivery'],['🔒','NDA','Confidential'],['🇮🇳','India','Made in India']].map(([icon,val,label])=>(
              <div key={label} style={{ textAlign:'center' }}>
                <div style={{ fontSize:'1.4rem', marginBottom:4 }}>{icon}</div>
                <div style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'0.88rem', color:T.gold }}>{val}</div>
                <div style={{ fontSize:'0.6rem', color:T.text2, fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase', marginTop:2 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── GET QUOTE (Dimakh + Webhopers form style) ── */}
      <section id="get-quote" style={{ padding:'80px 24px', background:T.bg, borderTop:`1px solid ${T.border}` }}>
        <div style={{ maxWidth:900, margin:'0 auto' }}>
          <div style={{ textAlign:'center', marginBottom:48 }}>
            <div style={{ display:'inline-block', padding:'4px 14px', background:T.goldBg, border:`1px solid ${T.goldBorder}`, borderRadius:999, fontFamily:"'Cinzel',serif", fontSize:'0.58rem', letterSpacing:'0.2em', color:T.gold, fontWeight:700, marginBottom:14 }}>◆ FREE CONSULTATION</div>
            <h2 style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'clamp(1.6rem,4vw,2.4rem)', color:T.text, marginBottom:10 }}>
              Get a <span style={{ backgroundImage:'linear-gradient(135deg,#f59e0b,#ea580c)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text' }}>Free Quote</span> Today
            </h2>
            <p style={{ color:T.text2, fontSize:'0.9rem' }}>CEO Kumar Abhinash personally responds within 2 hours with a detailed proposal.</p>
          </div>

          {!sent ? (
            <div className="cta-grid" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:48, alignItems:'start' }}>
              <div>
                {[['⚡','Free 30-min Consultation','Talk directly with CEO Kumar Abhinash'],['📋','Proposal in 24 Hours','Full scope, timeline & fixed pricing breakdown'],['💰','No Hidden Charges','What we quote is exactly what you pay'],['🔒','NDA Available','Your idea stays completely confidential'],['📞','WhatsApp Preferred','Instant responses on WhatsApp']].map(([icon,title,sub])=>(
                  <div key={title} style={{ display:'flex', gap:14, padding:'14px 0', borderBottom:`1px solid ${T.border}` }}>
                    <div style={{ width:42, height:42, borderRadius:12, background:T.goldBg, border:`1px solid ${T.goldBorder}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.1rem', flexShrink:0 }}>{icon}</div>
                    <div><div style={{ fontWeight:700, fontSize:'0.86rem', color:T.text, marginBottom:3 }}>{title}</div><div style={{ fontSize:'0.72rem', color:T.text2 }}>{sub}</div></div>
                  </div>
                ))}
                <div style={{ marginTop:20, padding:'16px 18px', borderRadius:14, background:'rgba(34,197,94,0.07)', border:'1px solid rgba(34,197,94,0.18)', display:'flex', alignItems:'center', gap:14 }}>
                  <span style={{ fontSize:'1.8rem' }}>💬</span>
                  <div style={{ flex:1 }}><div style={{ fontWeight:700, fontSize:'0.84rem', color:'#22c55e', marginBottom:3 }}>Prefer WhatsApp?</div><div style={{ fontSize:'0.72rem', color:T.text2 }}>Chat now for instant response</div></div>
                  <a href="https://wa.me/91XXXXXXXXXX" target="_blank" rel="noreferrer" style={{ padding:'8px 16px', borderRadius:9, background:'#22c55e', color:'#fff', textDecoration:'none', fontWeight:700, fontSize:'0.68rem', fontFamily:"'Cinzel',serif", letterSpacing:'0.04em', flexShrink:0 }}>Chat Now</a>
                </div>
              </div>

              <div style={{ padding:36, borderRadius:22, background:T.card, border:`1px solid ${T.border}`, boxShadow:dark?'0 24px 60px rgba(0,0,0,0.4)':'0 24px 60px rgba(0,0,0,0.06)' }}>
                <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:13 }}>
                  {[['name','Full Name *','text','Your name'],['phone','Phone *','tel','+91 XXXXXXXXXX'],['email','Email *','email','your@email.com']].map(([k,label,type,ph])=>(
                    <div key={k}>
                      <div style={{ fontSize:'0.62rem', fontWeight:700, color:T.text2, marginBottom:5, letterSpacing:'0.08em', textTransform:'uppercase' }}>{label}</div>
                      <input style={inp} type={type} placeholder={ph} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})} required={label.includes('*')} onFocus={fo} onBlur={bl}/>
                    </div>
                  ))}
                  <div>
                    <div style={{ fontSize:'0.62rem', fontWeight:700, color:T.text2, marginBottom:5, letterSpacing:'0.08em', textTransform:'uppercase' }}>Interested In</div>
                    <select style={inp} value={form.interest} onChange={e=>setForm({...form,interest:e.target.value})} onFocus={fo} onBlur={bl}>
                      <option value="">Select product / service</option>
                      {DEMOS.map(d=><option key={d.id} value={d.title}>{d.title}</option>)}
                      {PACKAGES.map(p=><option key={p.name} value={p.name+' Package'}>{p.name} Package</option>)}
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize:'0.62rem', fontWeight:700, color:T.text2, marginBottom:5, letterSpacing:'0.08em', textTransform:'uppercase' }}>Budget Range</div>
                    <select style={inp} value={form.budget} onChange={e=>setForm({...form,budget:e.target.value})} onFocus={fo} onBlur={bl}>
                      <option value="">Select your budget</option>
                      {['Under ₹15,000','₹15k – ₹30k','₹30k – ₹60k','₹60k – ₹1 Lakh','Above ₹1 Lakh','Let\'s Discuss'].map(b=><option key={b}>{b}</option>)}
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize:'0.62rem', fontWeight:700, color:T.text2, marginBottom:5, letterSpacing:'0.08em', textTransform:'uppercase' }}>Project Brief</div>
                    <textarea style={{ ...inp, minHeight:80, resize:'vertical' }} placeholder="Briefly describe your requirements..." value={form.message} onChange={e=>setForm({...form,message:e.target.value})} onFocus={fo} onBlur={bl}/>
                  </div>
                  <button type="submit" disabled={sending} style={{ padding:'13px', borderRadius:10, background:sending?'rgba(180,83,9,0.4)':'linear-gradient(135deg,#b45309,#ea580c)', color:'#fff', border:'none', cursor:sending?'not-allowed':'pointer', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.78rem', letterSpacing:'0.06em', boxShadow:'0 6px 20px rgba(180,83,9,0.3)', transition:'all 0.25s', marginTop:4 }} onMouseEnter={e=>{if(!sending)e.currentTarget.style.transform='translateY(-2px)'}} onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
                    {sending?'⏳ Sending...':'🚀 Get Free Quote →'}
                  </button>
                  <div style={{ textAlign:'center', fontSize:'0.68rem', color:T.text3 }}>Response within 2 hours · 100% confidential · No spam</div>
                </form>
              </div>
            </div>
          ) : (
            <div style={{ textAlign:'center', padding:'60px 24px', background:T.card, borderRadius:22, border:`1px solid ${T.border}` }}>
              <div style={{ fontSize:'4rem', marginBottom:18 }}>🎉</div>
              <h3 style={{ fontFamily:"'Cinzel',serif", fontWeight:900, fontSize:'1.5rem', color:T.gold, marginBottom:10 }}>Quote Request Received!</h3>
              <p style={{ color:T.text2, fontSize:'0.9rem', maxWidth:400, margin:'0 auto 24px', lineHeight:1.8 }}>Kumar Abhinash will personally respond within <strong style={{ color:T.text }}>2 hours</strong> with a detailed proposal.</p>
              <button onClick={()=>setSent(false)} style={{ padding:'11px 24px', borderRadius:10, border:`1.5px solid ${T.goldBorder}`, background:T.goldBg, color:T.gold, cursor:'pointer', fontFamily:"'Cinzel',serif", fontWeight:700, fontSize:'0.75rem', letterSpacing:'0.06em' }}>Submit Another</button>
            </div>
          )}
        </div>
      </section>

      {/* Footer strip */}
      <div style={{ padding:'22px 24px', background:dark?'#060710':'#0f172a', textAlign:'center', borderTop:'1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ color:'rgba(255,255,255,0.28)', fontSize:'0.75rem' }}>
          © 2026 ARVIKA Tech — Catalog & Demo Center &nbsp;|&nbsp;
          <Link to="/" style={{ color:'#fbbf24', textDecoration:'none' }}>← Back to Home</Link>
        </div>
      </div>

      <style>{`
        @keyframes blk{0%,100%{opacity:1}50%{opacity:0.15}}
        @media(max-width:960px){
          .grid6{grid-template-columns:repeat(3,1fr)!important}
          .grid3{grid-template-columns:1fr!important}
          .cta-grid{grid-template-columns:1fr!important}
          .pkg-grid{grid-template-columns:1fr!important}
          .case-acc{grid-template-columns:1fr!important}
          .why-grid{grid-template-columns:repeat(2,1fr)!important}
          .trust-grid{grid-template-columns:repeat(2,1fr)!important}
        }
        @media(max-width:600px){
          .grid6{grid-template-columns:repeat(2,1fr)!important}
          .why-grid{grid-template-columns:1fr!important}
          .trust-grid{grid-template-columns:repeat(2,1fr)!important}
          .pkg-grid{grid-template-columns:1fr!important}
          section{padding-left:14px!important;padding-right:14px!important}
          h2{font-size:clamp(1.3rem,6vw,2rem)!important}
          .card-tabs{flex-wrap:wrap!important;gap:6px!important}
          .metrics-strip{grid-template-columns:repeat(2,1fr)!important}
          .addon-grid{grid-template-columns:1fr!important}
          .quote-grid{grid-template-columns:1fr!important}
          .case-acc{grid-template-columns:1fr!important}
          .cta-grid{flex-direction:column!important;gap:10px!important}
          .cta-grid a,.cta-grid button{width:100%!important;text-align:center!important;justify-content:center!important}
        }
        @media(max-width:400px){
          .grid6{grid-template-columns:1fr!important}
          h2{font-size:1.3rem!important}
        }
      `}</style>
    </div>
  )
}
