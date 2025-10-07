# Migrating to Supabase

This guide explains how to switch your Jaya Fitness App from localStorage to Supabase.

## Current Status

Your app currently uses **localStorage** for data storage. This works great for demos but data is:
- Only stored locally in the browser
- Lost when clearing browser data
- Not shared across devices
- Limited to ~5-10MB

## What Supabase Provides

- **PostgreSQL Database**: Scalable, production-ready database
- **Authentication**: Built-in user auth with email/password
- **File Storage**: Upload and store media files (images, videos, audio)
- **Real-time**: Optional real-time subscriptions
- **Row Level Security**: Built-in security policies

## Migration Steps

### 1. Complete Supabase Setup

Follow the instructions in `SUPABASE_SETUP.md`:
1. Create a Supabase project
2. Get your API credentials
3. Create `.env.local` file with your credentials
4. Run the SQL schema
5. Set up storage bucket

### 2. Update Import Statements

Once Supabase is configured, update these files to use the new store:

#### `app/page.tsx`
```typescript
// Change this:
import { getSession, seedIfEmpty } from "@/lib/store"

// To this:
import { getSession, seedIfEmpty } from "@/lib/supabase-store"
```

#### `app/dashboard/page.tsx`
```typescript
// Change this:
import { getSession, getGroups, getPosts, type Group, type Post, signOut } from "@/lib/store"

// To this:
import { getSession, getGroups, getPosts, type Group, type Post, signOut } from "@/lib/supabase-store"
```

#### `components/onboarding.tsx`
Replace the entire component import in `app/page.tsx`:
```typescript
// Change this:
import { Onboarding } from "@/components/onboarding"

// To this:
import { OnboardingSupabase as Onboarding } from "@/components/onboarding-supabase"
```

#### `components/post-composer.tsx`
```typescript
// Change this:
import { type Group, type PostCategory, addPost, type User } from "@/lib/store"

// To this:
import { type Group, type PostCategory, addPost, type User } from "@/lib/supabase-store"
```

#### `components/post-card.tsx`
```typescript
// Change this:
import { getUserById, addReaction, removeReaction, type Post } from "@/lib/store"

// To this:
import { getUserById, addReaction, removeReaction, type Post } from "@/lib/supabase-store"
```

#### `components/group-list.tsx`
```typescript
// Change this:
import { getGroups, getNearbyGroups, createGroup, joinGroup, leaveGroup } from "@/lib/store"

// To this:
import { getGroups, getNearbyGroups, createGroup, joinGroup, leaveGroup } from "@/lib/supabase-store"
```

#### `components/event-list.tsx`
```typescript
// Change this:
import { getEvents, getGroups, addEvent, rsvpEvent, cancelRsvpEvent } from "@/lib/store"

// To this:
import { getEvents, getGroups, addEvent, rsvpEvent, cancelRsvpEvent } from "@/lib/supabase-store"
```

### 3. Restart Development Server

```bash
# Stop current server (Ctrl+C)
npm run dev
```

### 4. Test the Migration

1. Open http://localhost:3000
2. Create a new account (now requires email/password)
3. Upload a post with media
4. Check your Supabase dashboard:
   - **Table Editor** > `users` - should see your user
   - **Table Editor** > `posts` - should see your post
   - **Storage** > `media` - should see uploaded files

## Key Differences

### Authentication
- **Before**: Just name and location
- **After**: Email and password required (handled by Supabase Auth)

### Media Storage
- **Before**: Blob URLs stored in localStorage
- **After**: Files uploaded to Supabase Storage, public URLs stored in database

### Data Persistence
- **Before**: Browser localStorage only
- **After**: PostgreSQL database, accessible from any device

### API Calls
- **Before**: Synchronous localStorage reads/writes
- **After**: Async database queries (already handled by SWR)

## Rollback

If you need to go back to localStorage:
1. Simply revert the import changes
2. Change back to `@/lib/store` and `@/components/onboarding`
3. Restart dev server

## Troubleshooting

### "Invalid API key" errors
- Check `.env.local` has correct values
- Restart dev server after creating/editing `.env.local`

### "Failed to upload" errors
- Verify storage bucket `media` exists
- Check storage policies are configured
- Ensure bucket is set to public

### "User not found" errors
- Make sure SQL schema was run successfully
- Check Supabase logs in dashboard

### Data not showing
- Check browser console for errors
- Verify RLS policies in Supabase dashboard
- Check table data in Table Editor

## Need Help?

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Discord](https://discord.supabase.com)
- Check `SUPABASE_SETUP.md` for setup instructions
