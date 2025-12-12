import 'dotenv/config';
import { pool } from '../db.js';

async function restoreOriginal() {
  console.log('🔄 Restoring original schema...\n');

  try {
    // Drop survey_steps table
    console.log('1️⃣ Dropping survey_steps table...');
    await pool.query('DROP TABLE IF EXISTS survey_steps CASCADE');
    console.log('   ✅ Dropped survey_steps\n');

    // Recreate survey_questions table
    console.log('2️⃣ Recreating survey_questions table...');
    await pool.query(`
      CREATE TABLE survey_questions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        survey_id UUID NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL,
        question_text TEXT NOT NULL,
        options JSONB DEFAULT NULL,
        position INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('   ✅ Created survey_questions table');

    await pool.query(`
      CREATE INDEX idx_survey_questions_survey_id ON survey_questions(survey_id)
    `);
    console.log('   ✅ Created index\n');

    console.log('✅ Restoration complete!\n');

  } catch (error) {
    console.error('❌ Restoration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

restoreOriginal();
