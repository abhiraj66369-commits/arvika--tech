const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { query, getOne, getMany } = require('../db');
const { auth } = require('../middleware/auth');
const { uploadAvatar, uploadDoc } = require('../config/cloudinary');

const JWT_SECRET = process.env.JWT_SECRET || 'arvika_secret_2026';
const sign = (user) => jwt.sign({ id:user.id, name:user.name, email:user.email, role:user.role }, JWT_SECRET, { expiresIn:'7d' });
const safe = ({ password, ...u }) => u;

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await getOne(`SELECT * FROM users WHERE LOWER(email)=LOWER($1)`, [email]);
    if (!user) return res.status(400).json({ error:'User not found' });
    if (!bcrypt.compareSync(password, user.password)) return res.status(400).json({ error:'Wrong password' });
    if (!user.active) return res.status(403).json({ error:'Account pending approval. Contact CEO.' });
    res.json({ token: sign(user), user: safe(user) });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// REGISTER CLIENT
router.post('/register-client', async (req, res) => {
  try {
    const { name, email, password, phone, company, address } = req.body;
    if (!name||!email||!password) return res.status(400).json({ error:'Required fields missing' });
    const exists = await getOne(`SELECT id FROM users WHERE LOWER(email)=LOWER($1)`, [email]);
    if (exists) return res.status(400).json({ error:'Email already registered' });
    const hash = bcrypt.hashSync(password, 10);
    const user = await getOne(
      `INSERT INTO users (id,name,email,password,phone,company,address,role,active,approval_status) VALUES ($1,$2,$3,$4,$5,$6,$7,'CLIENT',true,'APPROVED') RETURNING *`,
      [uuidv4(), name, email, hash, phone||'', company||'', address||'']
    );
    res.json({ token: sign(user), user: safe(user) });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// REGISTER EMPLOYEE (with Cloudinary uploads)
router.post('/register-employee',
  uploadDoc.fields([{ name:'identityProof', maxCount:1 }, { name:'employeeImage', maxCount:1 }]),
  async (req, res) => {
    try {
      const { name, email, password, phone, role, gender, dob, designation } = req.body;
      if (!name||!email||!password||!phone) return res.status(400).json({ error:'Required fields missing' });
      const exists = await getOne(`SELECT id FROM users WHERE LOWER(email)=LOWER($1)`, [email]);
      if (exists) return res.status(400).json({ error:'Email already registered' });

      const identityProof = req.files?.identityProof?.[0]?.path || '';
      const employeeImage = req.files?.employeeImage?.[0]?.path || '';

      await query(
        `INSERT INTO users (id,name,email,password,phone,role,gender,dob,designation,identity_proof,employee_image,active,approval_status,salary)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,false,'PENDING',0)`,
        [uuidv4(), name, email, bcrypt.hashSync(password,10), phone, role||'TEAM', gender||'', dob||null, designation||role||'Employee', identityProof, employeeImage]
      );

      // Notify CEO
      const ceo = await getOne(`SELECT id FROM users WHERE role='CEO' LIMIT 1`);
      if (ceo) {
        await query(`INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'EMPLOYEE_REG',$3,$4)`,
          [uuidv4(), ceo.id, `New Employee Registration: ${name}`, `${designation||role} — Pending Approval`]);
      }
      res.json({ success:true, message:'Registration submitted! CEO will review within 24 hours.' });
    } catch(err) { res.status(500).json({ error: err.message }); }
  }
);

// ADD MEMBER (CEO)
router.post('/add-member', auth,
  uploadDoc.fields([{ name:'identityProof', maxCount:1 }, { name:'employeeImage', maxCount:1 }]),
  async (req, res) => {
    try {
      if (req.user.role !== 'CEO') return res.status(403).json({ error:'CEO only' });
      const { name, email, password, role, phone, designation, salary, joinDate, gender, dob } = req.body;
      if (!name||!email||!password||!role) return res.status(400).json({ error:'Required fields missing' });
      const exists = await getOne(`SELECT id FROM users WHERE LOWER(email)=LOWER($1)`, [email]);
      if (exists) return res.status(400).json({ error:'Email already exists' });

      const identityProof = req.files?.identityProof?.[0]?.path || '';
      const employeeImage = req.files?.employeeImage?.[0]?.path || '';

      const user = await getOne(
        `INSERT INTO users (id,name,email,password,role,phone,designation,salary,join_date,gender,dob,identity_proof,employee_image,active,approval_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true,'APPROVED') RETURNING *`,
        [uuidv4(), name, email, bcrypt.hashSync(password,10), role, phone||'', designation||'', Number(salary)||0, joinDate||new Date().toISOString().split('T')[0], gender||'', dob||null, identityProof, employeeImage]
      );
      res.json(safe(user));
    } catch(err) { res.status(500).json({ error: err.message }); }
  }
);

// APPROVE/REJECT EMPLOYEE
router.patch('/approve/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'CEO') return res.status(403).json({ error:'CEO only' });
    const { salary, active } = req.body;
    const approved = active !== false;
    const user = await getOne(
      `UPDATE users SET active=$1, approval_status=$2, salary=$3, updated_at=NOW() WHERE id=$4 RETURNING *`,
      [approved, approved?'APPROVED':'REJECTED', Number(salary)||0, req.params.id]
    );
    if (!user) return res.status(404).json({ error:'Not found' });
    await query(`INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'account',$3,$4)`,
      [uuidv4(), req.params.id, approved?'✅ Account Approved!':'❌ Registration Not Approved', approved?'You can now login to ARVIKA Tech dashboard.':'Please contact CEO for more info.']);
    res.json(safe(user));
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET ME
router.get('/me', auth, async (req, res) => {
  try {
    const user = await getOne(`SELECT * FROM users WHERE id=$1`, [req.user.id]);
    if (!user) return res.status(404).json({ error:'Not found' });
    res.json(safe(user));
  } catch(err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
