import { createClient } from './supabase/client'
import type { User as SupabaseUser } from '@supabase/supabase-js'

// Types
export type Interest = "running" | "gym" | "cycling" | "yoga"

export type User = {
  id: string
  name: string
  location: string
  interest: Interest
  groups: string[] // computed from group_members
}

export type Group = {
  id: string
  name: string
  location: string
  members: string[] // computed from group_members
  privacy: "open" | "closed" | "invite"
}

export type PostCategory = "pre-workout" | "post-workout" | "rest-day"

export type Reaction = {
  userId: string
  kind: "encourage"
}

export type Media = {
  type: "video" | "audio" | "image"
  url: string
  mime: string
  name: string
}

export type Post = {
  id: string
  authorId: string
  caption: string
  category: PostCategory
  visibility: "public" | "group"
  groupId?: string
  media: Media
  reactions: Reaction[]
  createdAt: number
}

export type Event = {
  id: string
  title: string
  description?: string
  date: number
  groupId?: string
  attendees: string[]
}

type Session = {
  user: User | null
}

const supabase = createClient()

// Session Management
let cachedSession: Session = { user: null }

export async function getSession(): Promise<Session> {
  const { data: { user: authUser } } = await supabase.auth.getUser()
  
  if (!authUser) {
    cachedSession = { user: null }
    return cachedSession
  }

  // Fetch user profile from database
  const { data: userProfile } = await supabase
    .from('users')
    .select('*')
    .eq('id', authUser.id)
    .single()

  if (!userProfile) {
    cachedSession = { user: null }
    return cachedSession
  }

  // Fetch user's groups
  const { data: groupMemberships } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', authUser.id)

  const user: User = {
    id: userProfile.id,
    name: userProfile.name,
    location: userProfile.location,
    interest: userProfile.interest,
    groups: groupMemberships?.map(gm => gm.group_id) || []
  }

  cachedSession = { user }
  return cachedSession
}

export async function signOut(): Promise<Session> {
  await supabase.auth.signOut()
  cachedSession = { user: null }
  return cachedSession
}

export async function createUser(input: { name: string; location: string; interest: Interest; email: string; password: string }) {
  // Create auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
  })

  if (authError || !authData.user) {
    throw new Error(authError?.message || 'Failed to create user')
  }

  // Create user profile
  const { error: profileError } = await supabase
    .from('users')
    .insert({
      id: authData.user.id,
      name: input.name,
      location: input.location,
      interest: input.interest,
    })

  if (profileError) {
    throw new Error(profileError.message)
  }

  await getSession() // Refresh session
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    throw new Error(error.message)
  }

  await getSession() // Refresh session
}

export async function getUserById(id: string): Promise<User | undefined> {
  const { data: userProfile } = await supabase
    .from('users')
    .select('*')
    .eq('id', id)
    .single()

  if (!userProfile) return undefined

  const { data: groupMemberships } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', id)

  return {
    id: userProfile.id,
    name: userProfile.name,
    location: userProfile.location,
    interest: userProfile.interest,
    groups: groupMemberships?.map(gm => gm.group_id) || []
  }
}

// Groups
export async function getGroups(): Promise<Group[]> {
  const { data: groups } = await supabase
    .from('groups')
    .select('*')
    .order('created_at', { ascending: false })

  if (!groups) return []

  // Fetch members for each group
  const groupsWithMembers = await Promise.all(
    groups.map(async (group) => {
      const { data: members } = await supabase
        .from('group_members')
        .select('user_id')
        .eq('group_id', group.id)

      return {
        id: group.id,
        name: group.name,
        location: group.location,
        privacy: group.privacy,
        members: members?.map(m => m.user_id) || []
      }
    })
  )

  return groupsWithMembers
}

export async function getNearbyGroups(locationQuery: string): Promise<Group[]> {
  const { data: groups } = await supabase
    .from('groups')
    .select('*')
    .ilike('location', `%${locationQuery}%`)
    .limit(5)

  if (!groups || groups.length === 0) {
    // Return first 3 groups if no matches
    const { data: fallbackGroups } = await supabase
      .from('groups')
      .select('*')
      .limit(3)
    
    if (!fallbackGroups) return []
    groups.splice(0, groups.length, ...fallbackGroups)
  }

  // Fetch members for each group
  const groupsWithMembers = await Promise.all(
    groups.map(async (group) => {
      const { data: members } = await supabase
        .from('group_members')
        .select('user_id')
        .eq('group_id', group.id)

      return {
        id: group.id,
        name: group.name,
        location: group.location,
        privacy: group.privacy,
        members: members?.map(m => m.user_id) || []
      }
    })
  )

  return groupsWithMembers
}

export async function createGroup(input: { name: string; location?: string }) {
  const { error } = await supabase
    .from('groups')
    .insert({
      name: input.name,
      location: input.location || 'San Francisco, CA',
      privacy: 'open'
    })

  if (error) {
    throw new Error(error.message)
  }
}

