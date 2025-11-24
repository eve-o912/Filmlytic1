"use client"

import { useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { generateQRToken, generateVoterSerialNumber } from "@/lib/utils/voting"
import FilmManagement from "@/components/admin/film-management"

type VoteMode = "single" | "multi" | "ranked"

interface EventFormState {
  eventName: string
  category: string
  numberOfItems: string
  voteMode: VoteMode
  numberOfChoices: string
  numberOfWinners: string
  startTime: string
  endTime: string
  numberOfVoters: string
}

const defaultFormState = (): EventFormState => {
  const now = new Date()
  const starts = new Date(now.getTime() + 5 * 60 * 1000)
  const ends = new Date(now.getTime() + 35 * 60 * 1000)
  const toInputValue = (date: Date) => date.toISOString().slice(0, 16)
  return {
    eventName: "TUFA Awards",
    category: "Short Film",
    numberOfItems: "10",
    voteMode: "multi",
    numberOfChoices: "3",
    numberOfWinners: "3",
    startTime: toInputValue(starts),
    endTime: toInputValue(ends),
    numberOfVoters: "50",
  }
}

export default function AdminSessionControl({ currentSession, onSessionChange }: any) {
  const [form, setForm] = useState<EventFormState>(() => defaultFormState())
  const [loading, setLoading] = useState(false)
  const [controlLoading, setControlLoading] = useState<string | null>(null)

  const voteModeLabel: Record<VoteMode, string> = useMemo(
    () => ({
      single: "Single choice",
      multi: "Multi-select",
      ranked: "Ranked (priority order)",
    }),
    [],
  )

  const updateForm = (field: keyof EventFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleCreateSession = async () => {
    setLoading(true)
    const supabase = createClient()

    try {
      // Create session
      const numberOfItems = Number.parseInt(form.numberOfItems)
      const numberOfChoices = Number.parseInt(form.numberOfChoices)
      const numberOfWinners = Number.parseInt(form.numberOfWinners)
      const numberOfVoters = Number.parseInt(form.numberOfVoters)
      const { data: session, error } = await supabase
        .from("voting_sessions")
        .insert({
          name: form.eventName,
          status: "pending",
          total_films: numberOfItems,
          category: form.category,
          vote_mode: form.voteMode,
          number_of_items: numberOfItems,
          number_of_choices: numberOfChoices,
          number_of_winners: numberOfWinners,
          event_start: form.startTime ? new Date(form.startTime).toISOString() : null,
          event_end: form.endTime ? new Date(form.endTime).toISOString() : null,
          settings: {
            voteModeLabel: voteModeLabel[form.voteMode],
          },
        })
        .select("*")
        .single()

      if (error) throw error

      if (session) {
        // Generate voters
        const votersData = Array.from({ length: numberOfVoters }, (_, i) => ({
          session_id: session.id,
          voter_serial_number: generateVoterSerialNumber(i),
          qr_code_token: generateQRToken(),
          has_voted: false,
        }))

        await supabase.from("voters").insert(votersData)

        onSessionChange(session)
        alert(`Session "${session.name}" is ready with ${numberOfVoters} voters.`)
      }
    } catch (error) {
      console.error("Error creating session:", error)
      alert("Error creating session")
    } finally {
      setLoading(false)
    }
  }

  const handleControlAction = async (action: "start" | "close" | "reopen" | "reset") => {
    if (!currentSession) return
    setControlLoading(action)
    const supabase = createClient()

    try {
      if (action === "start") {
        const start = currentSession.event_start ? new Date(currentSession.event_start) : new Date()
        const end = currentSession.event_end
          ? new Date(currentSession.event_end)
          : new Date(start.getTime() + 30 * 60 * 1000)
        const { data, error } = await supabase
          .from("voting_sessions")
          .update({
            status: "active",
            voting_started_at: start.toISOString(),
            voting_ends_at: end.toISOString(),
          })
          .eq("id", currentSession.id)
          .select("*")
          .single()
        if (error) throw error
        onSessionChange(data)
      }

      if (action === "close") {
        const { data, error } = await supabase
          .from("voting_sessions")
          .update({ status: "closed", voting_ends_at: new Date().toISOString() })
          .eq("id", currentSession.id)
          .select("*")
          .single()
        if (error) throw error
        onSessionChange(data)
      }

      if (action === "reopen") {
        const { data, error } = await supabase
          .from("voting_sessions")
          .update({ status: "active", voting_ends_at: new Date(Date.now() + 30 * 60 * 1000).toISOString() })
          .eq("id", currentSession.id)
          .select("*")
          .single()
        if (error) throw error
        onSessionChange(data)
      }

      if (action === "reset") {
        await supabase.from("votes").delete().eq("session_id", currentSession.id)
        await supabase.from("voters").update({ has_voted: false, code_redeemed_at: null }).eq("session_id", currentSession.id)
        const { data, error } = await supabase
          .from("voting_sessions")
          .update({ status: "pending", voting_started_at: null, voting_ends_at: null })
          .eq("id", currentSession.id)
          .select("*")
          .single()
        if (error) throw error
        onSessionChange(data)
        alert("Session reset. All votes cleared and voters unlocked.")
      }
    } catch (error) {
      console.error("Session control error:", error)
      alert("Failed to update session. Please try again.")
    } finally {
      setControlLoading(null)
    }
  }

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      active: "text-green-600 bg-green-100 dark:text-green-300 dark:bg-green-500/10",
      pending: "text-yellow-600 bg-yellow-100 dark:text-yellow-300 dark:bg-yellow-500/10",
      closed: "text-red-600 bg-red-100 dark:text-red-300 dark:bg-red-500/10",
    }
    return map[status] || "text-slate-600 bg-slate-100 dark:text-slate-300 dark:bg-slate-800"
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Session Control</CardTitle>
          <CardDescription>Manage voting sessions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!currentSession ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="event-name">Event Name</Label>
                <Input
                  id="event-name"
                  value={form.eventName}
                  onChange={(e) => updateForm("eventName", e.target.value)}
                  placeholder="e.g., TUFA Awards 2024"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Input id="category" value={form.category} onChange={(e) => updateForm("category", e.target.value)} placeholder="Short Film" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Vote Mode</Label>
                  <select
                    value={form.voteMode}
                    onChange={(e) => updateForm("voteMode", e.target.value)}
                    className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
                  >
                    <option value="single">Single choice</option>
                    <option value="multi">Multi-select</option>
                    <option value="ranked">Ranked choice</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="num-items">Number of items</Label>
                  <Input id="num-items" type="number" min={1} value={form.numberOfItems} onChange={(e) => updateForm("numberOfItems", e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="num-choices">Choices per voter</Label>
                  <Input id="num-choices" type="number" min={1} value={form.numberOfChoices} onChange={(e) => updateForm("numberOfChoices", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="num-winners">Number of winners</Label>
                  <Input id="num-winners" type="number" min={1} value={form.numberOfWinners} onChange={(e) => updateForm("numberOfWinners", e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="start-time">Start time</Label>
                  <Input id="start-time" type="datetime-local" value={form.startTime} onChange={(e) => updateForm("startTime", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end-time">End time</Label>
                  <Input id="end-time" type="datetime-local" value={form.endTime} onChange={(e) => updateForm("endTime", e.target.value)} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="num-voters">Number of voters to generate</Label>
                <Input
                  id="num-voters"
                  type="number"
                  min={1}
                  value={form.numberOfVoters}
                  onChange={(e) => updateForm("numberOfVoters", e.target.value)}
                />
              </div>

              <Button onClick={handleCreateSession} disabled={loading} className="w-full">
                {loading ? "Creating event..." : "Create Event & Generate Codes"}
              </Button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="p-4 rounded-xl border border-border/60 bg-muted/30 space-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-foreground">{currentSession.name}</p>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBadge(currentSession.status)}`}>
                    {currentSession.status.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {currentSession.category} • {voteModeLabel[currentSession.vote_mode as VoteMode] || "Voting"}
                </p>
                {currentSession.event_start && currentSession.event_end && (
                  <p className="text-xs text-muted-foreground">
                    {new Date(currentSession.event_start).toLocaleTimeString()} - {new Date(currentSession.event_end).toLocaleTimeString()}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {currentSession.number_of_choices || 3} choices • {currentSession.number_of_winners || 3} winners
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={() => handleControlAction("start")}
                  disabled={currentSession.status === "active" || !!controlLoading}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {controlLoading === "start" ? "Starting..." : "Enable Voting"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleControlAction("close")}
                  disabled={currentSession.status !== "active" || !!controlLoading}
                  className="border-red-500 text-red-600 hover:bg-red-500/10"
                >
                  {controlLoading === "close" ? "Closing..." : "Close Voting"}
                </Button>
                <Button onClick={() => handleControlAction("reopen")} disabled={currentSession.status !== "closed" || !!controlLoading}>
                  {controlLoading === "reopen" ? "Re-opening..." : "Re-open"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (confirm("Reset session? This clears all votes and unlocks every voter.")) {
                      handleControlAction("reset")
                    }
                  }}
                  disabled={!!controlLoading}
                >
                  {controlLoading === "reset" ? "Resetting..." : "Reset Session"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {currentSession && currentSession.status === "pending" && <FilmManagement sessionId={currentSession.id} />}
    </>
  )
}
