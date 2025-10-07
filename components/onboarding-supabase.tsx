"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import useSWR, { mutate } from "swr"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { type Interest, createUser, signIn, getNearbyGroups, joinGroup, getSession } from "@/lib/supabase-store"

export function OnboardingSupabase() {
  const router = useRouter()
  const { data: session } = useSWR("session", getSession)
  
  // Sign Up fields
  const [name, setName] = useState("")
  const [location, setLocation] = useState("San Francisco, CA")
  const [interest, setInterest] = useState<Interest>("running")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  
  // Sign In fields
  const [signInEmail, setSignInEmail] = useState("")
  const [signInPassword, setSignInPassword] = useState("")
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  
  const { data: suggestions } = useSWR(["nearby-groups", location], () => getNearbyGroups(location))

  if (session?.user) return null

  const handleSignUp = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError("Please fill in all fields")
      return
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters")
      return
    }

    setLoading(true)
    setError("")

    try {
      await createUser({
        name: name.trim(),
        location,
        interest,
        email: email.trim(),
        password
      })
      
      mutate("session")
      router.push("/dashboard")
    } catch (err: any) {
      setError(err.message || "Failed to create account")
    } finally {
      setLoading(false)
    }
  }

  const handleSignIn = async () => {
    if (!signInEmail.trim() || !signInPassword.trim()) {
      setError("Please enter email and password")
      return
    }

    setLoading(true)
    setError("")

    try {
      await signIn(signInEmail.trim(), signInPassword)
      mutate("session")
      router.push("/dashboard")
    } catch (err: any) {
      setError(err.message || "Failed to sign in")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Get Started</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="signup" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
            <TabsTrigger value="signin">Sign In</TabsTrigger>
          </TabsList>

          <TabsContent value="signup" className="space-y-4 mt-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  placeholder="City, State"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  disabled={loading}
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
                disabled={loading}
              >
                <option value="running">Running</option>
                <option value="gym">Gym / Strength</option>
                <option value="cycling">Cycling</option>
                <option value="yoga">Yoga</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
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
                    disabled={loading}
                  >
                    + {g.name}
                  </button>
                )) || <span className="text-muted-foreground text-sm">No suggestions</span>}
              </div>
            </div>

            {error && (
              <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="flex justify-end">
              <Button onClick={handleSignUp} disabled={loading}>
                {loading ? "Creating account..." : "Create Account"}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="signin" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="signin-email">Email</Label>
              <Input
                id="signin-email"
                type="email"
                placeholder="your@email.com"
                value={signInEmail}
                onChange={(e) => setSignInEmail(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="signin-password">Password</Label>
              <Input
                id="signin-password"
                type="password"
                placeholder="Your password"
                value={signInPassword}
                onChange={(e) => setSignInPassword(e.target.value)}
                disabled={loading}
              />
            </div>

            {error && (
              <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="flex justify-end">
              <Button onClick={handleSignIn} disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
