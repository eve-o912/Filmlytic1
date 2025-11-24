"use client"

import { useState, useEffect, useMemo } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent } from "@/components/ui/card"

interface VoteResult {
  filmId: number
  voteCount: number
  voters: string[]
}

interface VoteRecord {
  film_id: number
  voter_serial_number: string
}

interface FilmMeta {
  film_number: number
  title: string
  logline: string
  director: string
  producer?: string
  poster_url?: string
}

type EnrichedResult = VoteResult & {
  title?: string
  logline?: string
  director?: string
  poster?: string
}

export default function LiveDisplayPage() {
  const [results, setResults] = useState<VoteResult[]>([])
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [totalVotes, setTotalVotes] = useState(0)
  const [tokenStats, setTokenStats] = useState({ total: 0, used: 0 })
  const [sessionMeta, setSessionMeta] = useState<any>(null)
  const [filmMap, setFilmMap] = useState<Record<number, FilmMeta>>({})

  const enrichedResults = useMemo<EnrichedResult[]>(
    () =>
      results.map((result) => {
        const meta = filmMap[result.filmId]
        return {
          ...result,
          title: meta?.title,
          logline: meta?.logline,
          director: meta?.director,
          poster: meta?.poster_url,
        }
      }),
    [results, filmMap],
  )

  const topWinners = useMemo(
    () => enrichedResults.slice(0, sessionMeta?.number_of_winners || 3),
    [enrichedResults, sessionMeta],
  )

  const maxVotes = enrichedResults.length ? Math.max(...enrichedResults.map((r) => r.voteCount)) : 1

  useEffect(() => {
    const fetchActiveSession = async () => {
      const supabase = createClient()
      const { data: session } = await supabase
        .from("voting_sessions")
        .select("*")
        .eq("status", "active")
        .limit(1)
        .single()

      if (session) {
        setSessionId(session.id)
        setSessionMeta(session)
        fetchFilms(session.id)
        fetchAndDisplayResults(session.id)
        fetchTokenStats(session.id)
      }
    }

    fetchActiveSession()
  }, [])

  useEffect(() => {
    if (!sessionId) return
    fetchFilms(sessionId)
    fetchTokenStats(sessionId)
  }, [sessionId])
  const fetchTokenStats = async (sessionId: string) => {
    const supabase = createClient()
    const [{ data: total }, { data: used }] = await Promise.all([
      supabase.from("tokens").select("token_id", { count: "exact", head: true }).eq("event_id", sessionId),
      supabase
        .from("tokens")
        .select("token_id", { count: "exact", head: true })
        .eq("event_id", sessionId)
        .eq("has_voted", true),
    ])

    setTokenStats({
      total: total?.length ?? total?.count ?? 0,
      used: used?.length ?? used?.count ?? 0,
    })
  }

  const fetchFilms = async (sessionId: string) => {
    const supabase = createClient()
    const { data: films } = await supabase
      .from("films")
      .select<FilmMeta>("film_number, title, logline, director, producer, poster_url")
      .eq("session_id", sessionId)
      .order("film_number", { ascending: true })

    if (films) {
      const map = films.reduce<Record<number, FilmMeta>>((acc: Record<number, FilmMeta>, film: FilmMeta) => {
        acc[film.film_number] = film
        return acc
      }, {})
      setFilmMap(map)
    }
  }

  const fetchAndDisplayResults = async (sessionId: string) => {
    const supabase = createClient()
    const { data: votes } = await supabase
      .from("votes")
      .select<VoteRecord>("film_id, voter_serial_number")
      .eq("session_id", sessionId)

    if (votes) {
      const grouped: { [key: number]: string[] } = {}
      votes.forEach((vote: VoteRecord) => {
        if (!grouped[vote.film_id]) {
          grouped[vote.film_id] = []
        }
        grouped[vote.film_id].push(vote.voter_serial_number)
      })

      const results = Object.entries(grouped)
        .map(([filmId, voters]) => ({
          filmId: Number(filmId),
          voteCount: voters.length,
          voters: voters.sort(),
        }))
        .sort((a, b) => b.voteCount - a.voteCount)

      setResults(results)
      setTotalVotes(votes.length)
    }
  }

  useEffect(() => {
    if (!sessionId) return

    const supabase = createClient()
    const voteChannel = supabase
      .channel(`live-display-votes-${sessionId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "votes" }, () => {
        fetchAndDisplayResults(sessionId)
      })
      .subscribe()

    const tokenChannel = supabase
      .channel(`live-display-tokens-${sessionId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "tokens" }, () => {
        fetchTokenStats(sessionId)
      })
      .subscribe()

    return () => {
      voteChannel.unsubscribe()
      tokenChannel.unsubscribe()
    }
  }, [sessionId])

  return (
    <div className="min-h-screen bg-gradient-to-br from-foreground via-primary/20 to-foreground">
      {/* Background glow effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-40 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
        <div className="absolute bottom-40 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-8 py-12 relative z-10 space-y-12">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-sm uppercase tracking-[0.3em] text-white/70">
            {sessionMeta?.status || "Live"} • {sessionMeta?.category || "Open Category"}
          </div>
          <h1 className="text-6xl md:text-8xl font-black leading-tight text-white">{sessionMeta?.name || "Filmlytic Live Results"}</h1>
          <p className="text-white/70 text-lg">
            {sessionMeta?.number_of_choices || 3} choices per voter • {sessionMeta?.number_of_winners || 3} winners • Ends{" "}
            {sessionMeta?.event_end ? new Date(sessionMeta.event_end).toLocaleTimeString() : "soon"}
          </p>
          <div className="flex flex-wrap justify-center gap-6 text-white font-mono">
            <div className="text-center">
              <div className="text-6xl font-black">{totalVotes.toLocaleString()}</div>
              <p className="text-white/60 text-sm uppercase tracking-[0.3em]">Votes logged</p>
            </div>
            <div className="text-center">
              <div className="text-6xl font-black">{tokenStats.used.toLocaleString()}</div>
              <p className="text-white/60 text-sm uppercase tracking-[0.3em]">Tokens used</p>
            </div>
            <div className="text-center">
              <div className="text-6xl font-black">{tokenStats.total.toLocaleString()}</div>
              <p className="text-white/60 text-sm uppercase tracking-[0.3em]">Tokens issued</p>
            </div>
          </div>
        </div>

        {topWinners.length > 0 && (
          <div className="space-y-4">
            <p className="text-white/60 uppercase text-sm tracking-[0.4em]">Current Leaders</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {topWinners.map((winner, index) => (
                <div
                  key={`${winner.filmId}-leader`}
                  className="relative rounded-3xl border border-white/20 bg-white/10 p-6 backdrop-blur-xl overflow-hidden"
                >
                  {winner.poster && (
                    <div
                      className="absolute inset-0 opacity-20"
                      style={{
                        backgroundImage: `url(${winner.poster})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                    />
                  )}
                  <div className="relative space-y-3 text-white">
                    <div className="flex items-center gap-3 text-white/70 text-sm uppercase tracking-[0.3em]">
                      <span className="text-2xl font-black text-white">#{index + 1}</span>
                      Leader
                    </div>
                    <h3 className="text-3xl font-black">{winner.title || `Film ${winner.filmId}`}</h3>
                    {winner.logline && <p className="text-white/80 text-sm line-clamp-2">{winner.logline}</p>}
                    {winner.director && <p className="text-white/60 text-xs">Director • {winner.director}</p>}
                    <div className="text-5xl font-black text-accent">{winner.voteCount}</div>
                    <p className="text-white/60 text-xs">Votes counted</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {enrichedResults.map((result, index) => (
            <Card
              key={result.filmId}
              className="bg-white/10 backdrop-blur-xl border border-white/20 hover:border-primary/50 transition-all group overflow-hidden hover:shadow-2xl"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <CardContent className="p-6 space-y-4 relative text-white">
                <div className="text-center space-y-2">
                  <div className="text-6xl font-black text-transparent bg-gradient-to-r from-primary to-accent bg-clip-text">
                    #{index + 1}
                  </div>
                  <div className="text-2xl font-bold">{result.title || `Film ${result.filmId}`}</div>
                  {result.director && <p className="text-white/60 text-xs uppercase tracking-[0.4em]">{result.director}</p>}
                </div>

                <div className="text-center py-4 border-y border-white/10 space-y-1">
                  <div className="text-6xl font-black">{result.voteCount}</div>
                  <div className="text-white/60 text-sm">{result.voteCount === 1 ? "vote" : "votes"}</div>
                  <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-primary to-accent h-full rounded-full transition-all duration-500"
                      style={{ width: `${(result.voteCount / maxVotes) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="bg-black/30 rounded-lg p-3 space-y-2">
                  <div className="text-xs font-bold text-white/60">Voter IDs ({result.voters.length}):</div>
                  <div className="flex flex-wrap gap-1">
                    {result.voters.map((voter, idx) => (
                      <div key={idx} className="bg-gradient-to-r from-primary to-secondary px-2 py-1 rounded text-white font-mono font-bold text-xs">
                        {voter}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {enrichedResults.length === 0 && (
          <div className="text-center text-white/60 text-4xl mt-10 font-bold">Waiting for votes to begin...</div>
        )}

        <div className="text-center text-white/40 text-xs">
          All votes recorded on blockchain • Updated live every submission
        </div>
      </div>
    </div>
  )
}
