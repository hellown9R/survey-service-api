import express from 'express';
import { pool } from '../db.js';

const router = express.Router();

const requireAuth = (req, res, next) => {
  const accountId = req.headers['x-account-id'];
  if (!accountId) return res.status(401).json({ error: 'Unauthorized' });
  req.accountId = accountId;
  next();
};

router.use(requireAuth);

// GET /api/surveys
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM surveys WHERE account_id = $1 ORDER BY created_at DESC',
      [req.accountId]
    );
    res.json(result.rows);
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal error' }); }
});

// POST /api/surveys
router.post('/', async (req, res) => {
  const {
    name, status, trigger_type, trigger_value, steps, position,
    primary_color, secondary_color, font_header, font_body,
    frequency, url_rule_type, url_rule_value
  } = req.body || {};

  if (!name) return res.status(400).json({ error: 'name is required' });

  try {
    const surveyResult = await pool.query(
      `INSERT INTO surveys (
         account_id, name, status, trigger_type, trigger_value, position,
         primary_color, secondary_color, font_header, font_body,
         frequency, url_rule_type, url_rule_value, created_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
       RETURNING *`,
      [
        req.accountId, name, status || 'draft', trigger_type || 'immediate', trigger_value ?? 0,
        position || 'bottom_right', primary_color || '#111827', secondary_color || '#ffffff',
        font_header || 'Inter', font_body || 'Inter',
        frequency || 'once', url_rule_type || 'contains', url_rule_value || ''
      ]
    );

    const survey = surveyResult.rows[0];

    if (Array.isArray(steps) && steps.length > 0) {
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        await pool.query(
          `INSERT INTO survey_steps (survey_id, step_order, module_type, config, is_required, skip_logic)
           VALUES ($1, $2, $3, $4::jsonb, $5, $6::jsonb)`,
          [
            survey.id,
            step.step_order ?? i,
            step.module_type,
            JSON.stringify(step.config),
            step.is_required ?? true,
            step.skip_logic ? JSON.stringify(step.skip_logic) : null
          ]
        );
      }
    }
    res.status(201).json(survey);
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal error' }); }
});

// PUT /api/surveys/:id
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const {
    name, status, position, primary_color, secondary_color, font_header, font_body, steps,
    frequency, url_rule_type, url_rule_value
  } = req.body || {};

  try {
    const check = await pool.query('SELECT id FROM surveys WHERE id = $1 AND account_id = $2', [id, req.accountId]);
    if (check.rows.length === 0) return res.status(404).json({ error: 'Not found' });

    const surveyResult = await pool.query(
      `UPDATE surveys SET
         name = COALESCE($1, name),
         status = COALESCE($2, status),
         position = COALESCE($3, position),
         primary_color = COALESCE($4, primary_color),
         secondary_color = COALESCE($5, secondary_color),
         font_header = COALESCE($6, font_header),
         font_body = COALESCE($7, font_body),
         frequency = COALESCE($8, frequency),
         url_rule_type = COALESCE($9, url_rule_type),
         url_rule_value = COALESCE($10, url_rule_value)
       WHERE id = $11 RETURNING *`,
      [name, status, position, primary_color, secondary_color, font_header, font_body, frequency, url_rule_type, url_rule_value, id]
    );

    if (Array.isArray(steps)) {
      await pool.query('DELETE FROM survey_steps WHERE survey_id = $1', [id]);
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        await pool.query(
          `INSERT INTO survey_steps (survey_id, step_order, module_type, config, is_required, skip_logic)
           VALUES ($1, $2, $3, $4::jsonb, $5, $6::jsonb)`,
          [
            id,
            step.step_order ?? i,
            step.module_type,
            JSON.stringify(step.config),
            step.is_required ?? true,
            step.skip_logic ? JSON.stringify(step.skip_logic) : null
          ]
        );
      }
    }
    res.json(surveyResult.rows[0]);
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal error' }); }
});

// DELETE
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM surveys WHERE id = $1 AND account_id = $2 RETURNING id', [id, req.accountId]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal error' }); }
});

// GET /:id
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const surveyResult = await pool.query('SELECT * FROM surveys WHERE id = $1 AND account_id = $2', [id, req.accountId]);
    if (surveyResult.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    const stepsResult = await pool.query('SELECT * FROM survey_steps WHERE survey_id = $1 ORDER BY step_order ASC', [id]);
    res.json({ survey: surveyResult.rows[0], steps: stepsResult.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal error' }); }
});

// GET /responses
router.get('/:id/responses', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT r.id, r.survey_id, r.end_user_id, r.answers, r.submitted_at, u.external_id
       FROM survey_responses r
       JOIN end_users u ON r.end_user_id = u.id
       JOIN surveys s ON r.survey_id = s.id
       WHERE r.survey_id = $1 AND s.account_id = $2
       ORDER BY r.submitted_at DESC`,
      [id, req.accountId]
    );
    res.json(result.rows);
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal error' }); }
});

export default router;
