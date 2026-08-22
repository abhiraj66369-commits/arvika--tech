const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { query, getOne, getMany } = require('../db');
const { auth, isCEO } = require('../middleware/auth');

// MARK ATTENDANCE (Employee)
router.post('/', auth, async (req, res) => {
  try {
    const { status, date, checkIn, checkOut, note } = req.body;
    const today = date || new Date().toISOString().split('T')[0];
    const existing = await getOne(`SELECT id FROM attendance WHERE user_id=$1 AND date=$2`, [req.user.id, today]);
    if (existing) return res.status(400).json({ error:'Attendance already marked for today' });

    // Validate status
    const validStatuses = ['PRESENT','ABSENT','HALF_DAY','LEAVE','LATE'];
    const safeStatus = validStatuses.includes(status) ? status : 'PRESENT';

    // checkIn/checkOut stored as string (HH:MM format)
    const safeCheckIn  = checkIn  || null;
    const safeCheckOut = checkOut || null;

    const row = await getOne(
      `INSERT INTO attendance (id,user_id,date,status,check_in,check_out,note) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [uuidv4(), req.user.id, today, safeStatus, safeCheckIn, safeCheckOut, note||'']
    );
    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// CEO: Mark for specific employee
router.post('/mark', auth, isCEO, async (req, res) => {
  try {
    const { userId, status, date, checkIn, checkOut, note } = req.body;
    if (!userId || !date) return res.status(400).json({ error:'userId and date required' });

    const validStatuses = ['PRESENT','ABSENT','HALF_DAY','LEAVE','LATE'];
    const safeStatus = validStatuses.includes(status) ? status : 'PRESENT';

    const existing = await getOne(`SELECT id FROM attendance WHERE user_id=$1 AND date=$2`, [userId, date]);
    if (existing) {
      const row = await getOne(
        `UPDATE attendance SET status=$1,check_in=$2,check_out=$3,note=$4 WHERE user_id=$5 AND date=$6 RETURNING *`,
        [safeStatus, checkIn||null, checkOut||null, note||'', userId, date]
      );
      return res.json(row);
    }
    const row = await getOne(
      `INSERT INTO attendance (id,user_id,date,status,check_in,check_out,note) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [uuidv4(), userId, date, safeStatus, checkIn||null, checkOut||null, note||'']
    );
    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET MY ATTENDANCE
router.get('/my', auth, async (req, res) => {
  try {
    const rows = await getMany(`SELECT * FROM attendance WHERE user_id=$1 ORDER BY date DESC LIMIT 90`, [req.user.id]);
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// CEO: GET FULL REPORT with filters
router.get('/report', auth, isCEO, async (req, res) => {
  try {
    const { userId, startDate, endDate, filter } = req.query;

    // Build date range from filter
    let start = startDate, end = endDate;
    if (filter && !startDate) {
      const now = new Date();
      if (filter === 'today') {
        start = end = now.toISOString().split('T')[0];
      } else if (filter === 'week') {
        const day = now.getDay();
        const weekStart = new Date(now); weekStart.setDate(now.getDate() - day);
        start = weekStart.toISOString().split('T')[0];
        end = now.toISOString().split('T')[0];
      } else if (filter === 'month') {
        start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        end = now.toISOString().split('T')[0];
      }
    }

    let q = `SELECT a.*, u.name, u.designation, u.role, u.avatar FROM attendance a JOIN users u ON u.id=a.user_id WHERE u.role IN ('TEAM','HR')`;
    const params = [];
    if (userId)    { params.push(userId);    q += ` AND a.user_id=$${params.length}`; }
    if (start)     { params.push(start);     q += ` AND a.date>=$${params.length}`; }
    if (end)       { params.push(end);       q += ` AND a.date<=$${params.length}`; }
    q += ` ORDER BY a.date DESC, u.name ASC LIMIT 500`;

    const rows = await getMany(q, params);
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// CEO: GET SUMMARY (per employee stats)
router.get('/summary', auth, isCEO, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const members = await getMany(`SELECT id,name,designation,role,avatar FROM users WHERE role IN ('TEAM','HR') AND active=true ORDER BY name`);
    const summary = await Promise.all(members.map(async m => {
      const stats = await getOne(`
        SELECT
          COUNT(*) as total_days,
          COUNT(*) FILTER (WHERE status='PRESENT') as present,
          COUNT(*) FILTER (WHERE status='ABSENT') as absent,
          COUNT(*) FILTER (WHERE status='HALF_DAY') as half_day,
          COUNT(*) FILTER (WHERE status='LEAVE') as leave,
          COUNT(*) FILTER (WHERE status='LATE') as late
        FROM attendance WHERE user_id=$1
      `, [m.id]);
      const todayRec = await getOne(`SELECT status FROM attendance WHERE user_id=$1 AND date=$2`, [m.id, today]);
      const rate = stats.total_days > 0 ? Math.round((Number(stats.present)/Number(stats.total_days))*100) : 0;
      return { ...m, ...stats, attendance_rate:rate, today_status: todayRec?.status || 'NOT_MARKED' };
    }));
    res.json(summary);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET ALL (CEO) — for full table
router.get('/', auth, isCEO, async (req, res) => {
  try {
    const { userId, startDate, endDate } = req.query;
    let q = `SELECT a.*, u.name, u.designation FROM attendance a JOIN users u ON u.id=a.user_id WHERE 1=1`;
    const params = [];
    if (userId)    { params.push(userId);    q += ` AND a.user_id=$${params.length}`; }
    if (startDate) { params.push(startDate); q += ` AND a.date>=$${params.length}`; }
    if (endDate)   { params.push(endDate);   q += ` AND a.date<=$${params.length}`; }
    q += ` ORDER BY a.date DESC LIMIT 300`;
    const rows = await getMany(q, params);
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});


// Employee: Mark Check-Out
router.patch('/:id/checkout', auth, async (req, res) => {
  try {
    const { checkOut } = req.body;
    // Get current IST time if not provided
    const now = new Date();
    const istTime = checkOut || `${String(Math.floor((now.getUTCHours()*60+now.getUTCMinutes()+330)/60)%24).padStart(2,'0')}:${String((now.getUTCMinutes()+30)%60).padStart(2,'0')}`;
    const row = await getOne(
      `UPDATE attendance SET check_out=$1 WHERE id=$2 AND user_id=$3 RETURNING *`,
      [istTime, req.params.id, req.user.id]
    );
    if (!row) return res.status(404).json({ error: 'Record not found or not yours' });
    res.json(row);
  } catch(err) { res.status(500).json({ error: err.message }); }
});


// AUTO-ABSENT: Mark employees absent who haven't marked by 11 AM IST
// This is called by CEO or can be set up as a cron
router.post('/auto-absent', auth, isCEO, async (req, res) => {
  try {
    const now = new Date();
    // IST = UTC + 5:30
    const istHour = (now.getUTCHours() + 5) % 24 + (now.getUTCMinutes() >= 30 ? 0 : 0);
    const istMin  = (now.getUTCMinutes() + 30) % 60;
    const actualISTHour = Math.floor((now.getUTCHours() * 60 + now.getUTCMinutes() + 330) / 60) % 24;
    
    const today = new Date();
    today.setUTCHours(today.getUTCHours() + 5);
    today.setUTCMinutes(today.getUTCMinutes() + 30);
    const todayStr = today.toISOString().split('T')[0];

    // Only auto-mark if it's past 11:00 AM IST
    if (actualISTHour < 11) {
      return res.json({ message: 'Before 11 AM IST — no auto-absent applied', hour: actualISTHour });
    }

    // Get all active employees
    const employees = await getMany(`SELECT id FROM users WHERE role IN ('TEAM','HR') AND active=true`);
    
    let markedCount = 0;
    for (const emp of employees) {
      // Check if they have any attendance today
      const existing = await getOne(`SELECT id FROM attendance WHERE user_id=$1 AND date=$2`, [emp.id, todayStr]);
      if (!existing) {
        // Mark as absent
        await query(
          `INSERT INTO attendance (id,user_id,date,status,note) VALUES ($1,$2,$3,'ABSENT',$4) ON CONFLICT (user_id,date) DO NOTHING`,
          [require('uuid').v4(), emp.id, todayStr, 'Auto-marked absent (after 11 AM IST)']
        );
        markedCount++;
      }
    }
    
    res.json({ success: true, markedAbsent: markedCount, todayStr, istHour: actualISTHour });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET: check + auto-mark absent if needed (called on dashboard load)
router.get('/check-auto-absent', auth, isCEO, async (req, res) => {
  try {
    const now = new Date();
    const actualISTHour = Math.floor((now.getUTCHours() * 60 + now.getUTCMinutes() + 330) / 60) % 24;
    
    if (actualISTHour < 11) {
      return res.json({ applied: false, message: `Before 11 AM IST (currently ${actualISTHour}:xx)` });
    }

    const today = new Date();
    today.setUTCHours(today.getUTCHours() + 5);
    today.setUTCMinutes(today.getUTCMinutes() + 30);
    const todayStr = today.toISOString().split('T')[0];

    const employees = await getMany(`SELECT id, name FROM users WHERE role IN ('TEAM','HR') AND active=true`);
    let markedCount = 0;
    const absentNames = [];
    
    for (const emp of employees) {
      const existing = await getOne(`SELECT id FROM attendance WHERE user_id=$1 AND date=$2`, [emp.id, todayStr]);
      if (!existing) {
        await query(
          `INSERT INTO attendance (id,user_id,date,status,note) VALUES ($1,$2,$3,'ABSENT',$4) ON CONFLICT (user_id,date) DO NOTHING`,
          [require('uuid').v4(), emp.id, todayStr, 'Auto-absent: Did not mark by 11 AM IST']
        );
        markedCount++;
        absentNames.push(emp.name);
      }
    }
    
    res.json({ applied: true, markedAbsent: markedCount, names: absentNames });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
