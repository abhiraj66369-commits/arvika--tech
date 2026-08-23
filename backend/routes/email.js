const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { query, getOne, getMany } = require('../db');
const { auth, isCEO } = require('../middleware/auth');
const { uploadEmailAttach } = require('../config/cloudinary');
const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

// const nodemailer = require('nodemailer');

// const transporter = nodemailer.createTransport({
//   service: 'gmail',
//   auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
// });

function emailTemplate(body, senderName = 'Kumar Abhinash') {
  return `
  <div style="font-family:'Segoe UI',sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
    <div style="background:linear-gradient(135deg,#b45309,#ea580c);padding:28px 32px;text-align:center">
      <div style="color:#fff;font-size:1.5rem;font-weight:900;letter-spacing:0.08em;font-family:Georgia,serif">ARVIKA TECH</div>
      <div style="color:rgba(255,255,255,0.75);font-size:0.78rem;margin-top:4px;letter-spacing:0.12em">EMPOWERING BHARAT</div>
    </div>
    <div style="padding:32px">
      ${body.replace(/\n/g,'<br>')}
    </div>
    <div style="background:#f8fafc;padding:20px 32px;border-top:1px solid #e2e8f0;text-align:center">
      <div style="color:#475569;font-size:0.82rem;font-weight:700">${senderName} — Founder & CEO, ARVIKA Tech</div>
      <div style="color:#94a3b8;font-size:0.75rem;margin-top:4px">📧 abhiraj66369@gmail.com &nbsp;·&nbsp; 🌐 arvikatech.vercel.app</div>
      <div style="color:#cbd5e1;font-size:0.7rem;margin-top:8px">Built in India 🇮🇳 for the World</div>
    </div>
  </div>`;
}

// SEND EMAIL
router.post('/send', auth, isCEO, uploadEmailAttach.array('attachments', 10), async (req, res) => {
  try {
    const { toEmail, toName, toUserId, subject, body } = req.body;
    if (!toEmail || !subject || !body) return res.status(400).json({ error:'toEmail, subject, body required' });

    const attachments = (req.files || []).map(f => ({
      url: f.path, name: f.originalname, type: f.mimetype, size: f.size,
      filename: f.originalname, path: f.path
    }));

    // Send via nodemailer
    // if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    //   await transporter.sendMail({
    //     from: `"ARVIKA Tech — ${req.user.name}" <${process.env.EMAIL_USER}>`,
    //     to: toEmail,
    //     subject,
    //     html: emailTemplate(body, req.user.name),
    //     attachments: attachments.map(a => ({ filename: a.name, path: a.path }))
    //   });
    // }

    // Send via Resend
    // Send via Resend
if (!process.env.RESEND_API_KEY) {
  throw new Error('RESEND_API_KEY is not configured');
}

const { data: resendData, error: resendError } = await resend.emails.send({
  from: `ARVIKA Tech <${process.env.EMAIL_FROM}>`,
  to: [toEmail],
  subject,
  html: emailTemplate(body, req.user.name),
  attachments: attachments.map(a => ({
    filename: a.name,
    path: a.path
  }))
});

if (resendError) {
  throw new Error(resendError.message || 'Resend email failed');
}

    // Store in DB
    const stored = attachments.map(a => ({ url:a.url, name:a.name, type:a.type }));
    const email = await getOne(
      `INSERT INTO emails (id,sender_id,sender_name,to_email,to_name,to_user_id,subject,body,attachments,status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'sent') RETURNING *`,
      [uuidv4(), req.user.id, req.user.name, toEmail, toName||'', toUserId||null, subject, body, JSON.stringify(stored)]
    );

    res.json({ success:true, email });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET EMAIL HISTORY
router.get('/history', auth, isCEO, async (req, res) => {
  try {
    const rows = await getMany(`SELECT * FROM emails ORDER BY created_at DESC LIMIT 200`);
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET CONTACTS (users with email)
router.get('/contacts', auth, isCEO, async (req, res) => {
  try {
    const rows = await getMany(`SELECT id,name,email,role,designation FROM users WHERE active=true ORDER BY name`);
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// DELETE EMAIL FROM HISTORY
router.delete('/:id', auth, isCEO, async (req, res) => {
  try {
    await query(`DELETE FROM emails WHERE id=$1`, [req.params.id]);
    res.json({ success:true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
