"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

interface TokenEntryProps {
  sessionName?: string
  sessionCategory?: string
  formatHint?: string
  onValidateToken: (token: string) => Promise<void>
  isSubmitting?: boolean
}

export default function TokenEntry({
  sessionName,
  sessionCategory,
  formatHint,
  onValidateToken,
  isSubmitting,
}: TokenEntryProps) {
  const [token, setToken] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async () => {
    if (!token.trim()) {
      setError("Enter your token")
      return
    }

    setLoading(true)
    setError(null)
    try {
      await onValidateToken(token.trim())
    } catch (err: any) {
      setError(err.message || "Unable to validate token")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Enter Your Voting Token</CardTitle>
        <CardDescription>
          {sessionName ? `${sessionName}${sessionCategory ? ` • ${sessionCategory}` : ""}` : "Enter the code printed on your ticket"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">Token</label>
          <Input
            value={token}
            onChange={(e) => setToken(e.target.value.toUpperCase())}
            placeholder={formatHint || "DOVA-XXXXXX"}
            className="font-mono text-lg h-12"
          />
          <p className="text-xs text-muted-foreground">Example: {formatHint || "DOVA-A8Q7F2"}</p>
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <Button onClick={handleSubmit} disabled={loading || isSubmitting} className="w-full h-12 text-lg font-semibold">
          {loading ? "Checking..." : "Start Voting"}
        </Button>
      </CardContent>
    </Card>
  )
}

