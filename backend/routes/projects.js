const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { query, getOne, getMany } = require('../db');
const { auth, isCEO } = require('../middleware/auth');
const { uploadThumbnail, uploadProjectFile } = require('../config/cloudinary');
const multer = require('multer');

// Multi-file upload for project create/edit
const cpUpload = multer({ storage: require('../config/cloudinary').uploadProjectFile.storage, limits:{ fileSize:30*1024*1024 } })
  .fields([
    { name:'thumbnail', maxCount:1 },
    { name:'agreement', maxCount:1 },
    { name:'projectFiles', maxCount:10 },
    { name:'clientLogo', maxCount:1 },
  ]);

// ── GET ALL ──
router.get('/', auth, async (req, res) => {
  try {
    let rows;
    if (req.user.role === 'CEO') {
      rows = await getMany(`SELECT * FROM projects ORDER BY created_at DESC`);
    } else if (req.user.role === 'CLIENT') {
      rows = await getMany(`SELECT * FROM projects WHERE client_id=$1 ORDER BY created_at DESC`, [req.user.id]);
    } else {
      rows = await getMany(`SELECT * FROM projects WHERE $1=ANY(assigned_to) ORDER BY created_at DESC`, [req.user.id]);
    }
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// ── GET ONE (full details) ──
router.get('/:id', auth, async (req, res) => {
  try {
    const row = await getOne(`SELECT * FROM projects WHERE id=$1`, [req.params.id]);
    if (!row) return res.status(404).json({ error:'Not found' });
    // Fetch team member details
    if (row.assigned_to?.length) {
      const members = await getMany(
        `SELECT id,name,email,role,designation,avatar FROM users WHERE id=ANY($1)`,
        [row.assigned_to]
      );
      row.team_members = members;
    }
    if (row.hr_id) {
      const hr = await getOne(`SELECT id,name,email,role,designation,avatar FROM users WHERE id=$1`, [row.hr_id]);
      row.hr_details = hr;
    }
    if (row.client_id) {
      const cl = await getOne(`SELECT id,name,email,phone,company,address,avatar,created_at FROM users WHERE id=$1`, [row.client_id]);
      row.client_details = cl;
    }
    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// ── CREATE (CEO only) ──
router.post('/', auth, isCEO, cpUpload, async (req, res) => {
  try {
    const {
      title, description, category, clientId, clientName, clientEmail, clientPhone, clientAddress,
      assignedTo, hrId, status, priority, budget, deadline, techStack, tags, notes,
      budgetBreakdown, paymentPlan, checklist
    } = req.body;

    if (!title) return res.status(400).json({ error:'Title required' });

    // Parse JSON fields
    const safeParse = (v, def=[]) => { try { return typeof v==='string' ? JSON.parse(v) : (v||def) } catch{ return def } }
    const assigned = safeParse(assignedTo, []);
    const breakdown = safeParse(budgetBreakdown, []);
    const plan = safeParse(paymentPlan, []);
    const cl = safeParse(checklist, []);
    const tech = typeof techStack==='string' && !techStack.startsWith('[')
      ? techStack.split(',').map(s=>s.trim()).filter(Boolean)
      : safeParse(techStack, []);
    const tagArr = safeParse(tags, []);

    // Cloudinary file URLs
    const thumbnail    = req.files?.thumbnail?.[0]?.path || '';
    const agreementUrl = req.files?.agreement?.[0]?.path || '';
    const agreementName= req.files?.agreement?.[0]?.originalname || '';
    const clientLogo   = req.files?.clientLogo?.[0]?.path || '';
    const projectFiles = (req.files?.projectFiles || []).map(f => ({
      url: f.path, name: f.originalname, type: f.mimetype, size: f.size
    }));

    // Fetch client name from DB if not provided
    let finalClientName = clientName || '';
    if (clientId && !finalClientName) {
      const cl2 = await getOne(`SELECT name,email,phone,address FROM users WHERE id=$1`, [clientId]);
      if (cl2) finalClientName = cl2.name;
    }

    const row = await getOne(
      `INSERT INTO projects
       (id,title,description,category,thumbnail,client_id,client_name,client_email,client_phone,client_address,client_logo,
        assigned_to,hr_id,status,priority,progress,budget,deadline,tech_stack,tags,notes,
        agreement_url,agreement_name,budget_breakdown,payment_plan,checklist,project_files,created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,0,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27)
       RETURNING *`,
      [
        uuidv4(), title, description||'', category||'Website', thumbnail,
        clientId||null, finalClientName, clientEmail||'', clientPhone||'', clientAddress||'', clientLogo,
        assigned, hrId||null, status||'PENDING', priority||'MEDIUM',
        Number(budget)||0, deadline||null, tech, tagArr, notes||'',
        agreementUrl, agreementName, JSON.stringify(breakdown), JSON.stringify(plan),
        JSON.stringify(cl), JSON.stringify(projectFiles), req.user.id
      ]
    );

    // Notify assigned members
    if (assigned.length) {
      for (const uid of assigned) {
        await query(`INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'project',$3,$4)`,
          [uuidv4(), uid, `📋 Project Assigned: ${title}`, `You've been assigned to "${title}". Check your dashboard!`]);
      }
    }
    // Notify client
    if (clientId) {
      await query(`INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'project',$3,$4)`,
        [uuidv4(), clientId, `🚀 Project Started: ${title}`, `Your project "${title}" has been created. Check your dashboard!`]);
    }

    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// ── UPDATE (CEO only) ──
router.put('/:id', auth, isCEO, cpUpload, async (req, res) => {
  try {
    const {
      title, description, category, clientId, clientName, clientEmail, clientPhone, clientAddress,
      assignedTo, hrId, status, priority, budget, deadline, techStack, tags, notes,
      budgetBreakdown, paymentPlan, checklist
    } = req.body;

    const safeParse = (v, def=[]) => { try { return typeof v==='string' ? JSON.parse(v) : (v||def) } catch{ return def } }
    const assigned = safeParse(assignedTo, []);
    const breakdown = safeParse(budgetBreakdown, []);
    const plan = safeParse(paymentPlan, []);
    const cl = safeParse(checklist, []);
    const tech = typeof techStack==='string' && !techStack.startsWith('[')
      ? techStack.split(',').map(s=>s.trim()).filter(Boolean)
      : safeParse(techStack, []);

    // Get existing project for file fallback
    const existing = await getOne(`SELECT thumbnail,agreement_url,agreement_name,client_logo,project_files FROM projects WHERE id=$1`, [req.params.id]);

    const thumbnail    = req.files?.thumbnail?.[0]?.path    || existing?.thumbnail    || '';
    const agreementUrl = req.files?.agreement?.[0]?.path    || existing?.agreement_url || '';
    const agreementName= req.files?.agreement?.[0]?.originalname || existing?.agreement_name || '';
    const clientLogo   = req.files?.clientLogo?.[0]?.path   || existing?.client_logo  || '';

    let projectFiles = safeParse(existing?.project_files, []);
    if (req.files?.projectFiles?.length) {
      const newFiles = req.files.projectFiles.map(f => ({ url:f.path, name:f.originalname, type:f.mimetype, size:f.size }));
      projectFiles = [...projectFiles, ...newFiles];
    }

    const row = await getOne(
      `UPDATE projects SET
         title=$1,description=$2,category=$3,thumbnail=$4,
         client_id=$5,client_name=$6,client_email=$7,client_phone=$8,client_address=$9,client_logo=$10,
         assigned_to=$11,hr_id=$12,status=$13,priority=$14,budget=$15,deadline=$16,
         tech_stack=$17,tags=$18,notes=$19,
         agreement_url=$20,agreement_name=$21,budget_breakdown=$22,payment_plan=$23,
         checklist=$24,project_files=$25,updated_at=NOW()
       WHERE id=$26 RETURNING *`,
      [
        title, description||'', category||'Website', thumbnail,
        clientId||null, clientName||'', clientEmail||'', clientPhone||'', clientAddress||'', clientLogo,
        assigned, hrId||null, status||'PENDING', priority||'MEDIUM',
        Number(budget)||0, deadline||null, tech, safeParse(tags,[]), notes||'',
        agreementUrl, agreementName, JSON.stringify(breakdown), JSON.stringify(plan),
        JSON.stringify(cl), JSON.stringify(projectFiles), req.params.id
      ]
    );
    if (!row) return res.status(404).json({ error:'Not found' });
    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// ── UPDATE CHECKLIST ITEM WORK STATUS (Team/Employee) ──
router.patch('/:id/checklist/:itemId', auth, async (req, res) => {
  try {
    const { workStatus } = req.body;
    const proj = await getOne(`SELECT checklist FROM projects WHERE id=$1`, [req.params.id]);
    if (!proj) return res.status(404).json({ error:'Not found' });

    let checklist = proj.checklist || [];
    checklist = checklist.map(item => {
      if (item.id === req.params.itemId) {
        // Employee can only update workStatus
        const updated = { ...item, workStatus };
        // Auto-progress
        return updated;
      }
      return item;
    });

    // Auto-update project progress
    const done = checklist.filter(i => i.workStatus === 'completed').length;
    const progress = checklist.length ? Math.round((done / checklist.length) * 100) : 0;
    const autoStatus = progress === 100 ? 'DONE' : progress > 0 ? 'IN_PROGRESS' : 'PENDING';

    const row = await getOne(
      `UPDATE projects SET checklist=$1, progress=$2, status=$3, updated_at=NOW() WHERE id=$4 RETURNING *`,
      [JSON.stringify(checklist), progress, autoStatus, req.params.id]
    );
    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// ── UPDATE CHECKLIST PAYMENT STATUS (CEO only) ──
router.patch('/:id/checklist/:itemId/payment', auth, isCEO, async (req, res) => {
  try {
    const { paymentStatus } = req.body;
    const proj = await getOne(`SELECT checklist FROM projects WHERE id=$1`, [req.params.id]);
    if (!proj) return res.status(404).json({ error:'Not found' });
    let checklist = (proj.checklist || []).map(item =>
      item.id === req.params.itemId ? { ...item, paymentStatus } : item
    );
    const row = await getOne(`UPDATE projects SET checklist=$1, updated_at=NOW() WHERE id=$2 RETURNING *`, [JSON.stringify(checklist), req.params.id]);
    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// ── UPDATE PROGRESS (Team) ──
router.patch('/:id/progress', auth, async (req, res) => {
  try {
    const { progress, status } = req.body;
    const row = await getOne(
      `UPDATE projects SET progress=$1, status=$2, updated_at=NOW() WHERE id=$3 RETURNING *`,
      [Number(progress)||0, status||'IN_PROGRESS', req.params.id]
    );
    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// ── DELETE (CEO) ──
router.delete('/:id', auth, isCEO, async (req, res) => {
  try {
    await query(`DELETE FROM projects WHERE id=$1`, [req.params.id]);
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
