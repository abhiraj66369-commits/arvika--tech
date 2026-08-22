require('dotenv').config({ path: require('path').join(__dirname,'..', '.env') });
const { query, pool } = require('./index');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

async function setup() {
  console.log('\n🚀 Setting up ARVIKA Tech database on Supabase...\n');
  try {

    // ── USERS ──
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(200) NOT NULL,
        email VARCHAR(200) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'TEAM' CHECK (role IN ('CEO','TEAM','HR','CLIENT')),
        phone VARCHAR(20), designation VARCHAR(100), gender VARCHAR(10), dob DATE,
        company VARCHAR(200), address TEXT,
        salary INTEGER DEFAULT 0, salary_paid JSONB DEFAULT '[]',
        next_salary_date DATE, join_date DATE DEFAULT CURRENT_DATE,
        avatar TEXT, identity_proof TEXT, employee_image TEXT,
        active BOOLEAN DEFAULT true, approval_status VARCHAR(20) DEFAULT 'APPROVED',
        created_at TIMESTAMPTZ DEFAULT NOW(), updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    console.log('✅ users table');

    // ── PROJECTS (upgraded) ──
    await query(`
      CREATE TABLE IF NOT EXISTS projects (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title VARCHAR(300) NOT NULL,
        description TEXT,
        category VARCHAR(50) DEFAULT 'Website',
        thumbnail TEXT,
        client_id UUID REFERENCES users(id) ON DELETE SET NULL,
        client_name VARCHAR(200),
        client_email VARCHAR(200),
        client_phone VARCHAR(30),
        client_address TEXT,
        client_logo TEXT,
        assigned_to UUID[],
        hr_id UUID REFERENCES users(id) ON DELETE SET NULL,
        status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING','IN_PROGRESS','DONE','CANCELLED')),
        priority VARCHAR(10) DEFAULT 'MEDIUM' CHECK (priority IN ('LOW','MEDIUM','HIGH')),
        progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
        budget NUMERIC(12,2) DEFAULT 0,
        deadline DATE,
        tech_stack TEXT[],
        tags TEXT[],
        notes TEXT,
        agreement_url TEXT,
        agreement_name VARCHAR(300),
        budget_breakdown JSONB DEFAULT '[]',
        payment_plan JSONB DEFAULT '[]',
        checklist JSONB DEFAULT '[]',
        project_files JSONB DEFAULT '[]',
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    console.log('✅ projects table (upgraded)');

    // ── TASKS ──
    await query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        title VARCHAR(300) NOT NULL, description TEXT,
        assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
        status VARCHAR(20) DEFAULT 'TODO' CHECK (status IN ('TODO','IN_PROGRESS','DONE')),
        priority VARCHAR(10) DEFAULT 'MEDIUM', due_date DATE, completed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    console.log('✅ tasks table');

    // ── MESSAGES ──
    await query(`
      CREATE TABLE IF NOT EXISTS messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
        sender_name VARCHAR(200), sender_role VARCHAR(20),
        receiver_id UUID REFERENCES users(id) ON DELETE CASCADE,
        receiver_name VARCHAR(200),
        text TEXT, file_url TEXT, file_type VARCHAR(20), file_name VARCHAR(300),
        read BOOLEAN DEFAULT false, created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id)`);
    console.log('✅ messages table');

    // ── PAYMENTS (upgraded) ──
    await query(`
      CREATE TABLE IF NOT EXISTS payments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        client_id UUID REFERENCES users(id) ON DELETE SET NULL,
        client_name VARCHAR(200),
        project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
        project_name VARCHAR(300),
        amount NUMERIC(12,2) NOT NULL,
        type VARCHAR(20) DEFAULT 'project' CHECK (type IN ('project','salary','expense','milestone','extra')),
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','under_review')),
        upi_id VARCHAR(100) DEFAULT 'arvikatech@upi',
        note TEXT,
        reason TEXT,
        milestone_name VARCHAR(200),
        invoice_url TEXT,
        proof_url TEXT,
        proof_name VARCHAR(300),
        paid_at TIMESTAMPTZ,
        verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_payments_client ON payments(client_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status)`);
    console.log('✅ payments table (upgraded)');

    // ── ATTENDANCE ──
    await query(`
      CREATE TABLE IF NOT EXISTS attendance (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        date DATE NOT NULL, status VARCHAR(20) DEFAULT 'PRESENT'
          CHECK (status IN ('PRESENT','ABSENT','HALF_DAY','LEAVE','LATE')),
        check_in TIME, check_out TIME, note TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(user_id, date)
      )
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_attendance_user ON attendance(user_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date)`);
    console.log('✅ attendance table');

    // ── SALARY RECORDS ──
    await query(`
      CREATE TABLE IF NOT EXISTS salary_records (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        member_id UUID REFERENCES users(id) ON DELETE CASCADE,
        member_name VARCHAR(200), amount NUMERIC(12,2),
        month VARCHAR(20), year INTEGER, status VARCHAR(20) DEFAULT 'PAID',
        base_salary NUMERIC(12,2) DEFAULT 0, bonus NUMERIC(12,2) DEFAULT 0,
        deductions NUMERIC(12,2) DEFAULT 0, leave_deductions NUMERIC(12,2) DEFAULT 0,
        attendance_days INTEGER DEFAULT 0, working_days INTEGER DEFAULT 26,
        paid_at TIMESTAMPTZ DEFAULT NOW(), note TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    console.log('✅ salary_records table');

    // ── NOTIFICATIONS ──
    await query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(50) DEFAULT 'general',
        title VARCHAR(300), body TEXT, message TEXT,
        read BOOLEAN DEFAULT false, data JSONB,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_notifs_user ON notifications(user_id)`);
    console.log('✅ notifications table');

    // ── DELIVERABLES ──
    await query(`
      CREATE TABLE IF NOT EXISTS deliverables (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
        uploader_name VARCHAR(200),
        file_url TEXT NOT NULL, file_name VARCHAR(300), file_type VARCHAR(50), file_size INTEGER,
        note TEXT, approval_status VARCHAR(20) DEFAULT 'PENDING'
          CHECK (approval_status IN ('PENDING','APPROVED','REJECTED')),
        ceo_note TEXT, created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    console.log('✅ deliverables table');

    // ── INQUIRIES ──
    await query(`
      CREATE TABLE IF NOT EXISTS inquiries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(200) NOT NULL, email VARCHAR(200), phone VARCHAR(20),
        company VARCHAR(200), service VARCHAR(100), budget VARCHAR(100),
        message TEXT, status VARCHAR(20) DEFAULT 'NEW', source VARCHAR(50) DEFAULT 'website',
        notes TEXT, read BOOLEAN DEFAULT false, created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    console.log('✅ inquiries table');

    // ── INQUIRY REPLIES ──
    await query(`
      CREATE TABLE IF NOT EXISTS inquiry_replies (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        inquiry_id UUID REFERENCES inquiries(id) ON DELETE CASCADE,
        sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
        sender_name VARCHAR(200), sender_role VARCHAR(20),
        message TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    console.log('✅ inquiry_replies table');

    // ── PROJECT MESSAGES ──
    await query(`
      CREATE TABLE IF NOT EXISTS project_messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
        sender_name VARCHAR(200), sender_role VARCHAR(20),
        receiver_id UUID REFERENCES users(id) ON DELETE SET NULL,
        text TEXT, file_url TEXT, file_type VARCHAR(20),
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_proj_msgs_project ON project_messages(project_id)`);
    console.log('✅ project_messages table');

    // ── EMAILS ──
    await query(`
      CREATE TABLE IF NOT EXISTS emails (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
        sender_name VARCHAR(200),
        to_email VARCHAR(200) NOT NULL,
        to_name VARCHAR(200),
        to_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        subject VARCHAR(500) NOT NULL,
        body TEXT NOT NULL,
        attachments JSONB DEFAULT '[]',
        status VARCHAR(20) DEFAULT 'sent',
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    console.log('✅ emails table');

    // ── ALTER columns that might not exist ──
    const alters = [
      `ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT ''`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS thumbnail TEXT`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'Website'`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS client_email VARCHAR(200)`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS client_phone VARCHAR(30)`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS client_address TEXT`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS client_logo TEXT`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS hr_id UUID`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS agreement_url TEXT`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS agreement_name VARCHAR(300)`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS budget_breakdown JSONB DEFAULT '[]'`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS payment_plan JSONB DEFAULT '[]'`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS checklist JSONB DEFAULT '[]'`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS project_files JSONB DEFAULT '[]'`,
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS type VARCHAR(20) DEFAULT 'project'`,
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS reason TEXT`,
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS milestone_name VARCHAR(200)`,
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS proof_url TEXT`,
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS proof_name VARCHAR(300)`,
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS verified_by UUID`,
      `ALTER TABLE salary_records ADD COLUMN IF NOT EXISTS base_salary NUMERIC(12,2) DEFAULT 0`,
      `ALTER TABLE salary_records ADD COLUMN IF NOT EXISTS bonus NUMERIC(12,2) DEFAULT 0`,
      `ALTER TABLE salary_records ADD COLUMN IF NOT EXISTS deductions NUMERIC(12,2) DEFAULT 0`,
      `ALTER TABLE salary_records ADD COLUMN IF NOT EXISTS leave_deductions NUMERIC(12,2) DEFAULT 0`,
      `ALTER TABLE salary_records ADD COLUMN IF NOT EXISTS attendance_days INTEGER DEFAULT 0`,
      `ALTER TABLE salary_records ADD COLUMN IF NOT EXISTS working_days INTEGER DEFAULT 26`,
      `ALTER TABLE attendance ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'PRESENT'`,
    ];
    for (const sql of alters) {
      try { await query(sql); } catch (e) { /* column may already exist */ }
    }
    console.log('✅ All ALTER TABLE done');


    // ── ADD MISSING COLUMNS (for existing tables) ──
    const alterCmds = [
      // Projects - add all new columns that might be missing
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'Website'`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS thumbnail TEXT`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS client_email VARCHAR(200)`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS client_phone VARCHAR(30)`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS client_address TEXT`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS client_logo TEXT`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS hr_id UUID`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS priority VARCHAR(10) DEFAULT 'MEDIUM'`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS tech_stack TEXT[]`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS tags TEXT[]`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS notes TEXT`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS agreement_url TEXT`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS agreement_name VARCHAR(300)`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS budget_breakdown JSONB DEFAULT '[]'`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS payment_plan JSONB DEFAULT '[]'`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS checklist JSONB DEFAULT '[]'`,
      `ALTER TABLE projects ADD COLUMN IF NOT EXISTS project_files JSONB DEFAULT '[]'`,
      // Attendance - add check_in check_out if missing
      `ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_in TIME`,
      `ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_out TIME`,
      `ALTER TABLE attendance ADD COLUMN IF NOT EXISTS note TEXT`,
      // Users - add missing columns
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS next_salary_date DATE`,
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS designation VARCHAR(100)`,
    ];
    for (const cmd of alterCmds) {
      try { await query(cmd); } catch(e) { /* column may already exist, skip */ }
    }
    console.log('✅ Column migrations applied!');


      // ── FIX PAYMENTS STATUS CONSTRAINT (for existing tables) ──
      try {
        // Drop old constraint and add new one with under_review
        await query(`ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_status_check`);
        await query(`ALTER TABLE payments ADD CONSTRAINT payments_status_check CHECK (status IN ('pending','paid','failed','under_review'))`);
        console.log('✅ payments status constraint fixed (added under_review)');
      } catch(e) { console.log('payments constraint already ok:', e.message.slice(0,60)); }

      // ── FIX ATTENDANCE LATE STATUS (for existing tables) ──
      try {
        await query(`ALTER TABLE attendance DROP CONSTRAINT IF EXISTS attendance_status_check`);
        await query(`ALTER TABLE attendance ADD CONSTRAINT attendance_status_check CHECK (status IN ('PRESENT','ABSENT','HALF_DAY','LEAVE','LATE'))`);
        console.log('✅ attendance status constraint fixed (added LATE)');
      } catch(e) { console.log('attendance constraint already ok:', e.message.slice(0,60)); }

      // ── FIX ATTENDANCE check_in/check_out TYPE (VARCHAR if TIME not working) ──
      try {
        await query(`ALTER TABLE attendance ALTER COLUMN check_in TYPE VARCHAR(10)`);
        await query(`ALTER TABLE attendance ALTER COLUMN check_out TYPE VARCHAR(10)`);
        console.log('✅ attendance check_in/check_out changed to VARCHAR');
      } catch(e) { console.log('check_in type already ok'); }


    // ══════════════════════════════════════════════════════
    // FIX EXISTING TABLE CONSTRAINTS (safe to run multiple times)
    // Drops old constraint → adds new with all allowed values
    // ══════════════════════════════════════════════════════

    // Fix payments TYPE constraint
    try {
      await query(`ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_type_check`);
      await query(`ALTER TABLE payments ADD CONSTRAINT payments_type_check
        CHECK (type IN ('project','salary','expense','milestone','extra','other'))`);
      console.log('✅ payments type constraint fixed');
    } catch(e) { console.log('type constraint note:', e.message.slice(0,80)); }

    // Fix payments STATUS constraint
    try {
      await query(`ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_status_check`);
      await query(`ALTER TABLE payments ADD CONSTRAINT payments_status_check
        CHECK (status IN ('pending','paid','failed','under_review'))`);
      console.log('✅ payments status constraint fixed');
    } catch(e) { console.log('status constraint note:', e.message.slice(0,80)); }

    // Fix attendance STATUS constraint (add LATE)
    try {
      await query(`ALTER TABLE attendance DROP CONSTRAINT IF EXISTS attendance_status_check`);
      await query(`ALTER TABLE attendance ADD CONSTRAINT attendance_status_check
        CHECK (status IN ('PRESENT','ABSENT','HALF_DAY','LEAVE','LATE'))`);
      console.log('✅ attendance status constraint fixed (LATE added)');
    } catch(e) { console.log('attendance constraint note:', e.message.slice(0,80)); }

    // Fix check_in / check_out column type (TIME → VARCHAR for compatibility)
    try {
      await query(`ALTER TABLE attendance ALTER COLUMN check_in TYPE VARCHAR(10)`);
      await query(`ALTER TABLE attendance ALTER COLUMN check_out TYPE VARCHAR(10)`);
      console.log('✅ attendance check_in/check_out changed to VARCHAR');
    } catch(e) { console.log('check_in type note:', e.message.slice(0,60)); }

    // Add missing columns to payments
    const paymentAlters = [
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS proof_url TEXT`,
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS proof_name VARCHAR(300)`,
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS verified_by UUID`,
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS reason TEXT`,
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS milestone_name VARCHAR(200)`,
      `ALTER TABLE payments ADD COLUMN IF NOT EXISTS invoice_url TEXT`,
    ];
    for (const sql of paymentAlters) {
      try { await query(sql); } catch(e) { /* column already exists */ }
    }
    console.log('✅ payments columns verified');

    // ── SEED CEO ──
    const ceoExists = await query(`SELECT id FROM users WHERE role = 'CEO' LIMIT 1`);
    if (ceoExists.rows.length === 0) {
      const hash = bcrypt.hashSync('ArvikaAdmin@2026', 10);
      await query(
        `INSERT INTO users (id,name,email,password,role,designation,active,approval_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [uuidv4(),'Kumar Abhinash','abhiraj66369@gmail.com',hash,'CEO','Founder & CEO',true,'APPROVED']
      );
      console.log('\n✅ CEO user seeded!');
    } else { console.log('✅ CEO already exists'); }

    console.log('\n🎉 Database setup complete!\n');
  } catch (err) {
    console.error('\n❌ Setup failed:', err.message);
  } finally { await pool.end(); process.exit(0); }
}
setup();