export async function joinGroup(groupId: string) {
  const session = await getSession()
  if (!session.user) return

  const { error } = await supabase
    .from('group_members')
    .insert({
      group_id: groupId,
      user_id: session.user.id
    })

  if (error && !error.message.includes('duplicate')) {
    throw new Error(error.message)
  }
}

export async function leaveGroup(groupId: string) {
  const session = await getSession()
  if (!session.user) return

  const { error } = await supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', session.user.id)

  if (error) {
    throw new Error(error.message)
  }
}

// Posts
export async function getPosts(): Promise<Post[]> {
  const { data: posts } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })

  if (!posts) return []

  // Fetch reactions for each post
  const postsWithReactions = await Promise.all(
    posts.map(async (post) => {
      const { data: reactions } = await supabase
        .from('reactions')
        .select('user_id, kind')
        .eq('post_id', post.id)

      return {
        id: post.id,
        authorId: post.author_id,
        caption: post.caption || '',
        category: post.category as PostCategory,
        visibility: post.visibility as 'public' | 'group',
        groupId: post.group_id || undefined,
        media: {
          type: post.media_type as 'video' | 'audio' | 'image',
          url: post.media_url,
          mime: post.media_mime,
          name: post.media_name
        },
        reactions: reactions?.map(r => ({ userId: r.user_id, kind: r.kind as 'encourage' })) || [],
        createdAt: new Date(post.created_at).getTime()
      }
    })
  )

  return postsWithReactions
}

export async function addPost(input: {
  authorId: string
  caption: string
  category: PostCategory
  visibility: "public" | "group"
  groupId?: string
  media: Media
}) {
  // Upload media file to Supabase Storage
  let mediaUrl = input.media.url

  // If it's a blob URL, we need to upload it
  if (input.media.url.startsWith('blob:')) {
    const response = await fetch(input.media.url)
    const blob = await response.blob()
    const fileName = `${input.authorId}/${Date.now()}-${input.media.name}`

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('media')
      .upload(fileName, blob, {
        contentType: input.media.mime,
        upsert: false
      })

    if (uploadError) {
      throw new Error(uploadError.message)
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('media')
      .getPublicUrl(uploadData.path)

    mediaUrl = publicUrl
  }

  const { error } = await supabase
    .from('posts')
    .insert({
      author_id: input.authorId,
      caption: input.caption,
      category: input.category,
      visibility: input.visibility,
      group_id: input.groupId || null,
      media_type: input.media.type,
      media_url: mediaUrl,
      media_mime: input.media.mime,
      media_name: input.media.name
    })

  if (error) {
    throw new Error(error.message)
  }
}

export async function addReaction(postId: string, r: Reaction) {
  const { error } = await supabase
    .from('reactions')
    .insert({
      post_id: postId,
      user_id: r.userId,
      kind: r.kind
    })

  if (error && !error.message.includes('duplicate')) {
    throw new Error(error.message)
  }
}

export async function removeReaction(postId: string, userId: string) {
  const { error } = await supabase
    .from('reactions')
    .delete()
    .eq('post_id', postId)
    .eq('user_id', userId)

  if (error) {
    throw new Error(error.message)
  }
}

// Events
export async function getEvents(): Promise<Event[]> {
  const { data: events } = await supabase
    .from('events')
    .select('*')
    .order('event_date', { ascending: true })

  if (!events) return []

  // Fetch attendees for each event
  const eventsWithAttendees = await Promise.all(
    events.map(async (event) => {
      const { data: attendees } = await supabase
        .from('event_attendees')
        .select('user_id')
        .eq('event_id', event.id)

      return {
        id: event.id,
        title: event.title,
        description: event.description || undefined,
        date: new Date(event.event_date).getTime(),
        groupId: event.group_id || undefined,
        attendees: attendees?.map(a => a.user_id) || []
      }
    })
  )

  return eventsWithAttendees
}

export async function addEvent(input: { title: string; description?: string; date: number; groupId?: string }) {
  const { error } = await supabase
    .from('events')
    .insert({
      title: input.title,
      description: input.description || null,
      event_date: new Date(input.date).toISOString(),
      group_id: input.groupId || null
    })

  if (error) {
    throw new Error(error.message)
  }
}

export async function rsvpEvent(eventId: string, userId: string) {
  const { error } = await supabase
    .from('event_attendees')
    .insert({
      event_id: eventId,
      user_id: userId
    })

  if (error && !error.message.includes('duplicate')) {
    throw new Error(error.message)
  }
}

export async function cancelRsvpEvent(eventId: string, userId: string) {
  const { error } = await supabase
    .from('event_attendees')
    .delete()
    .eq('event_id', eventId)
    .eq('user_id', userId)

  if (error) {
    throw new Error(error.message)
  }
}

// Seed demo data if needed
export async function seedIfEmpty() {
  const { data: groups } = await supabase
    .from('groups')
    .select('id')
    .limit(1)

  // Groups are already seeded in SQL schema
  if (groups && groups.length > 0) return
}
