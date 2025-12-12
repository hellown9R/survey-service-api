import 'dotenv/config';
import { pool } from '../db.js';

async function migrateToSteps() {
  console.log('🔄 Starting migration to steps architecture...\n');

  try {
    // 1. Delete all existing data
    console.log('1️⃣ Cleaning existing data...');
    await pool.query('DELETE FROM survey_responses');
    console.log('   ✅ Deleted survey_responses');

    await pool.query('DELETE FROM survey_questions');
    console.log('   ✅ Deleted survey_questions');

    await pool.query('DELETE FROM surveys');
    console.log('   ✅ Deleted surveys');

    await pool.query('DELETE FROM end_users');
    console.log('   ✅ Deleted end_users\n');

    // 2. Drop old table
    console.log('2️⃣ Dropping survey_questions table...');
    await pool.query('DROP TABLE IF EXISTS survey_questions CASCADE');
    console.log('   ✅ Dropped survey_questions\n');

    // 3. Create new survey_steps table
    console.log('3️⃣ Creating survey_steps table...');
    await pool.query(`
      CREATE TABLE survey_steps (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        survey_id UUID NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
        step_order INTEGER NOT NULL,
        module_type VARCHAR(50) NOT NULL,
        config JSONB NOT NULL DEFAULT '{}',
        is_required BOOLEAN DEFAULT true,
        skip_logic JSONB DEFAULT NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(survey_id, step_order)
      )
    `);
    console.log('   ✅ Created survey_steps table');

    await pool.query(`
      CREATE INDEX idx_survey_steps_survey_id ON survey_steps(survey_id)
    `);
    console.log('   ✅ Created survey_id index');

    await pool.query(`
      CREATE INDEX idx_survey_steps_order ON survey_steps(survey_id, step_order)
    `);
    console.log('   ✅ Created order index\n');

    // 4. Update survey_responses to use step-based answers
    console.log('4️⃣ Migration complete! 🎉\n');
    console.log('Next steps:');
    console.log('  - Create new surveys with the updated UI');
    console.log('  - Each survey will have modular steps');
    console.log('  - Drag and drop to reorder steps\n');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrateToSteps();
