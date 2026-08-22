import React, { useState, useRef, useEffect } from 'react'

const QUICK = [
  'How to login?', 'View packages & pricing', 'Contact Kumar', 'What services do you offer?', 'How long does it take?', 'Register as client'
]

const KB = [
  { q: ['login', 'signin', 'sign in', 'password', 'access'], a: 'To login:\n1. Click the **Login** button in navbar\n2. Select your role: CEO / Employee / Client\n3. Enter your email & password\n\nNew client? Click **Client Register** to create your account!' },
  { q: ['register', 'signup', 'new account', 'create account', 'join'], a: '**New to ARVIKA Tech?**\n\n• **Clients** → Click "Client Register" in navbar\n• **Employees** → Click "Employee Register" in navbar\n• Fill your details & you\'re in!\n\nCEO Kumar personally reviews all registrations within 2 hours.' },
  { q: ['price', 'cost', 'pricing', 'package', 'plan', 'how much', 'charge'], a: '**Our Packages:**\n\n🚀 **Starter** — ₹8,999 (was ₹18,000)\n• 5 pages, 7-day delivery\n\n⚡ **Professional** — ₹26,999 (was ₹55,000)\n• 10 pages + admin, 14 days (BEST VALUE)\n\n👑 **Enterprise** — ₹64,999 (was ₹1,40,000)\n• Unlimited + Mobile App + AI\n\nAll packages include free consultation! View /catalog for details.' },
  { q: ['service', 'what do you', 'what can you', 'build', 'develop', 'make'], a: '**ARVIKA Tech builds:**\n\n🌐 Web Development (React, Node.js)\n📱 Mobile Apps (iOS + Android)\n🤖 AI Integration (Claude, GPT-4)\n⚡ SaaS Products\n🎨 UI/UX Design\n🔗 APIs & Backends\n🎓 EdTech Platforms\n🛒 eCommerce Stores\n\nWe\'ve generated ₹1,35,000 real revenue for clients!' },
  { q: ['time', 'how long', 'delivery', 'duration', 'days', 'week'], a: '**Delivery Timeline:**\n\n• Simple Website → 7-14 days\n• Complex App → 2-4 weeks\n• Mobile App → 4-6 weeks\n• AI SaaS → 3-5 weeks\n\n⚡ **Guaranteed delivery or refund!**\nKumar Abhinash personally ensures on-time delivery.' },
  { q: ['contact', 'reach', 'talk', 'call', 'whatsapp', 'email', 'phone'], a: '**Contact Kumar Abhinash (CEO):**\n\n📧 abhiraj66369@gmail.com\n💬 WhatsApp: +91 XXXXXXXXXX\n🌐 arvikatech.vercel.app\n\n⏱ Response within **2 hours** guaranteed!\nYou can also fill the contact form on the homepage.' },
  { q: ['demo', 'example', 'sample', 'portfolio', 'work', 'catalog'], a: '**See Our Work:**\n\n🎓 Target Elite Classes LMS — LIVE at tec-lms.vercel.app\n• ₹1,35,000 revenue generated\n• 700+ active students\n• Built in 60 days!\n\nVisit **/catalog** to see all 10 demo products with features, pages & case studies.' },
  { q: ['ai', 'chatbot', 'gpt', 'claude', 'artificial intelligence', 'automation'], a: '**AI Integration by ARVIKA:**\n\n🤖 Claude AI / GPT-4 chatbots\n📊 Smart data analysis\n⚡ Workflow automation\n🔮 Predictive analytics\n📝 Content generation\n\nWe\'ve built AI tools with **91.3% accuracy** out of the box! Ask about our AI SaaS package.' },
  { q: ['payment', 'upi', 'razorpay', 'refund', 'money', 'invoice', 'gst'], a: '**Payment Policy:**\n\n💳 UPI / Razorpay accepted\n📋 60% upfront, 40% on completion\n🧾 GST invoices provided\n♻️ 15-day money-back guarantee\n🔒 100% secure payments\n\nNo hidden charges. Fixed-price quotes only!' },
  { q: ['security', 'nda', 'confidential', 'private', 'safe', 'ownership', 'code'], a: '**Security & Ownership:**\n\n🔒 NDA available on request\n👑 100% source code ownership\n🛡️ JWT authentication\n📁 No vendor lock-in\n🔐 Encrypted data storage\n\nYour idea stays completely confidential. You own everything!' },
]

function parseMarkdown(text) {
  return text.split('\n').map((line, i) => {
    const bold = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    const isPoint = line.trim().startsWith('•') || line.trim().startsWith('🚀') || line.trim().startsWith('⚡') || line.trim().startsWith('👑') || line.trim().startsWith('🌐') || line.trim().startsWith('📱') || line.trim().startsWith('🤖') || line.trim().startsWith('🎓') || line.trim().startsWith('🛒') || line.trim().startsWith('📧') || line.trim().startsWith('💬') || line.trim().startsWith('🌐')
    return <p key={i} style={{ margin: isPoint ? '3px 0' : '5px 0', paddingLeft: isPoint ? 4 : 0 }} dangerouslySetInnerHTML={{ __html: bold || '&nbsp;' }} />
  })
}

function getReply(msg) {
  const lower = msg.toLowerCase()
  const greet = ['hi', 'hello', 'hey', 'namaste', 'hii', 'good morning', 'good evening']
  if (greet.some(g => lower.includes(g))) return 'Namaste! 🙏 Welcome to **ARVIKA Tech**!\n\nI\'m your AI assistant. How can I help you today?\n\nYou can ask me about:\n• Services & pricing\n• How to login/register\n• Contact & delivery time\n• Our demo products'
  for (const item of KB) {
    if (item.q.some(q => lower.includes(q))) return item.a
  }
  return 'I\'m not sure about that specific question! 🤔\n\nBut I can help you with:\n• **Services & Packages** → Ask about pricing\n• **Login/Register** → Ask how to access\n• **Contact** → Reach Kumar directly\n• **Demo Products** → See our catalog\n\nOr **WhatsApp Kumar** directly for instant help! 💬'
}

