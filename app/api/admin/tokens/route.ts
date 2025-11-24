import { NextResponse } from "next/server"
import { supabaseAdminClient } from "@/lib/supabase/service-client"
import { generateTokenBatch } from "@/lib/utils/tokens"

const MAX_TOKENS_PER_BATCH = 2000
const ADMIN_API_KEY = process.env.ADMIN_API_KEY

export async function POST(request: Request) {
  if (ADMIN_API_KEY) {
    const authHeader = request.headers.get("authorization")
    if (!authHeader || authHeader !== `Bearer ${ADMIN_API_KEY}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
  }

  try {
    const { eventId, count, prefix } = await request.json()

    if (!eventId || typeof eventId !== "string") {
      return NextResponse.json({ error: "eventId is required" }, { status: 400 })
    }

    if (!count || typeof count !== "number" || count <= 0) {
      return NextResponse.json({ error: "count must be a positive number" }, { status: 400 })
    }

    if (count > MAX_TOKENS_PER_BATCH) {
      return NextResponse.json({ error: `count must be <= ${MAX_TOKENS_PER_BATCH}` }, { status: 400 })
    }

    const { data: event, error: eventError } = await supabaseAdminClient
      .from("voting_sessions")
      .select("id, name")
      .eq("id", eventId)
      .single()

    if (eventError || !event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    const tokens = generateTokenBatch(count, prefix)
    const rows = tokens.map((tokenId) => ({
      token_id: tokenId,
      event_id: eventId,
      has_voted: false,
      assigned_to: null,
      prefix: prefix?.trim().toUpperCase() || undefined,
    }))

    const { error: insertError } = await supabaseAdminClient.from("tokens").insert(rows)
    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 })
    }

    return NextResponse.json({
      message: `${count} tokens generated successfully for ${event.name}`,
      tokens,
    })
  } catch (error) {
    console.error("Token generation error:", error)
    return NextResponse.json({ error: "Failed to generate tokens" }, { status: 500 })
  }
}

