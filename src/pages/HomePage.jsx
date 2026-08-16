import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import FlagIcon from '../components/FlagIcon'
import {
  getCommunityStats,
  getFavoriteTeams,
  getFavoritePlayers,
  getMatches,
} from '../services/api'

// ── small helpers ────────────────────────────────────────────────────────────

function SectionTitle({ children }) {
  return <h2 className="text-base font-semibold text-white mb-3">{children}</h2>
}

function EmptyCard({ text }) {
  return <div className="text-gray-500 text-sm py-3">{text}</div>
}

// ── Today's Fixtures ─────────────────────────────────────────────────────────

function isToday(dateStr) {
  if (!dateStr) return false
  const d = new Date(dateStr)
  const now = new Date()
  return d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
}

function MatchdaySection({ user, matches, isLoading }) {
  const todayMatches = matches.filter(m => isToday(m.scheduled_at))
  const upcoming     = matches.filter(m => m.status === 'SCHEDULED').slice(0, 4)
  const display      = todayMatches.length > 0 ? todayMatches : upcoming
  const showingToday = todayMatches.length > 0

  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-800 p-4 sm:p-6">
      <div className="mb-5">
        <p className="text-xs font-semibold text-green-400 uppercase tracking-widest mb-1">
          {showingToday ? 'Today' : 'Coming Up'}
        </p>
        <h2 className="text-xl sm:text-2xl font-bold text-white">
          {showingToday ? "Today's Fixtures" : 'Upcoming Matches'}
        </h2>
        <p className="text-gray-400 text-xs sm:text-sm mt-1">
          Predict the score, then join the discussion in the comments.
        </p>
      </div>

      {isLoading ? (
        <div className="text-gray-500 text-sm py-4">Loading matches…</div>
      ) : display.length === 0 ? (
        <div className="text-gray-600 text-sm py-4">No upcoming matches scheduled yet.</div>
      ) : (
        <div className="space-y-3">
          {display.map(match => (
            <Link
              key={match.id}
              to={`/matches/${match.id}`}
              className="block bg-gray-800 hover:bg-gray-700 rounded-xl p-4 transition border border-gray-700 hover:border-green-600/50"
            >
              {/* Status + time */}
              <div className="flex items-center justify-between mb-3 text-xs">
                <span className={`px-2 py-0.5 rounded-full font-medium ${
                  match.status === 'LIVE' ? 'bg-green-900/50 text-green-400' :
                  match.status === 'FINISHED'    ? 'bg-blue-900/50 text-blue-400' :
                                                   'bg-gray-700 text-gray-400'
                }`}>
                  {match.status === 'LIVE' ? '● Live' :
                   match.status === 'FINISHED'    ? 'Finished' : 'Upcoming'}
                </span>
                <span className="text-gray-500">
                  {match.scheduled_at
                    ? new Date(match.scheduled_at).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric',
                        hour: '2-digit', minute: '2-digit',
                      })
                    : 'TBD'}
                </span>
              </div>

              {/* Teams */}
              <div className="flex items-center">
                <div className="flex-1 flex items-center justify-end gap-2 min-w-0">
                  <span className="text-white font-semibold text-sm truncate">{match.team1_name ?? 'TBD'}</span>
                  <FlagIcon flagCode={match.team1_flag_code} className="text-xl shrink-0" />
                </div>
                <span className="mx-3 font-mono font-bold text-white w-12 text-center shrink-0 text-sm">
                  {match.status === 'SCHEDULED'
                    ? 'vs'
                    : `${match.team1_score ?? 0}–${match.team2_score ?? 0}`}
                </span>
                <div className="flex-1 flex items-center gap-2 min-w-0">
                  <FlagIcon flagCode={match.team2_flag_code} className="text-xl shrink-0" />
                  <span className="text-white font-semibold text-sm truncate">{match.team2_name ?? 'TBD'}</span>
                </div>
              </div>

              {/* CTA */}
              <p className="mt-3 text-xs text-green-400">
                {match.status === 'SCHEDULED'
                  ? 'Predict the score →'
                  : 'View predictions & join the discussion →'}
              </p>
            </Link>
          ))}
        </div>
      )}

      {/* Guest sign-in prompt */}
      {!user && display.length > 0 && (
        <div className="mt-5 pt-4 border-t border-gray-800 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="text-gray-400">Want to predict scores and leave comments?</span>
          <Link to="/login"    className="text-green-400 hover:text-green-300 font-medium">Sign in</Link>
          <span className="text-gray-600">or</span>
          <Link to="/register" className="text-green-400 hover:text-green-300 font-medium">Create an account</Link>
          <span className="text-gray-600">— it's free.</span>
        </div>
      )}
    </div>
  )
}

// ── Community Hub sub-sections ───────────────────────────────────────────────

function TopTeams({ teams }) {
  if (!teams?.length) return <EmptyCard text="No favorites recorded yet — be the first to star a team!" />
  return (
    <div className="flex flex-col gap-2">
      {teams.map((t, i) => (
        <Link
          key={t.team_id}
          to={`/teams/${t.team_id}`}
          className="flex items-center gap-3 bg-gray-800 hover:bg-gray-700 active:bg-gray-600 rounded-lg px-3 py-3 transition"
        >
          <span className="text-gray-500 text-sm w-4 text-right shrink-0">{i + 1}</span>
          <FlagIcon flagCode={t.code_iso2?.toLowerCase()} className="text-xl shrink-0" />
          <span className="text-white text-sm flex-1 truncate">{t.country_name}</span>
          <span className="text-yellow-400 text-sm font-medium shrink-0">★ {t.fav_count}</span>
        </Link>
      ))}
    </div>
  )
}

