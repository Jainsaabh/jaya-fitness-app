// 'use client' dashboard for the MVP
"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import useSWR, { mutate } from "swr"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PostComposer } from "@/components/post-composer"
import { PostCard } from "@/components/post-card"
import { GroupList } from "@/components/group-list"
import { EventList } from "@/components/event-list"
import { getSession, getGroups, getPosts, type Group, type Post, signOut } from "@/lib/store"

export default function DashboardPage() {
  const router = useRouter()
  const { data: session } = useSWR("session", getSession)
  const { data: groups } = useSWR("groups", getGroups)
  const { data: posts } = useSWR("posts", getPosts)

  const [activeGroupId, setActiveGroupId] = useState<string>("all")

  useEffect(() => {
    if (!session?.user) {
      router.replace("/")
    }
  }, [session, router])

  const myGroups = useMemo(() => {
    if (!session?.user || !groups) return []
    return groups.filter((g) => g.members.includes(session.user.id))
  }, [groups, session])

  const visiblePosts: Post[] = useMemo(() => {
    if (!posts) return []
    const filtered =
      activeGroupId === "all"
        ? posts.filter((p) => p.visibility === "public" || p.groupId)
        : posts.filter((p) => p.groupId === activeGroupId)
    // Chronological, newest first
    return [...filtered].sort((a, b) => b.createdAt - a.createdAt)
  }, [posts, activeGroupId])

  if (!session?.user) {
    return null
  }

  return (
    <main className="min-h-dvh p-3 md:p-4">
      <div className="mx-auto max-w-4xl space-y-3">
        <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <h1 className="text-balance text-xl md:text-2xl font-semibold">Welcome back, {session.user.name} 👋</h1>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => mutate("session", signOut(), { revalidate: true })}>
              Sign out
            </Button>
          </div>
        </header>

        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-lg">Daily Check-in</CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            <PostComposer sessionUser={session.user} groups={myGroups as Group[]} />
          </CardContent>
        </Card>

        <Tabs defaultValue="feed" className="w-full">
          <TabsList>
            <TabsTrigger value="feed">Feed</TabsTrigger>
            <TabsTrigger value="groups">Groups</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
          </TabsList>

          <TabsContent value="feed" className="space-y-3">
            <Card>
              <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between py-3">
                <CardTitle className="text-base">Your Community Feed</CardTitle>
                <div className="flex gap-2">
                  <select
                    className="rounded-md border border-border bg-background px-3 py-1.5 text-sm"
                    value={activeGroupId}
                    onChange={(e) => setActiveGroupId(e.target.value)}
                    aria-label="Filter by group"
                  >
                    <option value="all">All (public + your groups)</option>
                    {myGroups?.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 p-3">
                {visiblePosts.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No posts yet. Be the first to share your check-in today.</p>
                ) : (
                  <ul className="space-y-3">
                    {visiblePosts.map((p) => (
                      <li key={p.id}>
                        <PostCard post={p} currentUserId={session.user.id} />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="groups">
            <GroupList currentUserId={session.user.id} />
          </TabsContent>

          <TabsContent value="events">
            <EventList currentUserId={session.user.id} />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
