"use client"

import useSWR, { mutate } from "swr"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getGroups, getNearbyGroups, createGroup, joinGroup, leaveGroup } from "@/lib/store"
import { useState } from "react"

export function GroupList({ currentUserId }: { currentUserId: string }) {
  const { data: groups } = useSWR("groups", getGroups)
  const [query, setQuery] = useState("San Francisco, CA")
  const { data: suggestions } = useSWR(["nearby-groups", query], () => getNearbyGroups(query))
  const [newName, setNewName] = useState("New Run Club")

  const myGroups = (groups || []).filter((g) => g.members.includes(currentUserId))

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Your Groups</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {myGroups.length === 0 ? (
            <p className="text-muted-foreground text-sm">You haven’t joined any groups yet.</p>
          ) : (
            <ul className="space-y-2">
              {myGroups.map((g) => (
                <li key={g.id} className="flex items-center justify-between">
                  <span>{g.name}</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      leaveGroup(g.id)
                      mutate("groups")
                    }}
                  >
                    Leave
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Discover Nearby</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input placeholder="City, State" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <ul className="space-y-2">
            {(suggestions || []).map((g) => (
              <li key={g.id} className="flex items-center justify-between">
                <span>{g.name}</span>
                <Button
                  size="sm"
                  onClick={() => {
                    joinGroup(g.id)
                    mutate("groups")
                  }}
                >
                  Join
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="text-lg">Create a Group</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 md:flex-row">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} />
          <Button
            onClick={() => {
              if (!newName.trim()) return
              createGroup({ name: newName.trim() })
              setNewName("New Run Club")
              mutate("groups")
            }}
          >
            Create
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
