const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { query, getOne, getMany } = require('../db');
const { auth, isCEO } = require('../middleware/auth');
const { uploadAvatar } = require('../config/cloudinary');

const safe = ({ password, ...u }) => u;

// GET ALL (CEO) — supports ?role= filter
router.get('/', auth, isCEO, async (req, res) => {
  try {
    const { role } = req.query;
    const rows = role
      ? await getMany(`SELECT * FROM users WHERE role=$1 ORDER BY created_at DESC`, [role])
      : await getMany(`SELECT * FROM users ORDER BY created_at DESC`);
    res.json(rows.map(safe));
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET TEAM
router.get('/team', auth, isCEO, async (req, res) => {
  try {
    const rows = await getMany(`SELECT * FROM users WHERE role IN ('TEAM','HR') AND active=true ORDER BY name`);
    res.json(rows.map(safe));
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET CLIENTS
router.get('/clients', auth, isCEO, async (req, res) => {
  try {
    const rows = await getMany(`SELECT * FROM users WHERE role='CLIENT' ORDER BY name`);
    res.json(rows.map(safe));
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// UPDATE AVATAR (Cloudinary)
router.post('/avatar', auth, uploadAvatar.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error:'No file uploaded' });
    const avatarUrl = req.file.path;
    const user = await getOne(`UPDATE users SET avatar=$1, updated_at=NOW() WHERE id=$2 RETURNING *`, [avatarUrl, req.user.id]);
    res.json(safe(user));
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// UPDATE USER (CEO)
router.put('/:id', auth, isCEO, async (req, res) => {
  try {
    const { password, ...rest } = req.body;
    const sets = []; const vals = [];
    let i = 1;
    Object.entries(rest).forEach(([k, v]) => {
      const col = k.replace(/([A-Z])/g, '_$1').toLowerCase();
      sets.push(`${col}=$${i++}`); vals.push(v);
    });
    if (password) { sets.push(`password=$${i++}`); vals.push(bcrypt.hashSync(password, 10)); }
    sets.push(`updated_at=NOW()`);
    vals.push(req.params.id);
    const user = await getOne(`UPDATE users SET ${sets.join(',')} WHERE id=$${i} RETURNING *`, vals);
    if (!user) return res.status(404).json({ error:'Not found' });
    res.json(safe(user));
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// DELETE USER (CEO)
router.delete('/:id', auth, isCEO, async (req, res) => {
  try {
    await query(`DELETE FROM users WHERE id=$1`, [req.params.id]);
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
