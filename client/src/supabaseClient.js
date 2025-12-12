import { createClient } from '@supabase/supabase-js'

// ⚠️ REPLACE THESE WITH YOUR KEYS FROM SUPABASE DASHBOARD -> SETTINGS -> API
const supabaseUrl = 'https://xcmclztdsoptefbwkwdb.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjbWNsenRkc29wdGVmYndrd2RiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQyNjQwMzEsImV4cCI6MjA3OTg0MDAzMX0.L6FamxnxOyPWSp7sSMqcj5NQQfDmtKdCe-M7YgiEmjw'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)