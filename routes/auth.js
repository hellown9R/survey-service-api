import express from 'express';
import { body, validationResult } from 'express-validator';
import {
  generateToken,
  createEmailUser,
  authenticateEmailUser,
  verifyGoogleToken,
  createOrUpdateGoogleUser,
  authMiddleware,
} from '../utils/auth.js';
import { supabaseAuthMiddleware } from '../utils/supabase-auth.js';
import { pool } from '../db.js';

const router = express.Router();

/**
 * POST /auth/register
 * Register new user with email/password
 */
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    body('name').trim().notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, name } = req.body;

    try {
      // Check if user already exists
      const existing = await pool.query(
        'SELECT id FROM accounts WHERE email = $1',
        [email]
      );

      if (existing.rows.length > 0) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      // Create user
      const user = await createEmailUser(email, password, name);

      // Generate token
      const token = generateToken(user.id);

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          authProvider: user.auth_provider,
        },
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Registration failed' });
    }
  }
);

/**
 * POST /auth/login
 * Login with email/password
 */
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    try {
      const user = await authenticateEmailUser(email, password);

      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const token = generateToken(user.id);

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          authProvider: user.auth_provider,
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Login failed' });
    }
  }
);

/**
 * POST /auth/google
 * Authenticate with Google OAuth
 */
router.post('/google', async (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ error: 'Google token required' });
  }

  try {
    // Verify Google token
    const googleData = await verifyGoogleToken(token);

    if (!googleData) {
      return res.status(401).json({ error: 'Invalid Google token' });
    }

    // Create or update user
    const user = await createOrUpdateGoogleUser(googleData);

    // Generate JWT
    const jwtToken = generateToken(user.id);

    res.json({
      token: jwtToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        profilePicture: user.profile_picture,
        authProvider: user.auth_provider,
      },
    });
  } catch (error) {
    console.error('Google auth error:', error);
    res.status(500).json({ error: 'Google authentication failed' });
  }
});

/**
 * GET /auth/me
 * Get current authenticated user (using Supabase auth)
 */
router.get('/me', supabaseAuthMiddleware, async (req, res) => {
  try {
    // req.account is already populated by supabaseAuthMiddleware
    const user = req.account;

    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      profilePicture: user.profile_picture,
      authProvider: user.auth_provider,
      emailVerified: user.email_verified,
      createdAt: user.created_at,
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

/**
 * POST /auth/logout
 * Logout user (client should delete token)
 */
router.post('/logout', authMiddleware, (req, res) => {
  // With JWT, logout is handled client-side by deleting the token
  // If you implement session tokens in the database, delete them here
  res.json({ message: 'Logged out successfully' });
});

export default router;
