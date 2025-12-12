import 'dotenv/config';
import { supabase, linkAccountToSupabase } from './utils/supabase-auth.js';

async function createSupabaseUser() {
  const email = 'rene@sirvey.com';
  const password = 'password123';
  const accountId = 'ece33cfd-588f-4d0a-adc7-600f386a3d59';

  try {
    console.log('Creating Supabase user for Rene...\n');

    // Create user in Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name: 'Rene',
        full_name: 'Rene'
      }
    });

    if (error) {
      console.error('❌ Error creating Supabase user:', error.message);
      return;
    }

    console.log('✅ Supabase user created successfully');
    console.log(`   Supabase User ID: ${data.user.id}`);
    console.log(`   Email: ${data.user.email}`);

    // Link to existing account
    console.log('\nLinking to existing account...');
    const account = await linkAccountToSupabase(accountId, data.user);

    if (account) {
      console.log('✅ Account linked successfully\n');
      console.log('Account details:');
      console.log(`   Account ID: ${account.id}`);
      console.log(`   Name: ${account.name}`);
      console.log(`   Email: ${account.email}`);
      console.log(`   Auth Provider: ${account.auth_provider}`);
      console.log(`   Supabase ID: ${account.google_id}`);

      console.log('\n📝 Login Credentials:');
      console.log(`   Email: ${email}`);
      console.log(`   Password: ${password}`);
      console.log('\n🔗 Login at: http://localhost:5173');
    } else {
      console.log('❌ Failed to link account');
    }

  } catch (e) {
    console.error('❌ Error:', e.message);
  }
}

createSupabaseUser();
