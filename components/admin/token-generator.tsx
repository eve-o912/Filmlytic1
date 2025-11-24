"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"

interface TokenGeneratorProps {
  sessionId: string
  sessionName?: string
}

export default function TokenGenerator({ sessionId, sessionName }: TokenGeneratorProps) {
  const [count, setCount] = useState(150)
  const [prefix, setPrefix] = useState("DOVA")
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tokens, setTokens] = useState<string[]>([])
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const formatPreview = useMemo(() => {
    const normalized = prefix?.trim().toUpperCase() || "EVT"
    return `${normalized}-XXXXXX`
  }, [prefix])

  const handleGenerate = async () => {
    if (!sessionId) {
      setError("No active session selected.")
      return
    }
    if (count <= 0) {
      setError("Please enter a positive token count.")
      return
    }

    setGenerating(true)
    setError(null)
    setSuccessMessage(null)

    try {
      const response = await fetch("/api/admin/tokens", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          eventId: sessionId,
          count,
          prefix: prefix?.trim(),
        }),
      })

      if (!response.ok) {
        const body = await response.json()
        throw new Error(body.error || "Failed to generate tokens")
      }

      const body = await response.json()
      setTokens(body.tokens ?? [])
      setSuccessMessage(body.message ?? "Tokens generated successfully")
    } catch (err: any) {
      setError(err.message || "Unable to generate tokens")
    } finally {
      setGenerating(false)
    }
  }

  const handleDownloadCSV = () => {
    if (!tokens.length) return
    const csvContent = ["Token ID", ...tokens].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", `${sessionName || "tokens"}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Generate Tokens</CardTitle>
        <CardDescription>Create secure, single-use tokens for this event</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="token-count">How many tokens?</Label>
            <Input
              id="token-count"
              type="number"
              min={1}
              max={2000}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
            <p className="text-xs text-muted-foreground">Max 2000 per batch</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="token-prefix">Token prefix (optional)</Label>
            <Input
              id="token-prefix"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value.toUpperCase())}
              placeholder="e.g., DOVA"
              maxLength={8}
            />
            <p className="text-xs text-muted-foreground">Helps identify the event/category</p>
          </div>
          <div className="space-y-2">
            <Label>Format preview</Label>
            <div className="rounded-lg border border-dashed border-border/60 bg-muted/30 px-4 py-3 text-sm font-mono">
              {formatPreview}
            </div>
            <p className="text-xs text-muted-foreground">Tokens are randomised automatically</p>
          </div>
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}
        {successMessage && <p className="text-sm text-green-500">{successMessage}</p>}

        <div className="flex flex-wrap gap-3">
          <Button onClick={handleGenerate} disabled={generating}>
            {generating ? "Generating..." : "Generate Tokens"}
          </Button>
          <Button type="button" variant="outline" disabled={!tokens.length} onClick={handleDownloadCSV}>
            Download CSV
          </Button>
        </div>

        {tokens.length > 0 && (
          <div className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-2">
            <p className="text-sm font-medium text-foreground">
              Showing first {Math.min(tokens.length, 20)} of {tokens.length} tokens:
            </p>
            <div className="max-h-48 overflow-y-auto text-xs font-mono text-muted-foreground grid grid-cols-2 md:grid-cols-3 gap-2">
              {tokens.slice(0, 30).map((token) => (
                <span key={token} className="rounded bg-background/60 px-2 py-1">
                  {token}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

