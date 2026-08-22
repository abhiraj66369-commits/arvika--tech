const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { query, getOne, getMany } = require('../db');
const { auth, isCEO } = require('../middleware/auth');

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

// GET ALL (CEO)
router.get('/', auth, isCEO, async (req, res) => {
  try {
    const rows = await getMany(`SELECT sr.*, u.name, u.designation, u.role FROM salary_records sr JOIN users u ON u.id=sr.member_id ORDER BY sr.created_at DESC`);
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET MY RECORDS
router.get('/my', auth, async (req, res) => {
  try {
    const rows = await getMany(`SELECT * FROM salary_records WHERE member_id=$1 ORDER BY created_at DESC`, [req.user.id]);
    res.json(rows);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET MY SUMMARY
router.get('/my/summary', auth, async (req, res) => {
  try {
    const user = await getOne(`SELECT id,name,salary,next_salary_date,designation FROM users WHERE id=$1`, [req.user.id]);
    if (!user) return res.status(404).json({ error:'Not found' });
    const records = await getMany(`SELECT * FROM salary_records WHERE member_id=$1 ORDER BY created_at DESC LIMIT 12`, [req.user.id]);
    const totalPaid = records.reduce((s,r) => s+Number(r.amount||0), 0);
    const now = new Date();
    const nextPay = new Date(now.getFullYear(), now.getMonth()+1, 1);
    const nextDate = nextPay.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'});
    res.json({ salary:user.salary||0, totalPaid, records, nextDate, name:user.name, designation:user.designation });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// CEO: CALCULATE SALARY (based on attendance)
router.get('/calculate/:memberId', auth, isCEO, async (req, res) => {
  try {
    const { month, year } = req.query;
    const now = new Date();
    const m = month || MONTHS[now.getMonth()];
    const y = year || now.getFullYear();
    const mIdx = MONTHS.indexOf(m);
    const startDate = `${y}-${String(mIdx+1).padStart(2,'0')}-01`;
    const endDate = new Date(y, mIdx+1, 0).toISOString().split('T')[0];

    const user = await getOne(`SELECT id,name,salary,designation FROM users WHERE id=$1`, [req.params.memberId]);
    if (!user) return res.status(404).json({ error:'User not found' });

    const attStats = await getOne(`
      SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status='PRESENT') as present,
        COUNT(*) FILTER (WHERE status='HALF_DAY') as half_day,
        COUNT(*) FILTER (WHERE status='LEAVE') as leave,
        COUNT(*) FILTER (WHERE status='ABSENT') as absent,
        COUNT(*) FILTER (WHERE status='LATE') as late
      FROM attendance WHERE user_id=$1 AND date>=$2 AND date<=$3
    `, [req.params.memberId, startDate, endDate]);

    const workingDays = 26; // standard
    const baseSalary = user.salary || 0;
    const presentDays = Number(attStats.present) + (Number(attStats.half_day) * 0.5);
    const perDayRate = baseSalary / workingDays;
    const earnedSalary = Math.round(presentDays * perDayRate);
    const leaveDeduction = Math.max(0, Number(attStats.leave) - 2) * perDayRate; // 2 paid leaves
    const netSalary = Math.round(earnedSalary - leaveDeduction);

    res.json({
      user, month:m, year:Number(y), baseSalary, workingDays,
      attendanceDays: Number(attStats.total),
      presentDays: Number(attStats.present),
      halfDays: Number(attStats.half_day),
      leaveDays: Number(attStats.leave),
      absentDays: Number(attStats.absent),
      earnedSalary, leaveDeduction: Math.round(leaveDeduction),
      netSalary, startDate, endDate
    });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// PAY SALARY (CEO)
router.post('/pay', auth, isCEO, async (req, res) => {
  try {
    const { memberId, amount, month, year, note, baseSalary, bonus, deductions, leaveDeductions, attendanceDays, workingDays } = req.body;
    if (!memberId || !amount) return res.status(400).json({ error:'memberId & amount required' });
    const now = new Date();
    const m = month || MONTHS[now.getMonth()];
    const y = Number(year) || now.getFullYear();
    const nextDate = new Date(now.getFullYear(), now.getMonth()+1, 1).toISOString().split('T')[0];
    const user = await getOne(`SELECT name FROM users WHERE id=$1`, [memberId]);

    const record = await getOne(
      `INSERT INTO salary_records (id,member_id,member_name,amount,month,year,status,note,base_salary,bonus,deductions,leave_deductions,attendance_days,working_days,paid_at)
       VALUES ($1,$2,$3,$4,$5,$6,'PAID',$7,$8,$9,$10,$11,$12,$13,NOW()) RETURNING *`,
      [uuidv4(), memberId, user?.name||'', Number(amount), m, y, note||'',
       Number(baseSalary)||0, Number(bonus)||0, Number(deductions)||0, Number(leaveDeductions)||0,
       Number(attendanceDays)||0, Number(workingDays)||26]
    );
    await query(`UPDATE users SET next_salary_date=$1, updated_at=NOW() WHERE id=$2`, [nextDate, memberId]);
    await query(`INSERT INTO notifications (id,user_id,type,title,body) VALUES ($1,$2,'salary',$3,$4)`,
      [uuidv4(), memberId, `💰 Salary Credited: ₹${amount}`, `${m} ${y} salary has been paid. Check your dashboard!`]);
    res.json(record);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// GET SALARY SUMMARY (who is due this month)
router.get('/summary', auth, isCEO, async (req, res) => {
  try {
    const members = await getMany(`SELECT id,name,designation,salary,join_date FROM users WHERE role IN ('TEAM','HR') AND active=true ORDER BY name`);
    const now = new Date();
    const currentMonth = MONTHS[now.getMonth()];
    const currentYear = now.getFullYear();
    const summary = await Promise.all(members.map(async m => {
      const paidRow = await getOne(`SELECT id FROM salary_records WHERE member_id=$1 AND month=$2 AND year=$3 LIMIT 1`, [m.id, currentMonth, currentYear]);
      const allRecords = await getMany(`SELECT * FROM salary_records WHERE member_id=$1 ORDER BY created_at DESC LIMIT 6`, [m.id]);
      const totalPaid = allRecords.reduce((s,r) => s+Number(r.amount||0), 0);
      return { ...m, paidThisMonth: !!paidRow, currentMonth, currentYear, totalPaid, recentRecords: allRecords };
    }));
    res.json(summary);
  } catch(err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
