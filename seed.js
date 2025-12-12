// seed.js
import { pool } from './db.js';
import { ACCOUNT_ID } from './config.js';

async function seed() {
  console.log('🌱 Starting seed...');

  try {
    // 1. Clean up existing data (optional, but good for reliable testing)
    await pool.query('DELETE FROM survey_responses');
    await pool.query('DELETE FROM survey_questions');
    await pool.query('DELETE FROM surveys');
    // We keep end_users to avoid losing "identity" during dev, or you can delete them too.

    // 2. Create a "Customer Satisfaction" Survey (NPS)
    const survey1 = await pool.query(
      `INSERT INTO surveys (account_id, name, status, trigger_type, created_at)
       VALUES ($1, 'Customer Satisfaction', 'active', 'immediate', NOW())
       RETURNING id`,
      [ACCOUNT_ID]
    );
    const s1Id = survey1.rows[0].id;

    await pool.query(
      `INSERT INTO survey_questions (survey_id, type, question_text, position)
       VALUES ($1, 'nps', 'How likely are you to recommend us to a friend?', 0)`,
      [s1Id]
    );

    await pool.query(
      `INSERT INTO survey_questions (survey_id, type, question_text, position)
       VALUES ($1, 'text', 'What can we do to improve?', 1)`,
      [s1Id]
    );

    // 3. Create a "Feature Request" Survey (Multiple Choice)
    const survey2 = await pool.query(
      `INSERT INTO surveys (account_id, name, status, trigger_type, created_at)
       VALUES ($1, 'Feature Priorities', 'active', 'time_delay', NOW())
       RETURNING id`,
      [ACCOUNT_ID]
    );
    const s2Id = survey2.rows[0].id;

    await pool.query(
      `INSERT INTO survey_questions (survey_id, type, question_text, options, position)
       VALUES ($1, 'multiple_choice', 'Which feature should we build next?', $2::jsonb, 0)`,
      [s2Id, JSON.stringify(['Dark Mode', 'Mobile App', 'API Access'])]
    );

    // 4. Add placeholder responses for Survey 1 (Customer Satisfaction)
    const question1 = await pool.query(
      `SELECT id FROM survey_questions WHERE survey_id = $1 AND type = 'nps' LIMIT 1`,
      [s1Id]
    );
    const q1Id = question1.rows[0]?.id;

    const textQuestion = await pool.query(
      `SELECT id FROM survey_questions WHERE survey_id = $1 AND type = 'text' LIMIT 1`,
      [s1Id]
    );
    const textQId = textQuestion.rows[0]?.id;

    // Create some end users and responses
    const users = ['user_001', 'user_002', 'user_003', 'user_004', 'user_005', 'user_006', 'user_007', 'user_008', 'user_009', 'user_010'];
    const npsScores = [10, 9, 8, 9, 7, 10, 6, 8, 9, 10]; // Mix of promoters, passives, detractors
    const feedbacks = [
      'Excellent service!',
      'Very satisfied with the product',
      'Good overall, could improve speed',
      'Love it!',
      'Pretty good',
      'Outstanding quality',
      'Needs better documentation',
      'Great experience',
      'Highly recommended',
      'Perfect!'
    ];

    for (let i = 0; i < users.length; i++) {
      // Ensure end user exists
      await pool.query(
        `INSERT INTO end_users (account_id, external_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [ACCOUNT_ID, users[i]]
      );

      // Get end user id
      const endUser = await pool.query(
        `SELECT id FROM end_users WHERE account_id = $1 AND external_id = $2`,
        [ACCOUNT_ID, users[i]]
      );
      const endUserId = endUser.rows[0].id;

      // Create response
      const answers = {};
      if (q1Id) answers[q1Id] = npsScores[i];
      if (textQId) answers[textQId] = feedbacks[i];

      await pool.query(
        `INSERT INTO survey_responses (survey_id, end_user_id, answers, submitted_at)
         VALUES ($1, $2, $3, NOW() - INTERVAL '${i} days')`,
        [s1Id, endUserId, JSON.stringify(answers)]
      );
    }

    console.log('✅ Seed complete. Created 2 active surveys with 10 sample responses.');
  } catch (e) {
    console.error('❌ Seed failed:', e);
  } finally {
    await pool.end();
  }
}

seed();