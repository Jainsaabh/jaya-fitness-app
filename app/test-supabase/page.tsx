"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function TestSupabasePage() {
  const [status, setStatus] = useState<{
    envVars: boolean
    connection: boolean
    groups: number
    tables: string[]
    storage: boolean
    errors: string[]
  }>({
    envVars: false,
    connection: false,
    groups: 0,
    tables: [],
    storage: false,
    errors: []
  })
  const [testing, setTesting] = useState(false)

  const runTests = async () => {
    setTesting(true)
    const errors: string[] = []
    const tables: string[] = []
    let groupCount = 0
    let storageOk = false

    // Test 1: Environment variables
    const hasEnvVars = !!(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )

    if (!hasEnvVars) {
      errors.push("Environment variables not found in .env.local")
      setStatus({ envVars: false, connection: false, groups: 0, tables: [], storage: false, errors })
      setTesting(false)
      return
    }

    // Test 2: Create client
    let supabase
    try {
      supabase = createClient()
    } catch (err: any) {
      errors.push(`Failed to create Supabase client: ${err.message}`)
      setStatus({ envVars: true, connection: false, groups: 0, tables: [], storage: false, errors })
      setTesting(false)
      return
    }

    // Test 3: Query groups table
    try {
      const { data: groups, error } = await supabase
        .from('groups')
        .select('*')
        .limit(5)

      if (error) {
        errors.push(`Groups table error: ${error.message}`)
      } else {
        groupCount = groups?.length || 0
        tables.push('groups')
      }
    } catch (err: any) {
      errors.push(`Groups query failed: ${err.message}`)
    }

    // Test 4: Check other tables
    const tablesToCheck = ['users', 'posts', 'events', 'reactions', 'group_members', 'event_attendees']
    
    for (const table of tablesToCheck) {
      try {
        const { error } = await supabase
          .from(table)
          .select('id')
          .limit(1)
        
        if (!error) {
          tables.push(table)
        } else {
          errors.push(`Table "${table}": ${error.message}`)
        }
      } catch (err: any) {
        errors.push(`Table "${table}" check failed: ${err.message}`)
      }
    }

    // Test 5: Check storage
    try {
      const { data: buckets, error } = await supabase.storage.listBuckets()
      
      if (error) {
        errors.push(`Storage error: ${error.message}`)
      } else {
        const mediaBucket = buckets?.find(b => b.name === 'media')
        if (mediaBucket) {
          storageOk = true
        } else {
          errors.push('Storage bucket "media" not found')
        }
      }
    } catch (err: any) {
      errors.push(`Storage check failed: ${err.message}`)
    }

    setStatus({
      envVars: hasEnvVars,
      connection: tables.length > 0,
      groups: groupCount,
      tables,
      storage: storageOk,
      errors
    })
    setTesting(false)
  }

  useEffect(() => {
    runTests()
  }, [])

  const allPassed = status.envVars && status.connection && status.tables.length === 7 && status.storage && status.errors.length === 0

  return (
    <main className="min-h-dvh p-6 bg-muted/30">
      <div className="mx-auto max-w-3xl space-y-4">
        <div>
          <h1 className="text-3xl font-bold">Supabase Connection Test</h1>
          <p className="text-muted-foreground mt-2">
            Testing your Supabase configuration and database setup
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {allPassed ? "✅" : testing ? "⏳" : "⚠️"} Test Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Environment Variables */}
            <div className="flex items-center gap-3">
              <span className="text-2xl">{status.envVars ? "✅" : "❌"}</span>
              <div>
                <div className="font-medium">Environment Variables</div>
                <div className="text-sm text-muted-foreground">
                  {status.envVars ? "Found in .env.local" : "Not found - check .env.local file"}
                </div>
              </div>
            </div>

            {/* Connection */}
            <div className="flex items-center gap-3">
              <span className="text-2xl">{status.connection ? "✅" : "❌"}</span>
              <div>
                <div className="font-medium">Database Connection</div>
                <div className="text-sm text-muted-foreground">
                  {status.connection ? "Successfully connected to Supabase" : "Failed to connect"}
                </div>
              </div>
            </div>

            {/* Groups */}
            <div className="flex items-center gap-3">
              <span className="text-2xl">{status.groups > 0 ? "✅" : "❌"}</span>
              <div>
                <div className="font-medium">Groups Table</div>
                <div className="text-sm text-muted-foreground">
                  {status.groups > 0 ? `${status.groups} groups found (seed data loaded)` : "No groups found - run SQL schema"}
                </div>
              </div>
            </div>

            {/* Tables */}
            <div className="flex items-center gap-3">
              <span className="text-2xl">{status.tables.length === 7 ? "✅" : "⚠️"}</span>
              <div>
                <div className="font-medium">Database Tables</div>
                <div className="text-sm text-muted-foreground">
                  {status.tables.length}/7 tables accessible
                  {status.tables.length > 0 && (
                    <div className="mt-1 text-xs">
                      {status.tables.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Storage */}
            <div className="flex items-center gap-3">
              <span className="text-2xl">{status.storage ? "✅" : "❌"}</span>
              <div>
                <div className="font-medium">Storage Bucket</div>
                <div className="text-sm text-muted-foreground">
                  {status.storage ? 'Bucket "media" exists' : 'Bucket "media" not found - create it in Supabase'}
                </div>
              </div>
            </div>

            {/* Errors */}
            {status.errors.length > 0 && (
              <div className="rounded-md bg-destructive/10 border border-destructive/20 p-4 mt-4">
                <div className="font-medium text-destructive mb-2">Errors Found:</div>
                <ul className="text-sm space-y-1 text-destructive/90">
                  {status.errors.map((error, i) => (
                    <li key={i}>• {error}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Success Message */}
            {allPassed && (
              <div className="rounded-md bg-green-500/10 border border-green-500/20 p-4 mt-4">
                <div className="font-medium text-green-700 dark:text-green-400 mb-2">
                  🎉 All tests passed!
                </div>
                <div className="text-sm text-green-600 dark:text-green-300">
                  Your Supabase is properly configured. You can now migrate your app to use Supabase.
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-4">
              <Button onClick={runTests} disabled={testing}>
                {testing ? "Testing..." : "Run Tests Again"}
              </Button>
              <Button variant="secondary" onClick={() => window.location.href = "/"}>
                Back to App
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Next Steps */}
        <Card>
          <CardHeader>
            <CardTitle>Next Steps</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {!status.envVars && (
              <div>
                <strong>1. Create .env.local file</strong>
                <p className="text-muted-foreground ml-4">Add your Supabase URL and anon key</p>
              </div>
            )}
            {status.envVars && status.tables.length < 7 && (
              <div>
                <strong>2. Run SQL Schema</strong>
                <p className="text-muted-foreground ml-4">Copy SUPABASE_SCHEMA.sql into Supabase SQL Editor</p>
              </div>
            )}
            {status.envVars && !status.storage && (
              <div>
                <strong>3. Create Storage Bucket</strong>
                <p className="text-muted-foreground ml-4">Create a public bucket named "media" in Supabase Storage</p>
              </div>
            )}
            {allPassed && (
              <div>
                <strong>4. Migrate Your App</strong>
                <p className="text-muted-foreground ml-4">Follow SUPABASE_MIGRATION.md to switch from localStorage to Supabase</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
