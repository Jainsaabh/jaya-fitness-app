// 'use client' because we check client session and navigate
"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Onboarding } from "@/components/onboarding"
import useSWR from "swr"
import { getSession, seedIfEmpty } from "@/lib/store"

export default function HomePage() {
  const router = useRouter()
  const { data: session } = useSWR("session", getSession)

  useEffect(() => {
    // Seed demo data once on first load
    seedIfEmpty()
  }, [])

  useEffect(() => {
    if (session?.user) {
      router.replace("/dashboard")
    }
  }, [session, router])

  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <div className="w-full max-w-2xl space-y-6">
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-balance text-2xl">Jaya — Fitness Video Diary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              A supportive place for run clubs and gym communities to share daily video check-ins. No algorithms. No
              public metrics. Just encouragement.
            </p>
            <div className="flex items-center gap-3">
              <Button onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" })}>
                Get Started
              </Button>
              <Button
                variant="secondary"
                onClick={() => alert("This is a demo MVP. Create an account below to continue.")}
              >
                Learn More
              </Button>
            </div>
          </CardContent>
        </Card>

        <Onboarding />
      </div>
    </main>
  )
}
