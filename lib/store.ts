import { nanoid } from "nanoid"

// Types
export type Interest = "running" | "gym" | "cycling" | "yoga"

export type User = {
  id: string
  name: string
  location: string
  interest: Interest
  groups: string[] // group IDs
}

export type Group = {
  id: string
  name: string
  location: string
  members: string[] // user IDs
  privacy: "open" | "closed" | "invite"
}

export type PostCategory = "pre-workout" | "post-workout" | "rest-day"

export type Reaction = {
  userId: string
  kind: "encourage" // single supportive kind in MVP
}

export type Media = {
  type: "video" | "audio" | "image"
  url: string // local object URL for MVP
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
  attendees: string[] // user IDs
}

type Session = {
  user: User | null
}

type State = {
  users: User[]
  groups: Group[]
  posts: Post[]
  events: Event[]
  session: Session
}

const LS_KEY = "jaya_mvp_state_v1"

// Utilities
function read(): State {
  if (typeof window === "undefined") {
    // Server-safe default
    return { users: [], groups: [], posts: [], events: [], session: { user: null } }
  }
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) throw new Error("missing")
    return JSON.parse(raw) as State
  } catch {
    const state: State = { users: [], groups: [], posts: [], events: [], session: { user: null } }
    localStorage.setItem(LS_KEY, JSON.stringify(state))
    return state
  }
}

function write(next: State) {
  localStorage.setItem(LS_KEY, JSON.stringify(next))
  window.dispatchEvent(new StorageEvent("storage", { key: LS_KEY, newValue: JSON.stringify(next) }))
}

// Seeding
export function seedIfEmpty() {
  const s = read()
  if (s.groups.length > 0) return
  const g1: Group = {
    id: nanoid(),
    name: "Golden Gate Run Club",
    location: "San Francisco, CA",
    members: [],
    privacy: "open",
  }
  const g2: Group = {
    id: nanoid(),
    name: "Mission Strength Gym",
    location: "San Francisco, CA",
    members: [],
    privacy: "open",
  }
  const g3: Group = {
    id: nanoid(),
    name: "Downtown Cyclists",
    location: "San Francisco, CA",
    members: [],
    privacy: "open",
  }
  const next: State = { ...s, groups: [g1, g2, g3] }
  write(next)
}

// Session
export function getSession(): Session {
  return read().session
}

export function signOut(): Session {
  const s = read()
  const next = { ...s, session: { user: null } }
  write(next)
  return next.session
}

export function createUser(input: { name: string; location: string; interest: Interest }) {
  const s = read()
  const user: User = { id: nanoid(), name: input.name, location: input.location, interest: input.interest, groups: [] }
  const next = { ...s, users: [...s.users, user], session: { user } }
  write(next)
}

export function getUserById(id: string): User | undefined {
  return read().users.find((u) => u.id === id)
}

// Groups
export function getGroups(): Group[] {
  return read().groups
}

export function getNearbyGroups(locationQuery: string): Group[] {
  const groups = read().groups
  // MVP filter by substring match on location, else return first few
  const filtered = groups.filter((g) => g.location.toLowerCase().includes(locationQuery.toLowerCase()))
  return filtered.length ? filtered : groups.slice(0, 3)
}

export function createGroup(input: { name: string; location?: string }) {
  const s = read()
  const group: Group = {
    id: nanoid(),
    name: input.name,
    location: input.location || "San Francisco, CA",
    members: [],
    privacy: "open",
  }
  write({ ...s, groups: [group, ...s.groups] })
}

export function joinGroup(groupId: string) {
  const s = read()
  const user = s.session.user
  if (!user) return
  if (!user.groups.includes(groupId)) user.groups.push(groupId)
  const groups = s.groups.map((g) =>
    g.id === groupId && !g.members.includes(user.id) ? { ...g, members: [...g.members, user.id] } : g,
  )
  const users = s.users.map((u) => (u.id === user.id ? user : u))
  write({ ...s, groups, users, session: { user } })
}

export function leaveGroup(groupId: string) {
  const s = read()
  const user = s.session.user
  if (!user) return
  user.groups = user.groups.filter((id) => id !== groupId)
  const groups = s.groups.map((g) =>
    g.id === groupId ? { ...g, members: g.members.filter((id) => id !== user.id) } : g,
  )
  const users = s.users.map((u) => (u.id === user.id ? user : u))
  write({ ...s, groups, users, session: { user } })
}

// Posts
export function getPosts(): Post[] {
  return read().posts
}

export function addPost(input: {
  authorId: string
  caption: string
  category: PostCategory
  visibility: "public" | "group"
  groupId?: string
  media: Media
}) {
  const s = read()
  const post: Post = {
    id: nanoid(),
    authorId: input.authorId,
    caption: input.caption,
    category: input.category,
    visibility: input.visibility,
    groupId: input.groupId,
    media: input.media,
    reactions: [],
    createdAt: Date.now(),
  }
  write({ ...s, posts: [post, ...s.posts] })
}

export function addReaction(postId: string, r: Reaction) {
  const s = read()
  const posts = s.posts.map((p) => (p.id === postId ? { ...p, reactions: [...p.reactions, r] } : p))
  write({ ...s, posts })
}

export function removeReaction(postId: string, userId: string) {
  const s = read()
  const posts = s.posts.map((p) =>
    p.id === postId ? { ...p, reactions: p.reactions.filter((x) => x.userId !== userId) } : p,
  )
  write({ ...s, posts })
}

// Events
export function getEvents(): Event[] {
  return read().events
}

export function addEvent(input: { title: string; description?: string; date: number; groupId?: string }) {
  const s = read()
  const ev: Event = {
    id: nanoid(),
    title: input.title,
    description: input.description,
    date: input.date,
    groupId: input.groupId,
    attendees: [],
  }
  write({ ...s, events: [ev, ...s.events] })
}

export function rsvpEvent(eventId: string, userId: string) {
  const s = read()
  const events = s.events.map((ev) =>
    ev.id === eventId && !ev.attendees.includes(userId) ? { ...ev, attendees: [...ev.attendees, userId] } : ev,
  )
  write({ ...s, events })
}

export function cancelRsvpEvent(eventId: string, userId: string) {
  const s = read()
  const events = s.events.map((ev) =>
    ev.id === eventId ? { ...ev, attendees: ev.attendees.filter((x) => x !== userId) } : ev,
  )
  write({ ...s, events })
}
