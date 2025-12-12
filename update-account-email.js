import 'dotenv/config';
import { pool } from './db.js';

async function updateAccountEmail(accountId, email) {
  try {
    console.log(`Updating account ${accountId} with email: ${email}\n`);

    const result = await pool.query(
      `UPDATE accounts
       SET email = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, name, email, auth_provider, created_at`,
      [email, accountId]
    );

    if (result.rows.length === 0) {
      console.log('❌ Account not found');
    } else {
      console.log('✅ Account updated successfully:');
      console.log(JSON.stringify(result.rows[0], null, 2));

      console.log(`\nYou can now view surveys at:`);
      console.log(`http://localhost:8080/test.html?accountId=${accountId}`);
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

const accountId = process.argv[2];
const email = process.argv[3];

if (!accountId || !email) {
  console.log('Usage: node update-account-email.js <account-id> <email>');
  console.log('Example: node update-account-email.js ece33cfd-588f-4d0a-adc7-600f386a3d59 pabloguidi.ar@gmail.com');
  process.exit(1);
}

updateAccountEmail(accountId, email);
