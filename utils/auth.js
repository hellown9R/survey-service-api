import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { OAuth2Client } from 'google-auth-library';
import { pool } from '../db.js';

// JWT secret - should be in environment variables in production
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';
const SALT_ROUNDS = 10;

// Google OAuth client
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Generate JWT token for a user
 */
export function generateToken(accountId) {
  return jwt.sign({ accountId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify JWT token
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * Hash password using bcrypt
 */
export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compare password with hash
 */
export async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/**
 * Verify Google OAuth token
 */
export async function verifyGoogleToken(token) {
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    return {
      googleId: payload.sub,
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
      emailVerified: payload.email_verified,
    };
  } catch (error) {
    console.error('Google token verification failed:', error);
    return null;
  }
}

/**
 * Create or update user from Google OAuth
 */
export async function createOrUpdateGoogleUser(googleData) {
  const { googleId, email, name, picture, emailVerified } = googleData;

  // Check if user exists by google_id
  let result = await pool.query(
    'SELECT * FROM accounts WHERE google_id = $1',
    [googleId]
  );

  if (result.rows.length > 0) {
    // Update existing user
    result = await pool.query(
      `UPDATE accounts
       SET email = $1, name = $2, profile_picture = $3, email_verified = $4, updated_at = CURRENT_TIMESTAMP
       WHERE google_id = $5
       RETURNING *`,
      [email, name, picture, emailVerified, googleId]
    );
    return result.rows[0];
  }

  // Check if user exists by email (migrating from email/password to Google)
  result = await pool.query(
    'SELECT * FROM accounts WHERE email = $1',
    [email]
  );

  if (result.rows.length > 0) {
    // Link Google account to existing email account
    result = await pool.query(
      `UPDATE accounts
       SET google_id = $1, auth_provider = 'google', profile_picture = $2, email_verified = $3, updated_at = CURRENT_TIMESTAMP
       WHERE email = $4
       RETURNING *`,
      [googleId, picture, emailVerified, email]
    );
    return result.rows[0];
  }

  // Create new user
  result = await pool.query(
    `INSERT INTO accounts (email, name, google_id, auth_provider, profile_picture, email_verified)
     VALUES ($1, $2, $3, 'google', $4, $5)
     RETURNING *`,
    [email, name, googleId, picture, emailVerified]
  );

  return result.rows[0];
}

/**
 * Create user with email/password
 */
export async function createEmailUser(email, password, name) {
  const passwordHash = await hashPassword(password);

  const result = await pool.query(
    `INSERT INTO accounts (email, password_hash, name, auth_provider)
     VALUES ($1, $2, $3, 'email')
     RETURNING id, email, name, auth_provider, created_at`,
    [email, passwordHash, name]
  );

  return result.rows[0];
}

/**
 * Authenticate user with email/password
 */
export async function authenticateEmailUser(email, password) {
  const result = await pool.query(
    'SELECT * FROM accounts WHERE email = $1 AND auth_provider = $2',
    [email, 'email']
  );

  if (result.rows.length === 0) {
    return null;
  }

  const user = result.rows[0];
  const isValid = await comparePassword(password, user.password_hash);

  if (!isValid) {
    return null;
  }

  // Return user without password_hash
  const { password_hash, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

/**
 * Middleware to authenticate requests
 */
export function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.token;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  req.accountId = decoded.accountId;
  next();
}

/**
 * Optional auth middleware - doesn't fail if no token provided
 */
export function optionalAuthMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.token;

  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      req.accountId = decoded.accountId;
    }
  }

  next();
}
