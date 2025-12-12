import 'dotenv/config';
import { pool } from './db.js';

async function checkSurveys() {
  try {
    // First, check the account details
    const accountResult = await pool.query(
      'SELECT * FROM accounts WHERE id = $1',
      ['ece33cfd-588f-4d0a-adc7-600f386a3d59']
    );

    console.log('=== ACCOUNT INFO ===');
    if (accountResult.rows.length > 0) {
      console.log(JSON.stringify(accountResult.rows[0], null, 2));
    } else {
      console.log('Account not found!');
    }

    // Now get all surveys for this account
    const result = await pool.query(
      'SELECT * FROM surveys WHERE account_id = $1 ORDER BY created_at DESC',
      ['ece33cfd-588f-4d0a-adc7-600f386a3d59']
    );

    console.log('\n=== SURVEYS FOR THIS ACCOUNT ===');
    console.log(`Found ${result.rows.length} survey(s):\n`);

    result.rows.forEach((survey, i) => {
      console.log(`Survey ${i + 1}:`);
      console.log(`  Name: ${survey.name}`);
      console.log(`  ID: ${survey.id}`);
      console.log(`  Status: ${survey.status}`);
      console.log(`  Created: ${survey.created_at}`);
      console.log('---');
    });

    const activeCount = result.rows.filter(s => s.status === 'active').length;
    console.log(`\n✓ Active surveys: ${activeCount}`);
    console.log(`✓ Draft surveys: ${result.rows.length - activeCount}`);

  } catch (e) {
    console.error('Error:', e);
  } finally {
    await pool.end();
  }
}

checkSurveys();
