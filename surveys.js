import express from 'express';
import { pool } from '../db.js';
import { ACCOUNT_ID } from '../config.js';

const router = express.Router();

// GET /api/surveys
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM surveys WHERE account_id = $1 ORDER BY created_at DESC',
      [ACCOUNT_ID]
    );
    res.json(result.rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal error' });
  }
});

// POST /api/surveys
// body: { name, trigger_type?, trigger_value?, questions?: [...] }
router.post('/', async (req, res) => {
  const { name, trigger_type, trigger_value, questions } = req.body || {};

  if (!name) {
    return res.status(400).json({ error: 'name is required' });
  }

  try {
    const surveyResult = await pool.query(
      `INSERT INTO surveys (account_id, name, status, trigger_type, trigger_value, created_at)
       VALUES ($1, $2, 'active', $3, $4, NOW())
       RETURNING *`,
      [
        ACCOUNT_ID,
        name,
        trigger_type || 'immediate',
        trigger_value ?? 0
      ]
    );

    const survey = surveyResult.rows[0];

    if (Array.isArray(questions) && questions.length > 0) {
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        await pool.query(
          `INSERT INTO survey_questions (survey_id, type, question_text, options, position)
           VALUES ($1, $2, $3, $4::jsonb, $5)`,
          [
            survey.id,
            q.type,
            q.question_text,
            q.options ? JSON.stringify(q.options) : null,
            q.position ?? i
          ]
        );
      }
    }

    res.status(201).json(survey);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal error' });
  }
});

// GET /api/surveys/:id
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const surveyResult = await pool.query(
      'SELECT * FROM surveys WHERE id = $1 AND account_id = $2',
      [id, ACCOUNT_ID]
    );
    if (surveyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }

    const questionsResult = await pool.query(
      'SELECT * FROM survey_questions WHERE survey_id = $1 ORDER BY position ASC',
      [id]
    );

    res.json({
      survey: surveyResult.rows[0],
      questions: questionsResult.rows
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal error' });
  }
});

export default router;
