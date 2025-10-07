// Test Supabase Connection
// Run with: node scripts/test-supabase.js

require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

async function testConnection() {
  console.log('🔍 Testing Supabase Connection...\n')

  // Check environment variables
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    console.error('❌ ERROR: Environment variables not found!')
    console.error('   Make sure .env.local exists with:')
    console.error('   - NEXT_PUBLIC_SUPABASE_URL')
    console.error('   - NEXT_PUBLIC_SUPABASE_ANON_KEY')
    process.exit(1)
  }

  console.log('✅ Environment variables found')
  console.log(`   URL: ${url.substring(0, 30)}...`)
  console.log(`   Key: ${key.substring(0, 20)}...\n`)

  // Create Supabase client
  const supabase = createClient(url, key)

  // Test 1: Check groups table
  console.log('📊 Test 1: Checking groups table...')
  const { data: groups, error: groupsError } = await supabase
    .from('groups')
    .select('*')
    .limit(5)

  if (groupsError) {
    console.error('❌ ERROR querying groups:', groupsError.message)
    console.error('   Make sure you ran the SQL schema in Supabase!')
    return false
  }

  console.log(`✅ Groups table accessible (${groups.length} groups found)`)
  if (groups.length > 0) {
    console.log(`   Sample: ${groups[0].name}`)
  }

  // Test 2: Check storage bucket
  console.log('\n📦 Test 2: Checking storage bucket...')
  const { data: buckets, error: bucketsError } = await supabase
    .storage
    .listBuckets()

  if (bucketsError) {
    console.error('❌ ERROR accessing storage:', bucketsError.message)
    return false
  }

  const mediaBucket = buckets.find(b => b.name === 'media')
  if (!mediaBucket) {
    console.error('❌ ERROR: "media" bucket not found!')
    console.error('   Create a public bucket named "media" in Supabase Storage')
    return false
  }

  console.log('✅ Storage bucket "media" exists')
  console.log(`   Public: ${mediaBucket.public}`)

  // Test 3: Check other tables
  console.log('\n📋 Test 3: Checking other tables...')
  const tables = ['users', 'posts', 'events', 'reactions', 'group_members', 'event_attendees']
  
  for (const table of tables) {
    const { error } = await supabase
      .from(table)
      .select('id')
      .limit(1)
    
    if (error) {
      console.error(`❌ ERROR: Table "${table}" not accessible`)
      console.error(`   ${error.message}`)
      return false
    }
    console.log(`✅ Table "${table}" accessible`)
  }

  console.log('\n🎉 All tests passed! Supabase is properly configured.')
  console.log('\n📝 Next steps:')
  console.log('   1. Stop your dev server (Ctrl+C)')
  console.log('   2. Run the migration script to switch to Supabase')
  console.log('   3. Restart your dev server')
  
  return true
}

testConnection().catch(err => {
  console.error('\n💥 Unexpected error:', err.message)
  process.exit(1)
})
