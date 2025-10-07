# Supabase Setup Guide for Jaya Fitness App

## Step 1: Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and sign up/login
2. Click "New Project"
3. Fill in:
   - **Project Name**: `jaya-fitness-app`
   - **Database Password**: (choose a strong password and save it)
   - **Region**: Choose closest to your users
4. Click "Create new project" and wait for setup to complete (~2 minutes)

## Step 2: Get Your API Credentials

1. In your Supabase project dashboard, click on the **Settings** icon (gear) in the sidebar
2. Go to **API** section
3. Copy these values:
   - **Project URL** (under "Project URL")
   - **anon public** key (under "Project API keys")

## Step 3: Create Environment Variables File

1. In your project root (`jaya-fitness-app`), create a file named `.env.local`
2. Add the following content (replace with your actual values):

```env
NEXT_PUBLIC_SUPABASE_URL=your_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

Example:
```env
NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Step 4: Set Up Database Schema

1. In your Supabase project dashboard, click on **SQL Editor** in the sidebar
2. Click "New query"
3. Copy and paste the SQL schema from `SUPABASE_SCHEMA.sql` (created in this project)
4. Click "Run" to execute the schema

## Step 5: Set Up Storage Buckets

1. In Supabase dashboard, go to **Storage** in the sidebar
2. Click "Create a new bucket"
3. Create a bucket named `media`
4. Set it to **Public** (so users can view uploaded images/videos)
5. Click "Create bucket"

## Step 6: Configure Storage Policies

1. Click on the `media` bucket
2. Go to **Policies** tab
3. Add these policies:

**Policy 1: Allow authenticated users to upload**
- Policy name: `Allow authenticated uploads`
- Target roles: `authenticated`
- Policy definition: `INSERT`
- Using expression: `true`

**Policy 2: Allow public read access**
- Policy name: `Allow public read`
- Target roles: `public`
- Policy definition: `SELECT`
- Using expression: `true`

**Policy 3: Allow users to delete their own files**
- Policy name: `Allow users to delete own files`
- Target roles: `authenticated`
- Policy definition: `DELETE`
- Using expression: `auth.uid()::text = (storage.foldername(name))[1]`

## Step 7: Restart Your Development Server

1. Stop your current dev server (Ctrl+C)
2. Run: `npm run dev`
3. The app should now connect to Supabase!

## Troubleshooting

### "Invalid API key" error
- Double-check your `.env.local` file has the correct values
- Make sure there are no extra spaces or quotes
- Restart your dev server after creating/editing `.env.local`

### "Failed to fetch" errors
- Check your Supabase project is running (green status in dashboard)
- Verify your Project URL is correct
- Check your internet connection

### Database errors
- Make sure you ran the SQL schema from Step 4
- Check the Supabase logs in the dashboard under **Logs**

## Next Steps

Once setup is complete:
1. Create a new account in the app
2. Your data will now be stored in Supabase instead of localStorage
3. You can view your data in the Supabase dashboard under **Table Editor**
4. Uploaded media files will appear in **Storage** > `media` bucket

## Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Auth Guide](https://supabase.com/docs/guides/auth)
- [Supabase Storage Guide](https://supabase.com/docs/guides/storage)
