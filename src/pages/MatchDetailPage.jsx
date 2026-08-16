import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getMatchById,
  getMatchPredictions,
  createPrediction,
  updatePrediction,
} from '../services/api'
import { useAuth } from '../context/AuthContext'
import FlagIcon from '../components/FlagIcon'
import CommentsSection from '../components/CommentsSection'

const STAGE_LABEL = {
  GROUP:         'Group Stage',
  ROUND_OF_32:   'Round of 32',
  ROUND_OF_16:   'Round of 16',
  QUARTER_FINAL: 'Quarter-final',
  SEMI_FINAL:    'Semi-final',
  THIRD_PLACE:   'Third Place',
  FINAL:         'Final',
}

function formatDate(dateStr) {
  if (!dateStr) return 'TBD'
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function ScoreInput({ label, flagCode, value, onChange }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <FlagIcon flagCode={flagCode} className="text-3xl" />
      <p className="text-gray-400 text-sm text-center">{label}</p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          className="w-9 h-9 rounded-full bg-gray-700 hover:bg-gray-600 text-white text-xl flex items-center justify-center cursor-pointer"
        >
          −
        </button>
        <span className="text-white text-4xl font-bold w-10 text-center tabular-nums">{value}</span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          className="w-9 h-9 rounded-full bg-gray-700 hover:bg-gray-600 text-white text-xl flex items-center justify-center cursor-pointer"
        >
          +
        </button>
      </div>
    </div>
  )
}

export default function MatchDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [score1, setScore1] = useState(0)
  const [score2, setScore2] = useState(0)

  const { data: match, isLoading } = useQuery({
    queryKey: ['matches', id],
    queryFn: () => getMatchById(id),
  })

  const isScheduled = match?.status === 'SCHEDULED'

  const { data: predictions = [] } = useQuery({
    queryKey: ['predictions', 'match', id],
    queryFn: () => getMatchPredictions(id),
    // When SCHEDULED: backend returns own prediction only → need login
    // When not SCHEDULED: public endpoint → always fetch
    enabled: !!match && (!isScheduled || !!user),
  })

  // When SCHEDULED the backend returns at most 1 item (own prediction)
  const myPrediction = isScheduled ? (predictions[0] ?? null) : null
  const hasPrediction = !!myPrediction

  // Pre-fill form when user already has a saved prediction
  useEffect(() => {
    if (myPrediction) {
      setScore1(myPrediction.predicted_team1_score)
      setScore2(myPrediction.predicted_team2_score)
    }
  }, [myPrediction?.id])

  const { mutate: savePrediction, isPending, isSuccess } = useMutation({
    mutationFn: () =>
      hasPrediction
        ? updatePrediction(myPrediction.id, {
            predicted_team1_score: score1,
            predicted_team2_score: score2,
          })
        : createPrediction({
            match_id: Number(id),
            predicted_team1_score: score1,
            predicted_team2_score: score2,
          }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['predictions', 'match', id] }),
  })

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="text-gray-400">Loading…</div>
    </div>
  )

  if (!match) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="text-gray-400">Match not found.</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-2xl mx-auto">
        <Link to="/matches" className="text-gray-400 hover:text-white text-sm mb-6 inline-block">
          ← Back to matches
        </Link>

        {/* Match header */}
        <div className="bg-gray-900 rounded-2xl p-8 mb-6 border border-gray-800">
          <div className="flex items-center justify-between mb-6">
            <span className="text-sm text-gray-400">
              {match.stage === 'GROUP'
                ? `Group ${match.group_id}`
                : STAGE_LABEL[match.stage] ?? match.stage}
            </span>
            <span className={`text-xs px-3 py-1 rounded-full ${
              match.status === 'LIVE' ? 'bg-green-900/50 text-green-400' :
              match.status === 'FINISHED'    ? 'bg-blue-900/50 text-blue-400' :
                                               'bg-gray-800 text-gray-400'
            }`}>
              {match.status === 'LIVE' ? 'Live' :
               match.status === 'FINISHED'    ? 'Finished' : 'Upcoming'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex-1 text-center">
              <div className="text-4xl mb-2"><FlagIcon flagCode={match.team1_flag_code} className="text-4xl" /></div>
              <p className="text-white font-bold text-xl">{match.team1_name ?? 'TBD'}</p>
            </div>
            <div className="mx-8 text-center min-w-[80px]">
              {isScheduled ? (
                <p className="text-gray-500 font-mono">vs</p>
              ) : (
                <p className="text-white font-bold text-4xl font-mono">
                  {match.team1_score ?? 0}–{match.team2_score ?? 0}
                </p>
              )}
            </div>
            <div className="flex-1 text-center">
              <div className="text-4xl mb-2"><FlagIcon flagCode={match.team2_flag_code} className="text-4xl" /></div>
              <p className="text-white font-bold text-xl">{match.team2_name ?? 'TBD'}</p>
            </div>
          </div>

          <p className="text-center text-gray-500 text-sm mt-5">{formatDate(match.scheduled_at)}</p>
          {match.stadium_name && (
            <p className="text-center text-gray-500 text-xs mt-1">
              {match.stadium_name}, {match.stadium_city}
            </p>
          )}
        </div>

        {/* Prediction form — only for SCHEDULED matches */}
        {isScheduled && (
          <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800 mb-6">
            <h2 className="text-lg font-bold text-white mb-6">
              {hasPrediction ? 'Your Prediction' : 'Make a Prediction'}
            </h2>

            {!user ? (
              <div className="text-center py-4">
                <p className="text-gray-400 mb-4">Sign in to predict this match</p>
                <Link
                  to="/login"
                  className="bg-green-600 hover:bg-green-500 text-white px-6 py-2 rounded-lg text-sm transition"
                >
                  Sign in
                </Link>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-8">
                  <ScoreInput
                    label={match.team1_name ?? 'Team 1'}
                    flagCode={match.team1_flag_code}
                    value={score1}
                    onChange={setScore1}
                  />
                  <span className="text-gray-600 font-bold text-2xl mb-6">–</span>
                  <ScoreInput
                    label={match.team2_name ?? 'Team 2'}
                    flagCode={match.team2_flag_code}
                    value={score2}
                    onChange={setScore2}
                  />
                </div>

                {isSuccess && (
                  <div className="mb-4 p-3 bg-green-900/30 border border-green-700 rounded-lg text-green-400 text-sm text-center">
                    Prediction saved!
                  </div>
                )}

                <button
                  onClick={() => savePrediction()}
                  disabled={isPending}
                  className="w-full bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition cursor-pointer"
                >
                  {isPending ? 'Saving…' : hasPrediction ? 'Update Prediction' : 'Save Prediction'}
                </button>
              </>
            )}
          </div>
        )}

        {/* Comments — shown above predictions */}
        <CommentsSection matchId={id} user={user} />

        {/* All predictions — visible once match has started */}
        {!isScheduled && predictions.length > 0 && (
          <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
            <h2 className="text-lg font-bold text-white mb-4">
              Predictions ({predictions.length})
            </h2>
            <div>
              {predictions.map(p => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-3 border-b border-gray-800 last:border-0"
                >
                  <span className="text-gray-300 text-sm truncate mr-4">{p.author_name}</span>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-white font-mono">
                      {p.predicted_team1_score}–{p.predicted_team2_score}
                    </span>
                    {p.points_earned != null && (
                      <span className={`text-sm font-semibold w-12 text-right ${
                        p.points_earned > 0 ? 'text-green-400' : 'text-gray-500'
                      }`}>
                        {p.points_earned}pt
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
