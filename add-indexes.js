// add-indexes.js
// Run this once to add performance indexes to the database
import { pool } from './db.js';

async function addIndexes() {
  console.log('🔧 Adding database indexes for performance...');

  try {
    // Index for survey_responses.survey_id (used in WHERE clause)
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_survey_responses_survey_id
      ON survey_responses(survey_id)
    `);
    console.log('✅ Added index on survey_responses.survey_id');

    // Index for survey_responses.end_user_id (used in JOIN)
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_survey_responses_end_user_id
      ON survey_responses(end_user_id)
    `);
    console.log('✅ Added index on survey_responses.end_user_id');

    // Index for survey_responses.submitted_at (used in ORDER BY)
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_survey_responses_submitted_at
      ON survey_responses(submitted_at DESC)
    `);
    console.log('✅ Added index on survey_responses.submitted_at');

    // Composite index for survey_responses (survey_id, submitted_at) for optimal query performance
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_survey_responses_survey_submitted
      ON survey_responses(survey_id, submitted_at DESC)
    `);
    console.log('✅ Added composite index on survey_responses(survey_id, submitted_at)');

    // Index for end_users.id (primary key, but making sure)
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_end_users_id
      ON end_users(id)
    `);
    console.log('✅ Added index on end_users.id');

    // Index for surveys lookup
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_surveys_account_id
      ON surveys(account_id)
    `);
    console.log('✅ Added index on surveys.account_id');

    console.log('🎉 All indexes added successfully!');
  } catch (e) {
    console.error('❌ Error adding indexes:', e);
  } finally {
    await pool.end();
  }
}

addIndexes();
