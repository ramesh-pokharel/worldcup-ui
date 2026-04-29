import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getMyPredictions, getMatches } from '../services/api'
import { useAuth } from '../context/AuthContext'
import FlagIcon from '../components/FlagIcon'

const STAGE_LABEL = {
  GROUP: 'Group Stage', ROUND_OF_32: 'R32', ROUND_OF_16: 'R16',
  QUARTER_FINAL: 'QF', SEMI_FINAL: 'SF', THIRD_PLACE: '3rd', FINAL: 'Final',
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

export default function ProfilePage() {
  const { user } = useAuth()

  const { data: predictions = [], isLoading: predsLoading } = useQuery({
    queryKey: ['predictions', 'me'],
    queryFn: getMyPredictions,
  })

  // Cross-reference against the shared matches cache (populated by MatchesPage)
  const { data: allMatches = [] } = useQuery({
    queryKey: ['matches'],
    queryFn: () => getMatches({}),
  })

  const matchById = useMemo(
    () => Object.fromEntries(allMatches.map(m => [m.id, m])),
    [allMatches]
  )

  const totalPoints = predictions.reduce((sum, p) => sum + (p.points_earned ?? 0), 0)
  const scored = predictions.filter(p => p.points_earned != null)

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">Profile</h1>

        {/* User card */}
        <div className="bg-gray-900 rounded-2xl p-6 mb-8 border border-gray-800">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-green-700 flex items-center justify-center text-white font-bold text-xl shrink-0">
              {user?.email?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold text-lg truncate">{user?.email}</p>
              <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded mt-1 inline-block">
                {user?.role ?? 'USER'}
              </span>
            </div>
            {scored.length > 0 && (
              <div className="text-right shrink-0">
                <p className="text-2xl font-bold text-green-400">{totalPoints}</p>
                <p className="text-xs text-gray-500">total points</p>
              </div>
            )}
          </div>
        </div>

        {/* Predictions history */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">My Predictions</h2>
          {predictions.length > 0 && (
            <span className="text-sm text-gray-400">{predictions.length} predictions</span>
          )}
        </div>

        {predsLoading ? (
          <div className="text-gray-400">Loading…</div>
        ) : predictions.length === 0 ? (
          <div className="bg-gray-900 rounded-2xl p-8 border border-gray-800 text-center">
            <p className="text-gray-400 mb-3">No predictions yet.</p>
            <Link to="/matches" className="text-green-400 hover:underline text-sm">
              Browse matches →
            </Link>
          </div>
        ) : (
          <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800">
                    <th className="text-left text-gray-400 font-medium px-5 py-3">Match</th>
                    <th className="text-center text-gray-400 font-medium px-4 py-3">Your Pick</th>
                    <th className="text-center text-gray-400 font-medium px-4 py-3">Result</th>
                    <th className="text-center text-gray-400 font-medium px-4 py-3">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {predictions.map(p => {
                    const match = matchById[p.match_id]
                    return (
                      <tr key={p.id} className="border-b border-gray-800 last:border-0 hover:bg-gray-800/50">
                        <td className="px-5 py-3">
                          <Link to={`/matches/${p.match_id}`} className="hover:text-green-400 transition">
                            <p className="text-white flex items-center gap-1.5 flex-wrap">
                              {match ? (
                                <>
                                  <FlagIcon flagCode={match.team1_flag_code} className="text-base" />
                                  <span>{match.team1_name ?? '?'}</span>
                                  <span className="text-gray-500">vs</span>
                                  <span>{match.team2_name ?? '?'}</span>
                                  <FlagIcon flagCode={match.team2_flag_code} className="text-base" />
                                </>
                              ) : `Match #${p.match_id}`}
                            </p>
                            {match && (
                              <p className="text-gray-500 text-xs mt-0.5">
                                {match.stage === 'GROUP'
                                  ? `Group ${match.group_id}`
                                  : STAGE_LABEL[match.stage] ?? match.stage}
                                {' · '}{formatDate(match.scheduled_at)}
                              </p>
                            )}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-center font-mono text-white">
                          {p.predicted_team1_score}–{p.predicted_team2_score}
                        </td>
                        <td className="px-4 py-3 text-center font-mono">
                          {!match || match.status === 'SCHEDULED' ? (
                            <span className="text-gray-600">TBD</span>
                          ) : (
                            <span className="text-gray-300">
                              {match.team1_score ?? '?'}–{match.team2_score ?? '?'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {p.points_earned != null ? (
                            <span className={`font-semibold ${p.points_earned > 0 ? 'text-green-400' : 'text-gray-500'}`}>
                              {p.points_earned}
                            </span>
                          ) : (
                            <span className="text-gray-600">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
