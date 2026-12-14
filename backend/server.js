require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: '*', credentials: false }));
app.use(express.json({
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf.toString('utf8');
  },
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const emailRoutes = require('./routes/email');
const { ensureEmailSchemaAndBackfill } = require('./db/emailMigrations');

ensureEmailSchemaAndBackfill().catch((err) => {
  console.error('Startup email migration warning:', err.message);
});

app.use('/api/auth',       require('./routes/auth'));
app.use('/api/users',      require('./routes/users'));
app.use('/api/projects',   require('./routes/projects'));
app.use('/api/salary',     require('./routes/salary'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/chat',       require('./routes/chat'));
app.use('/api/payments',   require('./routes/payments'));
app.use('/api/analytics',  require('./routes/analytics'));
app.use('/api/email',      emailRoutes);
app.post('/api/webhooks/resend', emailRoutes.webhookHandler);
app.use('/api',            require('./routes/misc'));

app.get('/', (req, res) => res.json({ status:'ok', message:'ARVIKA Tech API v4.0 ✅', version:'4.0' }));

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 ARVIKA Tech v4 API: http://localhost:${PORT}/api`);
  console.log(`📦 DB: Supabase PostgreSQL | ☁️ Storage: Cloudinary`);
  console.log(`🔑 CEO: abhiraj66369@gmail.com / ArvikaAdmin@2026\n`);
});
