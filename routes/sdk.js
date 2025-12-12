import express from 'express';
import { pool } from '../db.js';

const router = express.Router();

// POST /sdk/get-survey
// body: { userId, accountId } <--- NEW: requires accountId
router.post('/get-survey', async (req, res) => {
  const { userId, accountId } = req.body || {};

  if (!userId || !accountId) {
    return res.status(400).json({ error: 'userId and accountId required' });
  }

  try {
    // 1. Upsert End User (Scoped to Account)
    const endUser = await pool.query(
      `INSERT INTO end_users (account_id, external_id, created_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (account_id, external_id)
       DO UPDATE SET external_id = EXCLUDED.external_id
       RETURNING id`,
      [accountId, userId]
    );

    const endUserId = endUser.rows[0].id;

    // 2. Find Active Survey for THIS Account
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
      [accountId, endUserId]
    );

    if (surveyResult.rows.length === 0) {
      return res.json({ survey: null });
    }

    const survey = surveyResult.rows[0];

    const stepsResult = await pool.query(
      'SELECT * FROM survey_steps WHERE survey_id = $1 ORDER BY step_order ASC',
      [survey.id]
    );

    res.json({
      survey: {
        id: survey.id,
        name: survey.name,
        position: survey.position,
        primary_color: survey.primary_color,
        secondary_color: survey.secondary_color,
        font_header: survey.font_header,
        font_body: survey.font_body,
        steps: stepsResult.rows
      }
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal error' });
  }
});

export default router;