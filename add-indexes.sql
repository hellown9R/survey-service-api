-- Run this SQL script in your Supabase SQL Editor to add performance indexes
-- This will dramatically speed up the responses query

-- Index for survey_responses.survey_id (used in WHERE clause)
CREATE INDEX IF NOT EXISTS idx_survey_responses_survey_id
ON survey_responses(survey_id);

-- Index for survey_responses.end_user_id (used in JOIN)
CREATE INDEX IF NOT EXISTS idx_survey_responses_end_user_id
ON survey_responses(end_user_id);

-- Index for survey_responses.submitted_at (used in ORDER BY)
CREATE INDEX IF NOT EXISTS idx_survey_responses_submitted_at
ON survey_responses(submitted_at DESC);

-- Composite index for survey_responses (survey_id, submitted_at) for optimal query performance
CREATE INDEX IF NOT EXISTS idx_survey_responses_survey_submitted
ON survey_responses(survey_id, submitted_at DESC);

-- Index for end_users.id (primary key should already exist, but ensuring it)
CREATE INDEX IF NOT EXISTS idx_end_users_id
ON end_users(id);

-- Index for surveys.account_id lookup
CREATE INDEX IF NOT EXISTS idx_surveys_account_id
ON surveys(account_id);

-- Index for surveys by id and account_id (used frequently together)
CREATE INDEX IF NOT EXISTS idx_surveys_id_account
ON surveys(id, account_id);
