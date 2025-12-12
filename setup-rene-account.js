import 'dotenv/config';
import { pool } from './db.js';
import { hashPassword } from './utils/auth.js';

async function setupReneAccount() {
  try {
    const accountId = 'ece33cfd-588f-4d0a-adc7-600f386a3d59';
    const email = 'rene@example.com';
    const password = 'password123';

    console.log('Setting up Rene\'s account with login credentials...\n');

    // Hash the password
    const passwordHash = await hashPassword(password);

    // Update the account
    const result = await pool.query(
      `UPDATE accounts
       SET email = $1, password_hash = $2, auth_provider = 'email', email_verified = true, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, name, email, auth_provider, email_verified`,
      [email, passwordHash, accountId]
    );

    if (result.rows.length === 0) {
      console.log('❌ Account not found');
    } else {
      console.log('✅ Account updated successfully:\n');
      console.log(`   ID: ${result.rows[0].id}`);
      console.log(`   Name: ${result.rows[0].name}`);
      console.log(`   Email: ${result.rows[0].email}`);
      console.log(`   Auth Provider: ${result.rows[0].auth_provider}`);
      console.log(`   Email Verified: ${result.rows[0].email_verified}`);
      console.log('\n📝 Login Credentials:');
      console.log(`   Email: ${email}`);
      console.log(`   Password: ${password}`);
      console.log('\n🔗 Login at: http://localhost:5173/login');
    }

  } catch (e) {
    if (e.code === '23505') {
      console.error('❌ Error: Email already exists in another account');
    } else {
      console.error('❌ Error:', e.message);
    }
  } finally {
    await pool.end();
  }
}

setupReneAccount();
