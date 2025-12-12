import 'dotenv/config';
import { pool } from './db.js';

async function findAccount(emailPattern) {
  try {
    console.log(`Searching for accounts matching: ${emailPattern}\n`);

    // Search by email or name
    const result = await pool.query(
      `SELECT id, name, email, auth_provider, created_at
       FROM accounts
       WHERE email ILIKE $1 OR name ILIKE $1
       ORDER BY created_at DESC`,
      [`%${emailPattern}%`]
    );

    if (result.rows.length === 0) {
      console.log('No accounts found.');
      console.log('\nAll accounts in database:');

      const allAccounts = await pool.query(
        'SELECT id, name, email, auth_provider, created_at FROM accounts ORDER BY created_at DESC'
      );

      allAccounts.rows.forEach((account, i) => {
        console.log(`\n${i + 1}. Account:`);
        console.log(`   ID: ${account.id}`);
        console.log(`   Name: ${account.name || 'NULL'}`);
        console.log(`   Email: ${account.email || 'NULL'}`);
        console.log(`   Auth: ${account.auth_provider || 'NULL'}`);
        console.log(`   Created: ${account.created_at}`);
      });
    } else {
      console.log(`Found ${result.rows.length} matching account(s):\n`);

      for (const account of result.rows) {
        console.log('Account:');
        console.log(`  ID: ${account.id}`);
        console.log(`  Name: ${account.name || 'NULL'}`);
        console.log(`  Email: ${account.email || 'NULL'}`);
        console.log(`  Auth Provider: ${account.auth_provider || 'NULL'}`);
        console.log(`  Created: ${account.created_at}`);

        // Get survey count for this account
        const surveyCount = await pool.query(
          'SELECT COUNT(*) as count FROM surveys WHERE account_id = $1',
          [account.id]
        );

        console.log(`  Surveys: ${surveyCount.rows[0].count}`);
        console.log('');
      }

      console.log('\nTo view surveys in test.html, use this URL:');
      console.log(`http://localhost:8080/test.html?accountId=${result.rows[0].id}`);
    }

  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await pool.end();
  }
}

const searchTerm = process.argv[2] || 'pablo';
findAccount(searchTerm);
