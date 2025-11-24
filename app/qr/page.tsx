"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function QRGatewayPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/10 to-background">
      <div className="max-w-5xl mx-auto px-6 py-12 space-y-10">
        <div className="text-center space-y-4">
          <p className="text-sm uppercase tracking-[0.4em] text-muted-foreground">Filmlytic Voting</p>
          <h1 className="text-4xl font-black">Scan or Enter Your Token</h1>
          <p className="text-muted-foreground">Follow the steps below to cast your vote safely and securely.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-2 border-primary/40">
            <CardHeader>
              <CardTitle>Step 1 — Scan QR</CardTitle>
              <CardDescription>Use your phone camera to scan this code</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="aspect-square rounded-2xl border border-dashed border-primary/50 flex items-center justify-center bg-primary/5">
                <img src="/icon.svg" alt="QR placeholder" className="w-2/3 h-2/3 opacity-70" />
              </div>
              <p className="text-sm text-muted-foreground">
                Scanning opens the voting portal. If the QR isn’t working, go directly to{" "}
                <Link href="/vote" className="underline">
                  filmlytic.app/vote
                </Link>{" "}
                in your browser.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Step 2 — Enter Token</CardTitle>
              <CardDescription>Your steward will hand you a token card</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                <li>Open the voting portal (via QR or browser)</li>
                <li>Enter the token printed on your card (e.g. DOVA-A8Q7F2)</li>
                <li>Select your films and press Submit once</li>
                <li>Look for your token on the live display to confirm</li>
              </ol>
              <Button asChild className="w-full">
                <Link href="/vote">Continue to Vote</Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="text-center text-xs text-muted-foreground">
          Questions? Call the admin desk or email help@filmlytic.app
        </div>
      </div>
    </div>
  )
}

