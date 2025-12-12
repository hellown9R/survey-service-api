import { createClient } from '@supabase/supabase-js';
import { pool } from '../db.js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseServiceKey);

/**
 * Middleware to authenticate requests using Supabase JWT
 */
export async function supabaseAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.replace('Bearer ', '');

  try {
    // Verify the Supabase JWT
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Find or create account in our database linked to this Supabase user
    const account = await findOrCreateAccount(user);

    if (!account) {
      return res.status(500).json({ error: 'Failed to create account' });
    }

    // Attach account info to request
    req.user = user;
    req.accountId = account.id;
    req.account = account;

    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
}

/**
 * Optional auth middleware - doesn't fail if no token provided
 */
export async function optionalSupabaseAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.replace('Bearer ', '');

    try {
      const { data: { user }, error } = await supabase.auth.getUser(token);

      if (!error && user) {
        const account = await findOrCreateAccount(user);
        if (account) {
          req.user = user;
          req.accountId = account.id;
          req.account = account;
        }
      }
    } catch (error) {
      // Silently fail for optional auth
      console.error('Optional auth error:', error);
    }
  }

  next();
}

/**
 * Find or create account linked to Supabase user
 */
async function findOrCreateAccount(supabaseUser) {
  try {
    // Check if account exists with this Supabase user ID
    let result = await pool.query(
      'SELECT * FROM accounts WHERE auth_provider = $1 AND google_id = $2',
      ['supabase', supabaseUser.id]
    );

    if (result.rows.length > 0) {
      return result.rows[0];
    }

    // Check if account exists with this email
    if (supabaseUser.email) {
      result = await pool.query(
        'SELECT * FROM accounts WHERE email = $1',
        [supabaseUser.email]
      );

      if (result.rows.length > 0) {
        // Link Supabase user to existing account
        result = await pool.query(
          `UPDATE accounts
           SET google_id = $1, auth_provider = 'supabase', updated_at = CURRENT_TIMESTAMP
           WHERE id = $2
           RETURNING *`,
          [supabaseUser.id, result.rows[0].id]
        );
        return result.rows[0];
      }
    }

    // Create new account
    const name = supabaseUser.user_metadata?.name ||
                 supabaseUser.user_metadata?.full_name ||
                 supabaseUser.email?.split('@')[0] ||
                 'User';

    result = await pool.query(
      `INSERT INTO accounts (name, email, auth_provider, google_id, profile_picture, email_verified)
       VALUES ($1, $2, 'supabase', $3, $4, $5)
       RETURNING *`,
      [
        name,
        supabaseUser.email,
        supabaseUser.id,
        supabaseUser.user_metadata?.avatar_url || null,
        supabaseUser.email_confirmed_at ? true : false
      ]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Error finding/creating account:', error);
    return null;
  }
}

/**
 * Get account by Supabase user ID
 */
export async function getAccountBySupabaseId(supabaseUserId) {
  const result = await pool.query(
    'SELECT * FROM accounts WHERE auth_provider = $1 AND google_id = $2',
    ['supabase', supabaseUserId]
  );

  return result.rows[0] || null;
}

/**
 * Link existing account to Supabase user
 */
export async function linkAccountToSupabase(accountId, supabaseUser) {
  try {
    const result = await pool.query(
      `UPDATE accounts
       SET google_id = $1,
           auth_provider = 'supabase',
           email = $2,
           profile_picture = COALESCE(profile_picture, $3),
           email_verified = $4,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING *`,
      [
        supabaseUser.id,
        supabaseUser.email,
        supabaseUser.user_metadata?.avatar_url || null,
        supabaseUser.email_confirmed_at ? true : false,
        accountId
      ]
    );

    return result.rows[0] || null;
  } catch (error) {
    console.error('Error linking account:', error);
    return null;
  }
}
