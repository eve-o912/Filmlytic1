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

    const { data: token, error: tokenError } = await supabaseAdminClient
      .from("tokens")
      .select("token_id, event_id, has_voted, used_at")
      .eq("token_id", tokenId.toUpperCase())
      .single()

    if (tokenError || !token) {
      return NextResponse.json({ error: "Invalid token" }, { status: 400 })
    }

    if (token.event_id !== eventId) {
      return NextResponse.json({ error: "Token does not belong to this event" }, { status: 400 })
    }

    if (token.has_voted) {
      return NextResponse.json({ error: "Token already used" }, { status: 400 })
    }

    const { data: session, error: sessionError } = await supabaseAdminClient
      .from("voting_sessions")
      .select("id, name, status, vote_mode, number_of_choices, number_of_winners, event_start, event_end")
      .eq("id", eventId)
      .single()

    if (sessionError || !session) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    if (session.status !== "active") {
      return NextResponse.json({ error: `Voting is not active (${session.status})` }, { status: 400 })
    }

    if (session.event_start && new Date(session.event_start).getTime() > Date.now()) {
      return NextResponse.json({ error: "Voting has not started yet" }, { status: 400 })
    }

    if (session.event_end && new Date(session.event_end).getTime() < Date.now()) {
      return NextResponse.json({ error: "Voting period has ended" }, { status: 400 })
    }

    return NextResponse.json({
      valid: true,
      session: {
        id: session.id,
        name: session.name,
        voteMode: session.vote_mode,
        numberOfChoices: session.number_of_choices,
        numberOfWinners: session.number_of_winners,
        eventStart: session.event_start,
        eventEnd: session.event_end,
      },
    })
  } catch (error) {
    console.error("Token validation error:", error)
    return NextResponse.json({ error: "Failed to validate token" }, { status: 500 })
  }
}

