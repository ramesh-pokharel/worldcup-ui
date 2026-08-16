import { useMemo, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getMyPredictions, getMatches,
  getTeams, getPlayers, getPlayerById,
  getMyTournamentPrediction,
  createTournamentPrediction,
  updateTournamentPrediction,
} from '../services/api'
import { useAuth } from '../context/AuthContext'
import FlagIcon from '../components/FlagIcon'

const STAGE_LABEL = {
  GROUP: 'Group Stage', ROUND_OF_32: 'R32', ROUND_OF_16: 'R16',
  QUARTER_FINAL: 'QF', SEMI_FINAL: 'SF', THIRD_PLACE: '3rd', FINAL: 'Final',
}

const selectClass = 'w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2.5 focus:outline-none focus:border-green-500 cursor-pointer'

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

// ── Tournament Prediction Form ────────────────────────────────────────────────

function TournamentPredictionCard() {
  const queryClient = useQueryClient()

  const { data: existing, isLoading: tpLoading } = useQuery({
    queryKey: ['tournament-prediction', 'me'],
    queryFn: getMyTournamentPrediction,
    retry: (count, err) => err?.response?.status !== 404 && count < 2,
  })

  const { data: teams = [] } = useQuery({
    queryKey: ['teams'],
    queryFn: () => getTeams(),
  })

  const sortedTeams = useMemo(
    () => [...teams].sort((a, b) => a.country_name.localeCompare(b.country_name)),
    [teams]
  )

  const [form, setForm]           = useState({ winner: '', runner_up: '', top_scorer: '' })
  const [scorerTeam, setScorerTeam] = useState('')
  const [saved, setSaved]         = useState(false)

  // When existing prediction has a top scorer, fetch that player to get their team_id
  const { data: scorerPlayer } = useQuery({
    queryKey: ['player', existing?.predicted_top_scorer_id],
    queryFn: () => getPlayerById(existing.predicted_top_scorer_id),
    enabled: existing?.predicted_top_scorer_id != null,
  })

  // Pre-fill form fields from saved prediction
  useEffect(() => {
    if (!existing) return
    setForm({
      winner:     existing.predicted_winner_id    != null ? String(existing.predicted_winner_id)    : '',
      runner_up:  existing.predicted_runner_up_id != null ? String(existing.predicted_runner_up_id) : '',
      top_scorer: existing.predicted_top_scorer_id != null ? String(existing.predicted_top_scorer_id) : '',
    })
  }, [existing?.id])

  // Pre-fill scorer team once the player record loads
  useEffect(() => {
    if (scorerPlayer?.teamId) {
      setScorerTeam(String(scorerPlayer.teamId))
    }
  }, [scorerPlayer?.id])

  // Players for the chosen scorer team
  const { data: scorerPlayersPage } = useQuery({
    queryKey: ['players', scorerTeam],
    queryFn: () => getPlayers({ teamId: scorerTeam }),
    enabled: !!scorerTeam,
  })
  const scorerPlayers = useMemo(
    () => (scorerPlayersPage?.content ?? []).slice().sort((a, b) => a.name.localeCompare(b.name)),
    [scorerPlayersPage]
  )

  const { mutate: save, isPending, isError, error } = useMutation({
    mutationFn: () => {
      const payload = {
        predicted_winner_id:     form.winner     !== '' ? Number(form.winner)     : null,
        predicted_runner_up_id:  form.runner_up  !== '' ? Number(form.runner_up)  : null,
        predicted_top_scorer_id: form.top_scorer !== '' ? Number(form.top_scorer) : null,
      }
      return existing ? updateTournamentPrediction(payload) : createTournamentPrediction(payload)
    },
    onSuccess: () => {
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
      queryClient.invalidateQueries({ queryKey: ['tournament-prediction', 'me'] })
      queryClient.invalidateQueries({ queryKey: ['tournament-predictions', 'all'] })
    },
  })

  if (tpLoading) return (
    <div className="bg-gray-900 rounded-2xl p-6 mb-8 border border-gray-800">
      <div className="text-gray-500 text-sm">Loading…</div>
    </div>
  )

  return (
    <div className="bg-gray-900 rounded-2xl p-6 mb-8 border border-gray-800">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-white">Tournament Prediction</h2>
        <p className="text-gray-400 text-sm mt-1">
          Who wins World Cup 2026? Correct winner = 2 pts · Correct top scorer = 1 pt.
        </p>
      </div>

      {existing?.points_earned != null && (
        <div className="mb-5 flex items-center gap-3 bg-green-900/20 border border-green-800/50 rounded-xl px-4 py-3">
          <span className="text-green-400 text-2xl font-bold">{existing.points_earned}</span>
          <span className="text-green-300 text-sm">tournament points earned</span>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Predicted Winner</label>
          <select
            value={form.winner}
            onChange={e => setForm(f => ({ ...f, winner: e.target.value }))}
            className={selectClass}
          >
            <option value="">— Select team —</option>
            {sortedTeams.map(t => (
              <option key={t.id} value={t.id}>{t.flag_emoji} {t.country_name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Predicted Runner-up</label>
          <select
            value={form.runner_up}
            onChange={e => setForm(f => ({ ...f, runner_up: e.target.value }))}
            className={selectClass}
          >
            <option value="">— Select team —</option>
            {sortedTeams.map(t => (
              <option key={t.id} value={t.id}>{t.flag_emoji} {t.country_name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Predicted Top Scorer</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={scorerTeam}
              onChange={e => { setScorerTeam(e.target.value); setForm(f => ({ ...f, top_scorer: '' })) }}
              className={selectClass}
            >
              <option value="">— Pick a team —</option>
              {sortedTeams.map(t => (
                <option key={t.id} value={t.id}>{t.flag_emoji} {t.country_name}</option>
              ))}
            </select>
            <select
              value={form.top_scorer}
              onChange={e => setForm(f => ({ ...f, top_scorer: e.target.value }))}
              disabled={!scorerTeam || scorerPlayers.length === 0}
              className={`${selectClass} disabled:opacity-40`}
            >
              <option value="">— Pick a player —</option>
              {scorerPlayers.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            onClick={() => save()}
            disabled={isPending || (!form.winner && !form.runner_up && !form.top_scorer)}
            className="bg-green-600 hover:bg-green-500 disabled:opacity-40 text-white text-sm font-semibold px-6 py-2.5 rounded-lg transition cursor-pointer"
          >
            {isPending ? 'Saving…' : existing ? 'Update Prediction' : 'Save Prediction'}
          </button>
          {saved && <span className="text-green-400 text-sm">Saved!</span>}
          {isError && (
            <span className="text-red-400 text-sm">
              {error?.response?.data?.message ?? 'Save failed'}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const { user } = useAuth()

  const { data: predictions = [], isLoading: predsLoading } = useQuery({
    queryKey: ['predictions', 'me'],
    queryFn: getMyPredictions,
  })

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
                <p className="text-xs text-gray-500">match points</p>
              </div>
            )}
          </div>
        </div>

        {/* Tournament prediction form */}
        <TournamentPredictionCard />

        {/* Match predictions history */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">My Match Predictions</h2>
          {predictions.length > 0 && (
            <span className="text-sm text-gray-400">{predictions.length} predictions</span>
          )}
        </div>

        {predsLoading ? (
          <div className="text-gray-400">Loading…</div>
        ) : predictions.length === 0 ? (
          <div className="bg-gray-900 rounded-2xl p-8 border border-gray-800 text-center">
            <p className="text-gray-400 mb-3">No match predictions yet.</p>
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
