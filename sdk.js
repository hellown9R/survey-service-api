import express from 'express';
import { pool } from '../db.js';
import { ACCOUNT_ID } from '../config.js';

const router = express.Router();

// POST /sdk/get-survey
// body: { userId }
router.post('/get-survey', async (req, res) => {
  const { userId } = req.body || {};

  if (!userId) {
    return res.status(400).json({ error: 'userId required' });
  }

  try {
    // upsert end_user
    const endUser = await pool.query(
      `INSERT INTO end_users (account_id, external_id, created_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (account_id, external_id)
       DO UPDATE SET external_id = EXCLUDED.external_id
       RETURNING id`,
      [ACCOUNT_ID, userId]
    );

    const endUserId = endUser.rows[0].id;

    // find one active survey user hasn't responded to
    const surveyResult = await pool.query(
      `
      SELECT s.*
      FROM surveys s
      WHERE s.account_id = $1
        AND s.status = 'active'
        AND NOT EXISTS (
          SELECT 1
          FROM survey_responses r
          WHERE r.survey_id = s.id
            AND r.end_user_id = $2
        )
      ORDER BY s.created_at DESC
      LIMIT 1
      `,
      [ACCOUNT_ID, endUserId]
    );

    if (surveyResult.rows.length === 0) {
      return res.json({ survey: null });
    }

    const survey = surveyResult.rows[0];

    const questionsResult = await pool.query(
      'SELECT * FROM survey_questions WHERE survey_id = $1 ORDER BY position ASC',
      [survey.id]
    );

    res.json({
      survey: {
        id: survey.id,
        name: survey.name,
        questions: questionsResult.rows
      }
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal error' });
  }
});

export default router;
