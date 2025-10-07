"use client"

import { useMemo } from "react"
import useSWR, { mutate } from "swr"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { getUserById, addReaction, removeReaction, type Post } from "@/lib/store"

export function PostCard({ post, currentUserId }: { post: Post; currentUserId: string }) {
  const { data: author } = useSWR(["user", post.authorId], () => getUserById(post.authorId))
  const reacted = useMemo(() => post.reactions.some((r) => r.userId === currentUserId), [post.reactions, currentUserId])

  const toggleReaction = () => {
    if (reacted) {
      removeReaction(post.id, currentUserId)
    } else {
      // Encouragement-only: a single generic "Good job" reaction, hidden counts
      addReaction(post.id, { userId: currentUserId, kind: "encourage" })
    }
    mutate("posts")
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center gap-2 py-3 px-4">
        <Avatar className="size-8">
          <AvatarFallback className="text-xs">{author?.name?.[0]?.toUpperCase() || "J"}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col min-w-0 flex-1">
          <span className="font-medium text-sm truncate">{author?.name || "Member"}</span>
          <span className="text-xs text-muted-foreground truncate">
            {new Date(post.createdAt).toLocaleDateString()} • {post.category.replace("-", " ")}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 p-0">
        <div className="px-4">
          {post.caption && <p className="text-sm text-pretty line-clamp-3">{post.caption}</p>}
        </div>
        {post.media.type === "video" ? (
          <video src={post.media.url} controls className="w-full max-h-96 bg-black object-contain" aria-label="Check-in video" />
        ) : post.media.type === "audio" ? (
          <div className="px-4 pb-2">
            <audio src={post.media.url} controls className="w-full h-10" aria-label="Voice note" />
          </div>
        ) : (
          <img src={post.media.url} alt="Check-in image" className="w-full max-h-96 bg-muted object-contain" />
        )}
        <div className="flex items-center gap-2 px-4 pb-3">
          <Button variant={reacted ? "default" : "secondary"} size="sm" onClick={toggleReaction}>
            {reacted ? "Encouraged" : "Encourage"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
