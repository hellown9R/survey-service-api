import express from 'express';
import { pool } from '../db.js';
import { ACCOUNT_ID } from '../config.js';

const router = express.Router();

// POST /sdk/responses
// body: { userId, surveyId, answers }
router.post('/', async (req, res) => {
  const { userId, surveyId, answers } = req.body || {};

  if (!userId || !surveyId || !answers) {
    return res.status(400).json({ error: 'userId, surveyId, answers required' });
  }

  try {
    const endUser = await pool.query(
      `SELECT id FROM end_users
       WHERE account_id = $1 AND external_id = $2`,
      [ACCOUNT_ID, userId]
    );

    if (endUser.rows.length === 0) {
      return res.status(400).json({ error: 'Unknown end user' });
    }

    const endUserId = endUser.rows[0].id;

    await pool.query(
      `INSERT INTO survey_responses (survey_id, end_user_id, answers, submitted_at)
       VALUES ($1, $2, $3::jsonb, NOW())`,
      [surveyId, endUserId, JSON.stringify(answers)]
    );

    res.status(201).json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal error' });
  }
});

export default router;
