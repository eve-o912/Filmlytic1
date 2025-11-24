"use client"

import { useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"

interface VoterRecord {
  token_id: string
  has_voted: boolean
  used_at?: string | null
  created_at: string
  prefix?: string | null
}

export default function AdminVoterManagement({ sessionId }: { sessionId: string }) {
  const [voters, setVoters] = useState<VoterRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    const fetchVoters = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from("tokens")
        .select("*")
        .eq("event_id", sessionId)
        .order("token_id")

      setVoters(data || [])
      setLoading(false)
    }

    fetchVoters()

    // Subscribe to changes
    const supabase = createClient()
    const channel = supabase
      .channel(`voters-${sessionId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "tokens" }, (payload) => {
        setVoters((prev) => prev.map((v) => (v.token_id === payload.new.token_id ? (payload.new as VoterRecord) : v)))
      })
      .subscribe()

    return () => {
      channel.unsubscribe()
    }
  }, [sessionId])

  const handleDownloadTokens = () => {
    const header = "Token,Status,Used At\n"
    const csv = voters.map((v) => `${v.token_id},${v.has_voted ? "USED" : "OPEN"},${v.used_at ?? ""}`).join("\n")
    const element = document.createElement("a")
    element.setAttribute("href", `data:text/csv;charset=utf-8,${encodeURIComponent(header + csv)}`)
    element.setAttribute("download", "tokens.csv")
    element.style.display = "none"
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  const filteredVoters = useMemo(() => {
    if (!searchTerm) return voters
    return voters.filter((v) => v.token_id.toLowerCase().includes(searchTerm.toLowerCase()))
  }, [voters, searchTerm])

  const handleResetTokens = async () => {
    if (!confirm("Reset all tokens for this event?")) return
    setActionLoading(true)
    const supabase = createClient()
    try {
      await supabase.from("tokens").update({ has_voted: false, used_at: null }).eq("event_id", sessionId)
    } catch (error) {
      console.error("Failed to reset tokens", error)
      alert("Could not reset tokens.")
    } finally {
      setActionLoading(false)
    }
  }

  const handleDeleteTokens = async () => {
    if (!confirm("Delete all generated tokens for this session?")) return
    setActionLoading(true)
    const supabase = createClient()
    try {
      await supabase.from("tokens").delete().eq("event_id", sessionId)
      setVoters([])
    } catch (error) {
      console.error("Failed to delete tokens", error)
      alert("Could not delete tokens.")
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) return <p>Loading tokens...</p>

  const votedCount = voters.filter((v) => v.has_voted).length

  return (
    <Card>
      <CardHeader>
        <CardTitle>Voter Management</CardTitle>
        <CardDescription>
          {votedCount} / {voters.length} voters have cast their votes
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button onClick={handleDownloadTokens} className="flex-1">
            Export Tokens CSV
          </Button>
          <Button variant="outline" disabled={actionLoading} onClick={handleResetTokens} className="flex-1">
            Reset Usage
          </Button>
          <Button variant="outline" disabled={actionLoading} onClick={handleDeleteTokens} className="flex-1 border-red-500 text-red-600">
            Delete All
          </Button>
        </div>

        <div className="space-y-3">
          <Input
            placeholder="Search voter ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{filteredVoters.length} shown</span>
            <span>Tokens generated: {voters.length}</span>
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto border border-border/60 rounded-xl divide-y divide-border/50">
          {filteredVoters.map((voter) => (
            <div key={voter.token_id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono font-bold text-foreground">{voter.token_id}</p>
                <p className="text-xs text-muted-foreground">
                  Status: {voter.has_voted ? "Used" : "Open"} {voter.used_at && `• ${new Date(voter.used_at).toLocaleTimeString()}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={voter.has_voted ? "default" : "outline"} className={voter.has_voted ? "bg-green-600" : ""}>
                  {voter.has_voted ? "Used" : "Open"}
                </Badge>
              </div>
            </div>
          ))}
          {filteredVoters.length === 0 && <p className="p-4 text-center text-sm text-muted-foreground">No voters match that search.</p>}
        </div>
      </CardContent>
    </Card>
  )
}
