// ── SUPABASE PostgreSQL Client ──
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Database pool error:', err);
});

// Test connection
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Database connection failed:', err.message);
    console.error('Check your DATABASE_URL in .env file');
  } else {
    console.log('✅ Supabase PostgreSQL connected!');
    release();
  }
});

// Helper: run a query
async function query(text, params = []) {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    return result;
  } catch (err) {
    console.error('Query error:', err.message, '| SQL:', text.slice(0, 100));
    throw err;
  }
}

// Helper: get single row
async function getOne(text, params = []) {
  const result = await query(text, params);
  return result.rows[0] || null;
}

// Helper: get multiple rows
async function getMany(text, params = []) {
  const result = await query(text, params);
  return result.rows;
}

module.exports = { pool, query, getOne, getMany };