export default function AIChat({ dark, T }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'Namaste! 🙏 I\'m ARVI — your ARVIKA Tech AI assistant!\n\nHow can I help you today? Ask me anything about our services, pricing, or how to get started!' }
  ])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const bottomRef = useRef()
  const inputRef = useRef()

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, open])

  const send = (msg) => {
    const text = msg || input.trim()
    if (!text) return
    setMessages(m => [...m, { from: 'user', text }])
    setInput('')
    setTyping(true)
    setTimeout(() => {
      setMessages(m => [...m, { from: 'bot', text: getReply(text) }])
      setTyping(false)
    }, 800 + Math.random() * 600)
  }

  return (
    <>
      {/* Floating button */}
      <button onClick={() => setOpen(o => !o)} style={{ position: 'fixed', bottom: 100, right: 28, width: 56, height: 56, borderRadius: '50%', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', border: 'none', cursor: 'pointer', fontSize: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 997, boxShadow: '0 6px 24px rgba(124,58,237,0.45)', transition: 'all 0.3s', transform: open ? 'rotate(20deg)' : 'rotate(0deg)' }}
        title="Chat with ARVI AI">
        {open ? '✕' : '🤖'}
      </button>

      {/* Chat window */}
      {open && (
        <div style={{ position: 'fixed', bottom: 170, right: 28, width: 360, height: 520, borderRadius: 20, background: dark ? '#0f1018' : '#ffffff', border: `1px solid ${dark ? 'rgba(124,58,237,0.3)' : 'rgba(124,58,237,0.2)'}`, boxShadow: '0 24px 60px rgba(0,0,0,0.4)', zIndex: 996, display: 'flex', flexDirection: 'column', overflow: 'hidden', animation: 'popIn 0.3s cubic-bezier(0.34,1.56,0.64,1) both' }}>

          {/* Header */}
          <div style={{ padding: '14px 18px', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>🤖</div>
            <div>
              <div style={{ fontFamily: "'Cinzel',serif", fontWeight: 900, fontSize: '0.85rem', color: '#fff' }}>ARVI — AI Assistant</div>
              <div style={{ fontSize: '0.62rem', color: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 6px #22c55e' }} /> Always online · ARVIKA Tech
              </div>
            </div>
            <button onClick={() => setOpen(false)} style={{ marginLeft: 'auto', background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', borderRadius: '50%', width: 28, height: 28, cursor: 'pointer', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.from === 'user' ? 'flex-end' : 'flex-start' }}>
                {m.from === 'bot' && <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem', flexShrink: 0, marginRight: 8, marginTop: 2 }}>🤖</div>}
                <div style={{ maxWidth: '78%', padding: '10px 13px', borderRadius: m.from === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px', background: m.from === 'user' ? 'linear-gradient(135deg,#7c3aed,#a855f7)' : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'), color: m.from === 'user' ? '#fff' : (dark ? '#f1f5f9' : '#0f172a'), fontSize: '0.78rem', lineHeight: 1.55 }}>
                  {parseMarkdown(m.text)}
                </div>
              </div>
            ))}
            {typing && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem' }}>🤖</div>
                <div style={{ padding: '10px 14px', borderRadius: '16px 16px 16px 4px', background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', display: 'flex', gap: 4, alignItems: 'center' }}>
                  {[0, 1, 2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#a855f7', animation: `bounce 1s ease infinite ${i * 0.15}s` }} />)}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick replies */}
          <div style={{ padding: '8px 12px', display: 'flex', gap: 6, flexWrap: 'wrap', borderTop: `1px solid ${dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`, flexShrink: 0 }}>
            {QUICK.slice(0, 3).map(q => (
              <button key={q} onClick={() => send(q)} style={{ padding: '4px 10px', borderRadius: 999, border: '1px solid rgba(124,58,237,0.3)', background: 'rgba(124,58,237,0.08)', color: '#a855f7', cursor: 'pointer', fontSize: '0.62rem', fontWeight: 700, transition: 'all 0.2s', whiteSpace: 'nowrap' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(124,58,237,0.15)'} onMouseLeave={e => e.currentTarget.style.background = 'rgba(124,58,237,0.08)'}>
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <div style={{ padding: '10px 12px', borderTop: `1px solid ${dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`, display: 'flex', gap: 8, flexShrink: 0 }}>
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
              placeholder="Ask ARVI anything..."
              style={{ flex: 1, padding: '9px 13px', borderRadius: 20, border: `1.5px solid ${dark ? 'rgba(124,58,237,0.2)' : 'rgba(124,58,237,0.15)'}`, background: dark ? 'rgba(255,255,255,0.05)' : 'rgba(124,58,237,0.04)', color: dark ? '#f1f5f9' : '#0f172a', fontSize: '0.82rem', outline: 'none' }}
              onFocus={e => e.target.style.borderColor = '#a855f7'}
              onBlur={e => e.target.style.borderColor = dark ? 'rgba(124,58,237,0.2)' : 'rgba(124,58,237,0.15)'}
            />
            <button onClick={() => send()} disabled={!input.trim()} style={{ width: 38, height: 38, borderRadius: '50%', background: input.trim() ? 'linear-gradient(135deg,#7c3aed,#a855f7)' : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'), border: 'none', cursor: input.trim() ? 'pointer' : 'not-allowed', color: '#fff', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s' }}>
              ➤
            </button>
          </div>
        </div>
      )}

      <style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
    </>
  )
}