function TopPlayers({ players }) {
  if (!players?.length) return <EmptyCard text="No player favorites yet." />
  return (
    <div className="flex flex-col gap-2">
      {players.map((p, i) => (
        <div
          key={p.player_id}
          className="flex items-center gap-3 bg-gray-800 rounded-lg px-3 py-3"
        >
          <span className="text-gray-500 text-sm w-4 text-right shrink-0">{i + 1}</span>
          <FlagIcon flagCode={p.code_iso2?.toLowerCase()} className="text-xl shrink-0" />
          <span className="text-white text-sm flex-1 truncate min-w-0">{p.name}</span>
          <span className="text-gray-500 text-xs shrink-0 hidden sm:inline">{p.team_name}</span>
          <span className="text-yellow-400 text-sm font-medium shrink-0">★ {p.fav_count}</span>
        </div>
      ))}
    </div>
  )
}

// ── My Favorites sub-sections ────────────────────────────────────────────────

function MyTeamChips({ teams }) {
  if (!teams?.length) return (
    <EmptyCard text="No favorite teams yet — tap ☆ on any team card to save it here." />
  )
  return (
    <div className="flex flex-wrap gap-2">
      {teams.map(t => (
        <Link
          key={t.id}
          to={`/teams/${t.id}`}
          className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 active:bg-gray-600 rounded-full px-3 py-2 text-sm text-white transition"
        >
          <FlagIcon flagCode={t.flag_code} className="text-base" />
          <span>{t.country_name}</span>
        </Link>
      ))}
    </div>
  )
}

function MyPlayerChips({ players }) {
  if (!players?.length) return (
    <EmptyCard text="No favorite players yet — tap ☆ in a team's squad to save players here." />
  )
  return (
    <div className="flex flex-col gap-2">
      {players.map(p => (
        <div
          key={p.id}
          className="flex items-center gap-2 bg-gray-800 rounded-lg px-3 py-2.5"
        >
          <FlagIcon flagCode={p.flag_code} className="text-xl shrink-0" />
          <span className="text-white text-sm flex-1 truncate min-w-0">{p.name}</span>
          <span className="text-gray-500 text-xs shrink-0 hidden sm:inline">{p.team_name}</span>
        </div>
      ))}
    </div>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function HomePage() {
  const { user } = useAuth()

  const { data: stats } = useQuery({
    queryKey: ['community', 'stats'],
    queryFn: getCommunityStats,
    staleTime: 5 * 60 * 1000,
  })

  const { data: matches = [], isLoading: matchesLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => getMatches({}),
    staleTime: 2 * 60 * 1000,
  })

  const { data: myTeams } = useQuery({
    queryKey: ['favorites', 'teams'],
    queryFn: getFavoriteTeams,
    enabled: !!user,
  })

  const { data: myPlayers } = useQuery({
    queryKey: ['favorites', 'players'],
    queryFn: getFavoritePlayers,
    enabled: !!user,
  })

  useEffect(() => {
    if (!stats) return
    console.log('[Community] stats loaded —',
      stats.top_teams?.length ?? 0, 'teams,',
      stats.top_players?.length ?? 0, 'players')
  }, [stats])

  useEffect(() => {
    if (!myTeams) return
    console.log('[Favorites] my teams loaded:', myTeams.map(t => t.country_name))
  }, [myTeams])

  useEffect(() => {
    if (!myPlayers) return
    console.log('[Favorites] my players loaded:', myPlayers.map(p => p.name))
  }, [myPlayers])

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">

        {/* ── Welcome banner — desktop only ── */}
        <div className="hidden md:block">
          <h1 className="text-2xl sm:text-4xl font-bold mb-2">World Cup 2026 ⚽</h1>
          <p className="text-gray-400 text-sm sm:text-base">
            {user
              ? `Welcome back, ${user.email}!`
              : <>Explore below — <Link to="/login" className="text-green-400 hover:underline">sign in</Link> to star favorites and make predictions.</>
            }
          </p>
        </div>

        {/* ── Today's Fixtures ── */}
        <MatchdaySection
          user={user}
          matches={matches}
          isLoading={matchesLoading}
        />

        {/* ── Community Hub ── */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-4 sm:p-6 space-y-6">
          <div>
            <p className="text-xs font-semibold text-green-400 uppercase tracking-widest mb-1">Public</p>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Community Hub</h2>
            <p className="text-gray-400 text-xs sm:text-sm mt-1">Aggregated across all fans — updated live.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <SectionTitle>Most Supported Teams</SectionTitle>
              <TopTeams teams={stats?.top_teams} />
            </div>
            <div>
              <SectionTitle>Fan-Favorite Players</SectionTitle>
              <TopPlayers players={stats?.top_players} />
            </div>
          </div>
        </div>

        {/* ── My Favorites (logged-in only) ── */}
        {user && (
          <div className="bg-gray-900 rounded-2xl border border-gray-800 p-4 sm:p-6 space-y-5">
            <div>
              <p className="text-xs font-semibold text-yellow-400 uppercase tracking-widest mb-1">Yours</p>
              <h2 className="text-xl sm:text-2xl font-bold text-white">My Favorites</h2>
            </div>

            <div>
              <SectionTitle>Teams</SectionTitle>
              <MyTeamChips teams={myTeams} />
            </div>

            <div>
              <SectionTitle>Players</SectionTitle>
              <MyPlayerChips players={myPlayers} />
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
