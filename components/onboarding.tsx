"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import useSWR, { mutate } from "swr"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { type Interest, createUser, getNearbyGroups, joinGroup, getSession } from "@/lib/store"

export function Onboarding() {
  const router = useRouter()
  const { data: session } = useSWR("session", getSession)
  const [name, setName] = useState("")
  const [location, setLocation] = useState("San Francisco, CA")
  const [interest, setInterest] = useState<Interest>("running")
  const { data: suggestions } = useSWR(["nearby-groups", location], () => getNearbyGroups(location))

  if (session?.user) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Create your account</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              placeholder="City, State"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="interest">Primary interest</Label>
          <select
            id="interest"
            className="w-full rounded-md border border-border bg-background px-3 py-2"
            value={interest}
            onChange={(e) => setInterest(e.target.value as Interest)}
          >
            <option value="running">Running</option>
            <option value="gym">Gym / Strength</option>
            <option value="cycling">Cycling</option>
            <option value="yoga">Yoga</option>
          </select>
        </div>

        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Suggested nearby groups</p>
          <div className="flex flex-wrap gap-2">
            {suggestions?.map((g) => (
              <button
                key={g.id}
                onClick={() => joinGroup(g.id)}
                className="rounded-md border border-border px-3 py-1 text-sm hover:bg-accent"
                aria-label={`Join ${g.name}`}
              >
                + {g.name}
              </button>
            )) || <span className="text-muted-foreground text-sm">No suggestions</span>}
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            disabled={!name.trim()}
            onClick={() => {
              createUser({ name: name.trim(), location, interest })
              mutate("session")
              router.push("/dashboard")
            }}
          >
            Continue
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
