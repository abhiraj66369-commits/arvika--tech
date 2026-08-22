const express = require('express');
const router = express.Router();
const { getOne, getMany } = require('../db');
const { auth, isCEO } = require('../middleware/auth');

router.get('/overview', auth, isCEO, async (req, res) => {
  try {
    // Revenue
    const revRow = await getOne(`
      SELECT
        COALESCE(SUM(CASE WHEN status='paid' AND type NOT IN ('expense','salary') THEN amount ELSE 0 END),0) as total_revenue,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as total_expense,
        COALESCE(SUM(CASE WHEN status='pending' THEN amount ELSE 0 END),0) as pending
      FROM payments
    `);
    // Also count salary records as expense
    const salExpRow = await getOne(`SELECT COALESCE(SUM(amount),0) as total FROM salary_records`);
    const totalSalaryExpense = Number(salExpRow.total || 0);

    // Monthly (last 6 months)
    const monthly = [];
    for(let i=5; i>=0; i--) {
      const d = new Date(); d.setMonth(d.getMonth()-i);
      const monthStr = d.toISOString().slice(0,7);
      const mRow = await getOne(`
        SELECT
          COALESCE(SUM(CASE WHEN status='paid' AND type!='expense' THEN amount ELSE 0 END),0) as revenue,
          COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as expense
        FROM payments WHERE TO_CHAR(created_at,'YYYY-MM')=$1
      `, [monthStr]);
      monthly.push({
        month: d.toLocaleString('en-IN',{month:'short',year:'2-digit'}),
        revenue: Number(mRow.revenue), expense: Number(mRow.expense),
        profit: Number(mRow.revenue) - Number(mRow.expense)
      });
    }

    // Projects
    const projRow = await getOne(`SELECT COUNT(*) as total, COUNT(*) FILTER(WHERE status='PENDING') as pending, COUNT(*) FILTER(WHERE status='IN_PROGRESS') as in_progress, COUNT(*) FILTER(WHERE status='DONE') as done, COUNT(*) FILTER(WHERE status='CANCELLED') as cancelled, COALESCE(AVG(progress),0) as avg_progress FROM projects`);

    // Counts
    const counts = await getOne(`SELECT (SELECT COUNT(*) FROM users WHERE role IN ('TEAM','HR') AND active=true) as employees, (SELECT COUNT(*) FROM users WHERE role='CLIENT') as clients, (SELECT COUNT(*) FROM projects) as projects, (SELECT COUNT(*) FROM messages) as messages`);

    // Employee performance
    const employees = await getMany(`SELECT id,name,role,designation,salary FROM users WHERE role IN ('TEAM','HR') AND active=true ORDER BY name`);
    const empPerf = await Promise.all(employees.map(async emp => {
      const projRow2 = await getOne(`SELECT COUNT(*) FILTER(WHERE status='DONE') as completed, COUNT(*) as total FROM projects WHERE $1=ANY(assigned_to)`, [emp.id]);
      const attRow = await getOne(`SELECT COUNT(*) as total_days, COUNT(*) FILTER(WHERE status='PRESENT') as present_days FROM attendance WHERE user_id=$1`, [emp.id]);
      const attRate = attRow.total_days > 0 ? Math.round((attRow.present_days/attRow.total_days)*100) : 0;
      const completed = Number(projRow2.completed);
      const score = Math.min(100, Math.round((completed*20)+(attRate*0.5)+10));
      return { id:emp.id, name:emp.name, role:emp.role, designation:emp.designation, score, completed, attRate, totalProjects:Number(projRow2.total) };
    }));
    empPerf.sort((a,b) => b.score-a.score);

    // Client satisfaction
    const clients = await getMany(`SELECT id,name FROM users WHERE role='CLIENT' ORDER BY name`);
    const clientSat = await Promise.all(clients.map(async c => {
      const payRow = await getOne(`SELECT COUNT(*) as total, COUNT(*) FILTER(WHERE status='paid') as paid, COALESCE(SUM(CASE WHEN status='paid' THEN amount ELSE 0 END),0) as total_paid FROM payments WHERE client_id=$1`, [c.id]);
      const payRate = payRow.total > 0 ? Math.round((payRow.paid/payRow.total)*100) : 0;
      const projCount = await getOne(`SELECT COUNT(*) as count FROM projects WHERE client_id=$1`, [c.id]);
      return { id:c.id, name:c.name, payRate, projectCount:Number(projCount.count), totalPaid:Number(payRow.total_paid) };
    }));

    res.json({
      revenue: { 
        total: Number(revRow.total_revenue), 
        expense: Number(revRow.total_expense) + totalSalaryExpense,
        salaryPaid: totalSalaryExpense,
        profit: Number(revRow.total_revenue) - Number(revRow.total_expense) - totalSalaryExpense,
        pending: Number(revRow.pending) 
      },
      monthly, empPerf, clientSat,
      projStats: { total:Number(projRow.total), pending:Number(projRow.pending), inProgress:Number(projRow.in_progress), done:Number(projRow.done), cancelled:Number(projRow.cancelled), avgProgress:Math.round(Number(projRow.avg_progress)) },
      counts: { employees:Number(counts.employees), clients:Number(counts.clients), projects:Number(counts.projects), messages:Number(counts.messages) }
    });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// AI PROJECT ESTIMATION
router.post('/estimate', auth, (req, res) => {
  const { type, pages, features, deadline } = req.body;
  const basePrice = { web:15000, ecommerce:35000, mobile:55000, saas:45000, ai:50000, edtech:50000, dashboard:25000 };
  const base = basePrice[type] || 20000;
  const pageAdd = (pages||5) * 800;
  const featureAdd = (features||[]).length * 2500;
  const isRush = deadline && new Date(deadline) < new Date(Date.now()+14*86400000);
  const urgencyMultiplier = isRush ? 1.3 : 1;
  const estimate = Math.round((base + pageAdd + featureAdd) * urgencyMultiplier);
  const minDays = { web:7, ecommerce:25, mobile:35, saas:25, ai:28, edtech:40, dashboard:18 }[type] || 14;
  res.json({
    min: Math.round(estimate*0.9), max: Math.round(estimate*1.2), recommended: estimate,
    deliveryDays: minDays,
    breakdown: { base, pageAdd, featureAdd, urgency: isRush ? 'Rush fee applied (30%)' : 'Normal rate' }
  });
});

module.exports = router;
