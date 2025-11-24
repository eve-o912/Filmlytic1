import { NextResponse } from "next/server"
import { supabaseAdminClient } from "@/lib/supabase/service-client"

export async function POST(request: Request) {
  try {
    const { tokenId, eventId } = await request.json()

    if (!tokenId || typeof tokenId !== "string") {
      return NextResponse.json({ error: "tokenId is required" }, { status: 400 })
    }
    if (!eventId || typeof eventId !== "string") {
      return NextResponse.json({ error: "eventId is required" }, { status: 400 })
    }

    const { data, error } = await supabaseAdminClient
      .from("tokens")
      .update({ has_voted: true, used_at: new Date().toISOString() })
      .eq("token_id", tokenId.toUpperCase())
      .eq("event_id", eventId)
      .eq("has_voted", false)
      .select("token_id")
      .single()

    if (error || !data) {
      return NextResponse.json({ error: "Token already used or not found" }, { status: 400 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Token usage error:", error)
    return NextResponse.json({ error: "Failed to lock token" }, { status: 500 })
  }
}

