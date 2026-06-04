import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import FlagIcon from '../components/FlagIcon'
import {
  getCommunityStats,
  getFavoriteTeams,
  getFavoritePlayers,
} from '../services/api'

// ── small helpers ────────────────────────────────────────────────────────────

function SectionTitle({ children }) {
  return <h2 className="text-base font-semibold text-white mb-3">{children}</h2>
}

function EmptyCard({ text }) {
  return <div className="text-gray-500 text-sm py-3">{text}</div>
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
          {/* team name hidden on very small screens to prevent crowding */}
          <span className="text-gray-500 text-xs shrink-0 hidden sm:inline">{p.team_name}</span>
          <span className="text-yellow-400 text-sm font-medium shrink-0">★ {p.fav_count}</span>
        </div>
      ))}
    </div>
  )
}

function PredictionPulse({ consensus }) {
  if (!consensus?.length) return (
    <EmptyCard text="No finished matches yet — consensus appears once matches are played." />
  )
  return (
    <div className="flex flex-col gap-3">
      {consensus.map(c => (
        <div key={c.match_id} className="bg-gray-800 rounded-lg px-4 py-3">
          <div className="flex justify-between text-xs text-gray-400 mb-2">
            <span>Match #{c.match_id}</span>
            <span>{c.total_predictions} prediction{c.total_predictions !== 1 ? 's' : ''}</span>
          </div>
          <div className="flex gap-0.5 h-3 rounded-full overflow-hidden">
            <div
              style={{ width: `${c.home_pct}%` }}
              className="bg-green-500"
              title={`Home ${c.home_pct}%`}
            />
            <div
              style={{ width: `${c.draw_pct}%` }}
              className="bg-gray-500"
              title={`Draw ${c.draw_pct}%`}
            />
            <div
              style={{ width: `${c.away_pct}%` }}
              className="bg-blue-500"
              title={`Away ${c.away_pct}%`}
            />
          </div>
          <div className="flex justify-between text-xs mt-1.5">
            <span className="text-green-400">Home {c.home_pct}%</span>
            <span className="text-gray-400">Draw {c.draw_pct}%</span>
            <span className="text-blue-400">Away {c.away_pct}%</span>
          </div>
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
      stats.top_players?.length ?? 0, 'players,',
      stats.prediction_consensus?.length ?? 0, 'consensus matches')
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

        {/* ── Welcome banner — desktop only (mobile title is in Navbar) ── */}
        <div className="hidden md:block">
          <h1 className="text-2xl sm:text-4xl font-bold mb-2">World Cup 2026 ⚽</h1>
          <p className="text-gray-400 text-sm sm:text-base">
            {user
              ? `Welcome back, ${user.email}!`
              : <>Explore below — <Link to="/login" className="text-green-400 hover:underline">sign in</Link> to star favorites and make predictions.</>
            }
          </p>
        </div>

        {/* ── Community Hub ── */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-4 sm:p-6 space-y-6">
          <div>
            <p className="text-xs font-semibold text-green-400 uppercase tracking-widest mb-1">Public</p>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Community Hub</h2>
            <p className="text-gray-400 text-xs sm:text-sm mt-1">Aggregated across all users — updated live.</p>
          </div>

          {/* 2-col on md+, stacked on mobile */}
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

          <div>
            <SectionTitle>Prediction Pulse</SectionTitle>
            <p className="text-gray-500 text-xs mb-3">
              How the community predicted finished matches (home · draw · away).
            </p>
            <PredictionPulse consensus={stats?.prediction_consensus} />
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
