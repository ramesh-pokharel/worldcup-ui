import { useQuery } from '@tanstack/react-query'
import { getLeaderboard } from '../services/api'
import { useAuth } from '../context/AuthContext'

const MEDAL = ['🥇', '🥈', '🥉']

function rankStyle(rank) {
  if (rank === 1) return 'text-yellow-400 font-bold'
  if (rank === 2) return 'text-gray-300 font-bold'
  if (rank === 3) return 'text-amber-600 font-bold'
  return 'text-gray-500'
}

export default function LeaderboardPage() {
  const { user } = useAuth()

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: getLeaderboard,
  })

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          {/* Desktop-only title — mobile title is in Navbar */}
          <div className="hidden md:block">
            <p className="inline-block text-xs font-semibold text-gray-100 bg-gray-800 px-2 py-0.5 rounded mb-1">World Cup 2026 ⚽</p>
            <h1 className="text-3xl font-bold text-white">Leaderboard</h1>
          </div>
          <p className="text-gray-500 text-sm md:mt-1">Top 5 predictors — scored after each match finishes</p>
        </div>

        {isLoading ? (
          <div className="text-gray-400">Loading…</div>
        ) : entries.length === 0 ? (
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-10 text-center">
            <p className="text-gray-400 text-lg">No scores yet</p>
            <p className="text-gray-600 text-sm mt-2">Predictions are scored once matches finish.</p>
          </div>
        ) : (
          <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
            <div className="overflow-x-auto">
            <div className="min-w-[480px]">
            {/* Table header */}
            <div className="grid grid-cols-[3rem_1fr_5rem_4rem_5rem_4rem] px-5 py-3 border-b border-gray-800">
              <span className="text-xs text-gray-600 uppercase tracking-wider">#</span>
              <span className="text-xs text-gray-600 uppercase tracking-wider">User</span>
              <span className="text-xs text-gray-600 uppercase tracking-wider text-right">Points</span>
              <span className="text-xs text-gray-600 uppercase tracking-wider text-right">Exact</span>
              <span className="text-xs text-gray-600 uppercase tracking-wider text-right">Result</span>
              <span className="text-xs text-gray-600 uppercase tracking-wider text-right">Tourn.</span>
            </div>

            {entries.map((entry, i) => {
              const rank = i + 1
              const isMe = user && entry.user_id === user.id
              const name = entry.display_name || 'Anonymous'

              return (
                <div
                  key={entry.user_id}
                  className={`grid grid-cols-[3rem_1fr_5rem_4rem_5rem_4rem] px-5 py-4 items-center border-b border-gray-800 last:border-0 ${
                    isMe ? 'bg-green-900/20' : 'hover:bg-gray-800/50'
                  }`}
                >
                  {/* Rank */}
                  <div className={`text-sm tabular-nums ${rankStyle(rank)}`}>
                    {rank <= 3 ? MEDAL[rank - 1] : rank}
                  </div>

                  {/* Name */}
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`font-medium truncate ${isMe ? 'text-green-400' : 'text-white'}`}>
                      {name}
                    </span>
                    {isMe && (
                      <span className="text-xs bg-green-900/60 text-green-400 px-1.5 py-0.5 rounded shrink-0">
                        you
                      </span>
                    )}
                  </div>

                  {/* Total points */}
                  <div className={`text-right font-bold tabular-nums ${rank <= 3 ? rankStyle(rank) : 'text-white'}`}>
                    {entry.total_points ?? 0}
                  </div>

                  {/* Exact scores */}
                  <div className="text-right text-sm tabular-nums text-gray-400">
                    {entry.exact_scores ?? 0}
                  </div>

                  {/* Correct results */}
                  <div className="text-right text-sm tabular-nums text-gray-400">
                    {entry.correct_results ?? 0}
                  </div>

                  {/* Tournament points */}
                  <div className="text-right text-sm tabular-nums text-gray-400">
                    {entry.tournament_points > 0 ? (
                      <span className="text-green-400">{entry.tournament_points}</span>
                    ) : '—'}
                  </div>
                </div>
              )
            })}
            </div>
            </div>
          </div>
        )}

        {entries.length > 0 && (
          <p className="text-gray-700 text-xs text-center mt-4">
            Exact score = 3 pts · Correct result = 1 pt · Correct winner = 2 pts · Correct top scorer = 1 pt
          </p>
        )}
      </div>
    </div>
  )
}
