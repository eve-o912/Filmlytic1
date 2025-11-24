 "use client"

import { useState, useEffect, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import VoterQRScanner from "@/components/voter/qr-scanner"
import VoterFilmSelection from "@/components/voter/film-selection"
import TokenEntry from "@/components/voter/token-entry"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface SessionInfo {
  id: string
  name: string
  category?: string | null
  voteMode?: string | null
  numberOfChoices: number
  numberOfWinners: number
  eventStart?: string | null
  eventEnd?: string | null
}

export default function VotePage() {
  const [session, setSession] = useState<SessionInfo | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [validatedToken, setValidatedToken] = useState<string | null>(null)
  const [sessionConfig, setSessionConfig] = useState<SessionInfo | null>(null)
  const [validating, setValidating] = useState(false)

  useEffect(() => {
    const fetchSession = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from("voting_sessions")
        .select("id, name, category, vote_mode, number_of_choices, number_of_winners, event_start, event_end, status")
        .eq("status", "active")
        .limit(1)
        .single()

      if (data) {
        setSession({
          id: data.id,
          name: data.name,
          category: data.category,
          voteMode: data.vote_mode,
          numberOfChoices: data.number_of_choices || 3,
          numberOfWinners: data.number_of_winners || 3,
          eventStart: data.event_start,
          eventEnd: data.event_end,
        })
      }
      setSessionLoading(false)
    }

    fetchSession()
  }, [])

  const validateToken = useCallback(
    async (token: string) => {
      if (!session) {
        throw new Error("No active event found. Please try again later.")
      }
      setValidating(true)
      try {
        const response = await fetch("/api/vote/validate-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tokenId: token.trim().toUpperCase(), eventId: session.id }),
        })

        if (!response.ok) {
          const body = await response.json()
          throw new Error(body.error || "Failed to validate token")
        }

        const body = await response.json()
        setValidatedToken(token.trim().toUpperCase())
        setSessionConfig({
          id: session.id,
          name: session.name,
          category: session.category,
          voteMode: body.session?.voteMode || session.voteMode,
          numberOfChoices: body.session?.numberOfChoices || session.numberOfChoices,
          numberOfWinners: body.session?.numberOfWinners || session.numberOfWinners,
          eventStart: body.session?.eventStart || session.eventStart,
          eventEnd: body.session?.eventEnd || session.eventEnd,
        })
      } finally {
        setValidating(false)
      }
    },
    [session],
  )

  const handleQRScanned = async (token: string) => {
    try {
      await validateToken(token)
    } catch (error: any) {
      alert(error.message || "Unable to validate token. Please try manual entry.")
    }
  }

  if (sessionLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading event...</p>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 text-center">
        <div>
          <p className="text-2xl font-semibold text-foreground">No live event right now</p>
          <p className="text-muted-foreground mt-2">Please check back when voting opens.</p>
        </div>
      </div>
    )
  }

  if (validatedToken && sessionConfig) {
    return (
      <VoterFilmSelection
        tokenId={validatedToken}
        sessionId={session.id}
        sessionConfig={sessionConfig}
      />
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary/10">
      <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        <div className="text-center space-y-2">
          <p className="text-sm uppercase tracking-[0.4em] text-muted-foreground">Welcome to {session.name}</p>
          <h1 className="text-4xl font-black">Enter Your Voting Token</h1>
          <p className="text-muted-foreground">Need help? Ask an usher for assistance.</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <TokenEntry
            sessionName={session.name}
            sessionCategory={session.category ?? undefined}
            formatHint={`${(session.category || "EVT").slice(0, 4).toUpperCase()}-XXXXXX`}
            onValidateToken={validateToken}
            isSubmitting={validating}
          />
          <div className="space-y-4">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Scan QR Instead</CardTitle>
                <CardDescription>Scan the shared QR code and we’ll capture your token automatically</CardDescription>
              </CardHeader>
              <CardContent>
                <VoterQRScanner onScanned={handleQRScanned} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
