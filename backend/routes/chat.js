const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { query, getOne, getMany } = require('../db');
const { auth } = require('../middleware/auth');
const { uploadChatFile } = require('../config/cloudinary');

// GET USERS TO CHAT WITH
router.get('/users/list', auth, async (req, res) => {
  try {
    const uid = req.user.id; const role = req.user.role;
    let rows;
    if (role === 'CEO') {
      rows = await getMany(`SELECT id,name,role,avatar,designation FROM users WHERE id!=$1 AND active=true ORDER BY name`, [uid]);
    } else if (role === 'CLIENT') {
      rows = await getMany(`SELECT id,name,role,avatar,designation FROM users WHERE role='CEO'`, []);
    } else {
      rows = await getMany(`SELECT id,name,role,avatar,designation FROM users WHERE id!=$1 AND active=true AND role IN ('CEO','TEAM','HR') ORDER BY name`, [uid]);
    }
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET CONVERSATIONS LIST
router.get('/conversations', auth, async (req, res) => {
  try {
    const uid = req.user.id;
    const rows = await getMany(`
      SELECT DISTINCT ON (other_id) other_id,
        u.name, u.role, u.avatar,
        m.text as last_text, m.created_at as last_time,
        (SELECT COUNT(*) FROM messages WHERE receiver_id=$1 AND sender_id=other_id AND read=false) as unread
      FROM (
        SELECT CASE WHEN sender_id=$1 THEN receiver_id ELSE sender_id END as other_id,
               sender_id, receiver_id, text, created_at
        FROM messages WHERE sender_id=$1 OR receiver_id=$1
        ORDER BY created_at DESC
      ) m
      JOIN users u ON u.id = m.other_id
      ORDER BY other_id, last_time DESC
    `, [uid]);
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET MESSAGES WITH USER
router.get('/:otherId', auth, async (req, res) => {
  try {
    const uid = req.user.id; const oid = req.params.otherId;
    const rows = await getMany(`
      SELECT * FROM messages
      WHERE (sender_id=$1 AND receiver_id=$2) OR (sender_id=$2 AND receiver_id=$1)
      ORDER BY created_at ASC
    `, [uid, oid]);

    // Mark as read
    await query(`UPDATE messages SET read=true WHERE receiver_id=$1 AND sender_id=$2 AND read=false`, [uid, oid]);
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// SEND TEXT MESSAGE
router.post('/', auth, async (req, res) => {
  try {
    const { receiverId, text } = req.body;
    if (!receiverId || !text?.trim()) return res.status(400).json({ error:'receiverId and text required' });
    const receiver = await getOne(`SELECT id,name,role FROM users WHERE id=$1`, [receiverId]);
    if (!receiver) return res.status(404).json({ error:'Receiver not found' });

    const msg = await getOne(
      `INSERT INTO messages (id,sender_id,sender_name,sender_role,receiver_id,receiver_name,text,read)
       VALUES ($1,$2,$3,$4,$5,$6,$7,false) RETURNING *`,
      [uuidv4(), req.user.id, req.user.name, req.user.role, receiverId, receiver.name, text.trim()]
    );

    await query(`INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'message',$3,$4)`,
      [uuidv4(), receiverId, `New message from ${req.user.name}`, text.trim().slice(0,80)]);

    res.json(msg);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// SEND FILE (Cloudinary)
router.post('/file', auth, uploadChatFile.single('file'), async (req, res) => {
  try {
    const { receiverId } = req.body;
    if (!receiverId || !req.file) return res.status(400).json({ error:'receiverId and file required' });
    const receiver = await getOne(`SELECT id,name FROM users WHERE id=$1`, [receiverId]);
    if (!receiver) return res.status(404).json({ error:'Receiver not found' });

    const fileUrl = req.file.path;
    const fileType = req.file.mimetype.startsWith('video/') ? 'video' : req.file.mimetype === 'application/pdf' ? 'pdf' : 'image';
    const fileName = req.file.originalname || 'file';

    const msg = await getOne(
      `INSERT INTO messages (id,sender_id,sender_name,sender_role,receiver_id,receiver_name,file_url,file_type,file_name,read)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,false) RETURNING *`,
      [uuidv4(), req.user.id, req.user.name, req.user.role, receiverId, receiver.name, fileUrl, fileType, fileName]
    );

    await query(`INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'message',$3,$4)`,
      [uuidv4(), receiverId, `File shared by ${req.user.name}`, `📎 ${fileType === 'pdf' ? 'PDF' : fileType === 'video' ? 'Video' : 'Image'}: ${fileName}`]);

    res.json(msg);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;

// ── PROJECT CHAT MESSAGES ──

// GET project messages (role-based visibility)
router.get('/project/:projectId', auth, async (req, res) => {
  try {
    const uid = req.user.id; const role = req.user.role;
    const pid = req.params.projectId;
    
    // CEO sees all project messages
    // Team sees messages where they are sender or receiver (or broadcast)
    // Client sees only messages sent to them or broadcast to project
    let rows;
    if (role === 'CEO') {
      rows = await getMany(`SELECT * FROM project_messages WHERE project_id=$1 ORDER BY created_at ASC`, [pid]);
    } else if (role === 'CLIENT') {
      // Client sees messages sent to them or general project updates
      rows = await getMany(`SELECT * FROM project_messages WHERE project_id=$1 AND (receiver_id=$2 OR receiver_id IS NULL) ORDER BY created_at ASC`, [pid, uid]);
    } else {
      // Team members see all team messages
      rows = await getMany(`SELECT * FROM project_messages WHERE project_id=$1 AND (receiver_id IS NULL OR sender_id=$2 OR receiver_id=$2) ORDER BY created_at ASC`, [pid, uid]);
    }
    res.json(rows);
  } catch(err) { res.json([]); }
});

// SEND project message
router.post('/project', auth, async (req, res) => {
  try {
    const { projectId, text, receiverId } = req.body;
    if (!projectId || !text?.trim()) return res.status(400).json({ error: 'projectId and text required' });
    
    const sender = req.user;
    const msg = await getOne(
      `INSERT INTO project_messages (id,project_id,sender_id,sender_name,sender_role,receiver_id,text)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [require('uuid').v4(), projectId, sender.id, sender.name, sender.role, receiverId||null, text.trim()]
    );
    
    // Notify project members (CEO always notified, others based on role)
    const project = await getOne(`SELECT * FROM projects WHERE id=$1`, [projectId]);
    if (project && sender.role !== 'CEO') {
      const ceo = await getOne(`SELECT id FROM users WHERE role='CEO' LIMIT 1`);
      if (ceo) {
        await query(`INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'project_chat',$3,$4)`,
          [require('uuid').v4(), ceo.id, `Project Chat: ${project.title||project.name}`, `${sender.name}: ${text.trim().slice(0,60)}`]);
      }
    }
    res.json(msg);
  } catch(err) { res.status(500).json({ error: err.message }); }
});
