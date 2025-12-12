# Authentication Setup

This document explains the authentication system that supports both Google OAuth and email/password login.

## Database Schema

### Accounts Table (Updated)
- `id` - UUID primary key
- `name` - User's display name
- `email` - Unique email address (required for all auth methods)
- `password_hash` - Bcrypt hashed password (NULL for OAuth users)
- `auth_provider` - Authentication method: 'email' or 'google'
- `google_id` - Google OAuth user ID (NULL for email/password users)
- `profile_picture` - URL to profile picture (from OAuth providers)
- `email_verified` - Boolean indicating if email is verified
- `created_at` - Account creation timestamp
- `updated_at` - Last update timestamp

### New Tables

#### Sessions Table
Manages user authentication sessions:
- `id` - UUID primary key
- `account_id` - Foreign key to accounts
- `token` - Session token (unique)
- `expires_at` - Token expiration timestamp
- `created_at` - Session creation time
- `user_agent` - Browser/client information
- `ip_address` - Client IP address

#### Refresh Tokens Table
Stores OAuth refresh tokens:
- `id` - UUID primary key
- `account_id` - Foreign key to accounts
- `token` - Refresh token (unique)
- `expires_at` - Token expiration timestamp
- `created_at` - Token creation time

## API Endpoints

### POST /auth/register
Register a new user with email/password.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123",
  "name": "John Doe"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "authProvider": "email"
  }
}
```

### POST /auth/login
Login with email/password.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "authProvider": "email"
  }
}
```

### POST /auth/google
Authenticate with Google OAuth.

**Request:**
```json
{
  "token": "google-id-token-from-client"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "user@gmail.com",
    "name": "John Doe",
    "profilePicture": "https://lh3.googleusercontent.com/...",
    "authProvider": "google"
  }
}
```

### GET /auth/me
Get current authenticated user information.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "John Doe",
  "profilePicture": null,
  "authProvider": "email",
  "emailVerified": false,
  "createdAt": "2025-12-09T..."
}
```

### POST /auth/logout
Logout the current user.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "message": "Logged out successfully"
}
```

## Environment Variables

Add these to your `.env` file:

```env
JWT_SECRET=your-secret-jwt-key-change-this-in-production
GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

### Getting Google OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Navigate to "APIs & Services" > "Credentials"
4. Click "Create Credentials" > "OAuth 2.0 Client ID"
5. Configure the consent screen
6. Select "Web application" as application type
7. Add authorized JavaScript origins:
   - `http://localhost:5173` (for development)
   - Your production domain
8. Add authorized redirect URIs (if using redirect flow)
9. Copy the Client ID and paste it into `.env`

## Authentication Flow

### Email/Password Flow
1. User registers with POST /auth/register
2. Server hashes password with bcrypt
3. Creates account record with `auth_provider='email'`
4. Returns JWT token
5. Client stores token (localStorage/cookie)
6. Client sends token in Authorization header for authenticated requests

### Google OAuth Flow
1. Client integrates Google Sign-In button
2. User clicks "Sign in with Google"
3. Google authentication popup appears
4. User authorizes the application
5. Client receives Google ID token
6. Client sends token to POST /auth/google
7. Server verifies token with Google
8. Server creates/updates account with `auth_provider='google'`
9. Returns JWT token
10. Client stores token for authenticated requests

## Migration Between Auth Methods

The system supports users migrating from email/password to Google OAuth:

- If a user with `auth_provider='email'` signs in with Google using the same email
- The system will link their Google account to the existing account
- Updates `google_id` and `auth_provider` to 'google'
- User can then use either method to login

## Security Features

1. **Password Hashing**: Uses bcrypt with 10 salt rounds
2. **JWT Tokens**: Expire after 7 days (configurable)
3. **Google Token Verification**: Server-side verification with Google's library
4. **Input Validation**: Express-validator for email format and password length
5. **Unique Constraints**: Email and google_id are unique in database
6. **SQL Injection Protection**: Parameterized queries with pg library

## Usage in Frontend

### Register Example
```javascript
const response = await fetch('http://localhost:8080/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123',
    name: 'John Doe'
  })
});

const { token, user } = await response.json();
localStorage.setItem('token', token);
```

### Login Example
```javascript
const response = await fetch('http://localhost:8080/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123'
  })
});

const { token, user } = await response.json();
localStorage.setItem('token', token);
```

### Google OAuth Example
```javascript
// Using Google Sign-In library
google.accounts.id.initialize({
  client_id: 'YOUR_GOOGLE_CLIENT_ID',
  callback: async (response) => {
    const result = await fetch('http://localhost:8080/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: response.credential })
    });

    const { token, user } = await result.json();
    localStorage.setItem('token', token);
  }
});
```

### Authenticated Requests
```javascript
const token = localStorage.getItem('token');

const response = await fetch('http://localhost:8080/api/surveys', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

## Testing the Migration

To test the database migration:

```bash
npm run migrate
```

This will:
- Add email and auth columns to accounts table
- Create sessions and refresh_tokens tables
- Add indexes for performance
- Set up triggers for updated_at

## Next Steps

1. Update your frontend to include Google Sign-In button
2. Configure Google OAuth credentials
3. Update JWT_SECRET to a secure random value in production
4. Consider implementing:
   - Email verification flow
   - Password reset functionality
   - Rate limiting on auth endpoints
   - Two-factor authentication
   - Session management UI

## Protected Routes

To protect routes, use the `authMiddleware`:

```javascript
import { authMiddleware } from './utils/auth.js';

router.get('/protected', authMiddleware, (req, res) => {
  // req.accountId contains the authenticated user's ID
  res.json({ message: `Hello user ${req.accountId}` });
});
```

For optional authentication:

```javascript
import { optionalAuthMiddleware } from './utils/auth.js';

router.get('/maybe-protected', optionalAuthMiddleware, (req, res) => {
  if (req.accountId) {
    // User is authenticated
  } else {
    // User is not authenticated
  }
});
```
