import 'dotenv/config';
import { pool } from './db.js';

async function test() {
  try {
    console.log('Testing database connection...');
    console.log('DATABASE_URL:', process.env.DATABASE_URL);

    const result = await pool.query('SELECT NOW()');
    console.log('✅ Database connected successfully!');
    console.log('Server time:', result.rows[0].now);

    // Check for surveys
    const surveys = await pool.query(
      'SELECT id, name, status FROM surveys WHERE account_id = $1 LIMIT 5',
      ['ece33cfd-588f-4d0a-adc7-600f386a3d59']
    );
    console.log(`\n✅ Found ${surveys.rows.length} surveys:`);
    surveys.rows.forEach(s => console.log(`  - ${s.name} (${s.status})`));

  } catch (e) {
    console.error('❌ Database error:', e.message);
    console.error('Full error:', e);
  } finally {
    await pool.end();
  }
}

test();
