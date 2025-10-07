"use client"

import { useState } from "react"
import useSWR, { mutate } from "swr"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { getEvents, getGroups, addEvent, rsvpEvent, cancelRsvpEvent } from "@/lib/store"

export function EventList({ currentUserId }: { currentUserId: string }) {
  const { data: groups } = useSWR("groups", getGroups)
  const { data: events } = useSWR("events", getEvents)
  const [title, setTitle] = useState("Saturday Long Run")
  const [desc, setDesc] = useState("Meet at the park loop entrance.")
  const [date, setDate] = useState<string>(new Date(Date.now() + 3 * 24 * 3600_000).toISOString().slice(0, 16))
  const [groupId, setGroupId] = useState<string>("")

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Create Event</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" />
          <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Details" />
          <div className="grid gap-2 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm">Date & Time</label>
              <Input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <label className="text-sm">Group</label>
              <select
                className="w-full rounded-md border border-border bg-background px-3 py-2"
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
              >
                <option value="">Public</option>
                {(groups || []).map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Button
            onClick={() => {
              addEvent({
                title: title.trim(),
                description: desc.trim(),
                date: new Date(date).getTime(),
                groupId: groupId || undefined,
              })
              mutate("events")
            }}
          >
            Schedule
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Upcoming</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {!events || events.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming events.</p>
          ) : (
            <ul className="space-y-3">
              {events
                .slice()
                .sort((a, b) => a.date - b.date)
                .map((ev) => {
                  const isGoing = ev.attendees.includes(currentUserId)
                  return (
                    <li key={ev.id} className="rounded-md border border-border p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{ev.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(ev.date).toLocaleString()} {ev.groupId ? "• Group event" : "• Public"}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant={isGoing ? "default" : "secondary"}
                          onClick={() => {
                            if (isGoing) {
                              cancelRsvpEvent(ev.id, currentUserId)
                            } else {
                              rsvpEvent(ev.id, currentUserId)
                            }
                            mutate("events")
                          }}
                        >
                          {isGoing ? "Going" : "RSVP"}
                        </Button>
                      </div>
                      {ev.description && <p className="mt-2 text-sm">{ev.description}</p>}
                    </li>
                  )
                })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
