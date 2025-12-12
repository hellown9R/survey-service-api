import 'dotenv/config';
import { pool } from './db.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  try {
    console.log('🔄 Running authentication migration...\n');

    const migrationPath = path.join(__dirname, 'migrations', 'add-auth-support.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');

    await pool.query(sql);

    console.log('✅ Migration completed successfully!\n');
    console.log('Added columns to accounts table:');
    console.log('  - email (VARCHAR, UNIQUE)');
    console.log('  - password_hash (VARCHAR)');
    console.log('  - auth_provider (VARCHAR, default: "email")');
    console.log('  - google_id (VARCHAR, UNIQUE)');
    console.log('  - profile_picture (VARCHAR)');
    console.log('  - email_verified (BOOLEAN)');
    console.log('  - updated_at (TIMESTAMP)\n');
    console.log('Created new tables:');
    console.log('  - sessions (for managing user sessions)');
    console.log('  - refresh_tokens (for OAuth token renewal)\n');

  } catch (e) {
    console.error('❌ Migration failed:', e.message);
    console.error('\nFull error:', e);
  } finally {
    await pool.end();
  }
}

runMigration();
