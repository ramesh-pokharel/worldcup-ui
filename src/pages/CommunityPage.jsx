import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import FlagIcon from '../components/FlagIcon'
import {
  getAllTournamentPredictions,
  getMatches,
  getMatchPredictions,
  getCommunityPosts,
  createCommunityPost,
  deleteCommunityPost,
} from '../services/api'

const STAGES = [
  { value: 'GROUP',         label: 'Group Stage' },
  { value: 'ROUND_OF_32',   label: 'Round of 32' },
  { value: 'ROUND_OF_16',   label: 'Round of 16' },
  { value: 'QUARTER_FINAL', label: 'Quarter-final' },
  { value: 'SEMI_FINAL',    label: 'Semi-final' },
  { value: 'FINAL',         label: 'Final' },
]

const GROUPS = ['A','B','C','D','E','F','G','H','I','J','K','L']

const selectClass = 'bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-green-500 cursor-pointer'

function Card({ title, subtitle, children }) {
  return (
    <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-white">{title}</h2>
        {subtitle && <p className="text-gray-500 text-xs mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

// ── Community Wall ────────────────────────────────────────────────────────────

function CommunityWallCard({ user }) {
  const queryClient = useQueryClient()
  const [body, setBody] = useState('')

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['community', 'posts'],
    queryFn: getCommunityPosts,
  })

  const postMutation = useMutation({
    mutationFn: () => createCommunityPost(body.trim()),
    onSuccess: () => {
      setBody('')
      queryClient.invalidateQueries({ queryKey: ['community', 'posts'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteCommunityPost,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['community', 'posts'] }),
  })

  return (
    <Card title="Community Wall" subtitle="Share your thoughts, predictions, or banter">
      {user ? (
        <form
          onSubmit={e => { e.preventDefault(); if (body.trim()) postMutation.mutate() }}
          className="mb-6"
        >
          <textarea
            value={body}
            onChange={e => setBody(e.target.value)}
            placeholder="What's on your mind?"
            maxLength={1000}
            rows={3}
            className="w-full bg-gray-800 text-white rounded-lg px-4 py-3 text-sm placeholder-gray-500 border border-gray-700 focus:outline-none focus:border-green-600 resize-none"
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-gray-600">{body.length}/1000</span>
            <button
              type="submit"
              disabled={!body.trim() || postMutation.isPending}
              className="bg-green-600 hover:bg-green-500 disabled:opacity-40 text-white text-sm px-5 py-2 rounded-lg transition cursor-pointer"
            >
              {postMutation.isPending ? 'Posting…' : 'Post'}
            </button>
          </div>
          {postMutation.isError && (
            <p className="text-red-400 text-xs mt-1">
              {postMutation.error?.response?.data?.message ?? 'Failed to post'}
            </p>
          )}
        </form>
      ) : (
        <p className="text-gray-500 text-sm mb-6">
          <Link to="/login" className="text-green-400 hover:text-green-300">Sign in</Link>
          {' '}to join the discussion
        </p>
      )}

      {isLoading ? (
        <p className="text-gray-500 text-sm">Loading…</p>
      ) : posts.length === 0 ? (
        <p className="text-gray-600 text-sm">No posts yet — be the first!</p>
      ) : (
        <div className="space-y-5">
          {posts.map(post => (
            <div key={post.id} className="flex gap-3">
              <Avatar name={post.author_name} />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span className="text-sm font-medium text-white shrink-0">{post.author_name}</span>
                    <span className="text-xs text-gray-600 truncate">
                      {post.created_at ? new Date(post.created_at).toLocaleString() : ''}
                    </span>
                  </div>
                  {user?.id === post.user_id && (
                    <button
                      onClick={() => deleteMutation.mutate(post.id)}
                      disabled={deleteMutation.isPending}
                      className="text-xs text-gray-600 hover:text-red-400 cursor-pointer shrink-0"
                    >
                      Delete
                    </button>
                  )}
                </div>
                <p className="text-gray-300 text-sm whitespace-pre-wrap break-words leading-relaxed">
                  {post.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

// ── Match Predictions ─────────────────────────────────────────────────────────

function MatchPredictionsCard() {
  const [stage, setStage] = useState('GROUP')
  const [group, setGroup] = useState('')
  const [selectedId, setSelectedId] = useState(null)

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => getMatches({}),
  })

  const { data: predictions = [], isFetching: predsFetching } = useQuery({
    queryKey: ['predictions', selectedId],
    queryFn: () => getMatchPredictions(selectedId),
    enabled: selectedId != null,
  })

  const filtered = matches.filter(m => {
    if (m.stage !== stage) return false
    if (stage === 'GROUP' && group && m.group_id !== group) return false
    return true
  })

  function toggle(id) {
    setSelectedId(prev => (prev === id ? null : id))
  }

  function handleStageChange(e) {
    setStage(e.target.value)
    setGroup('')
    setSelectedId(null)
  }

  return (
    <Card title="Match Predictions" subtitle="Click a match to see fan predictions">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <select value={stage} onChange={handleStageChange} className={selectClass}>
          {STAGES.map(s => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>

        {stage === 'GROUP' && (
          <select value={group} onChange={e => { setGroup(e.target.value); setSelectedId(null) }} className={selectClass}>
            <option value="">All Groups</option>
            {GROUPS.map(g => (
              <option key={g} value={g}>Group {g}</option>
            ))}
          </select>
        )}
      </div>

      {isLoading ? (
        <p className="text-gray-500 text-sm">Loading matches…</p>
      ) : filtered.length === 0 ? (
        <p className="text-gray-600 text-sm">No matches for this stage.</p>
      ) : (
        <div className="space-y-1.5">
          {filtered.map(match => {
            const isSelected = selectedId === match.id
            return (
              <div key={match.id}>
                <button
                  onClick={() => toggle(match.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition cursor-pointer ${
                    isSelected
                      ? 'bg-gray-800 border-green-600/60'
                      : 'bg-gray-800/40 border-gray-800 hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 flex-1 min-w-0 justify-end">
                      <span className="text-white text-sm truncate">{match.team1_name ?? 'TBD'}</span>
                      <FlagIcon flagCode={match.team1_flag_code} className="text-base" />
                    </div>
                    <span className="shrink-0 font-mono text-sm text-gray-400 w-10 text-center">
                      {match.status === 'SCHEDULED' ? 'vs' : `${match.team1_score ?? 0}–${match.team2_score ?? 0}`}
                    </span>
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      <FlagIcon flagCode={match.team2_flag_code} className="text-base" />
                      <span className="text-white text-sm truncate">{match.team2_name ?? 'TBD'}</span>
                    </div>
                  </div>
                </button>

                {isSelected && (
                  <div className="mx-1 mb-2 bg-gray-800/50 rounded-b-lg px-4 py-3 border border-t-0 border-gray-700/50">
                    {predsFetching ? (
                      <p className="text-gray-500 text-sm">Loading predictions…</p>
                    ) : match.status === 'SCHEDULED' ? (
                      <p className="text-gray-500 text-sm">
                        Predictions hidden until the match starts.{' '}
                        <Link to={`/matches/${match.id}`} className="text-green-400 hover:text-green-300">
                          Submit yours →
                        </Link>
                      </p>
                    ) : predictions.length === 0 ? (
                      <p className="text-gray-600 text-sm">No predictions for this match.</p>
                    ) : (
                      <div>
                        {predictions.map(p => (
                          <div key={p.id} className="flex items-center justify-between py-2 border-b border-gray-700/40 last:border-0">
                            <span className="text-gray-300 text-sm">{p.author_name}</span>
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-white text-sm">
                                {p.predicted_team1_score}–{p.predicted_team2_score}
                              </span>
                              {p.points_earned != null && (
                                <span className={`text-sm font-semibold w-10 text-right ${
                                  p.points_earned > 0 ? 'text-green-400' : 'text-gray-500'
                                }`}>
                                  {p.points_earned}pt
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

// ── Tournament Predictions ────────────────────────────────────────────────────

function TournamentPredictionsCard() {
  const { data: preds = [], isLoading } = useQuery({
    queryKey: ['tournament-predictions', 'all'],
    queryFn: getAllTournamentPredictions,
  })

  return (
    <Card
      title="Tournament Predictions"
      subtitle="Who does each fan think will win World Cup 2026?"
    >
      {isLoading ? (
        <p className="text-gray-500 text-sm">Loading…</p>
      ) : preds.length === 0 ? (
        <p className="text-gray-600 text-sm">
          No predictions submitted yet.{' '}
          <Link to="/profile" className="text-green-400 hover:text-green-300">
            Add yours on your profile →
          </Link>
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 uppercase tracking-wider border-b border-gray-800">
                <th className="pb-3 pr-4 font-medium">User</th>
                <th className="pb-3 pr-4 font-medium">Winner</th>
                <th className="pb-3 pr-4 font-medium">Runner-up</th>
                <th className="pb-3 font-medium">Top Scorer</th>
              </tr>
            </thead>
            <tbody>
              {preds.map(p => (
                <tr key={p.user_id} className="border-b border-gray-800/50 last:border-0">
                  <td className="py-3 pr-4 text-gray-300 font-medium whitespace-nowrap">{p.display_name}</td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <FlagIcon flagCode={p.predicted_winner_flag_code} className="text-base" />
                      <span className="text-gray-300">{p.predicted_winner_name ?? '—'}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <FlagIcon flagCode={p.predicted_runner_up_flag_code} className="text-base" />
                      <span className="text-gray-300">{p.predicted_runner_up_name ?? '—'}</span>
                    </div>
                  </td>
                  <td className="py-3 text-gray-300 whitespace-nowrap">
                    {p.predicted_top_scorer_name
                      ? `${p.predicted_top_scorer_name} (${p.predicted_top_scorer_team ?? '?'})`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function CommunityPage() {
  const { user } = useAuth()
  return (
    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="hidden md:block">
          <p className="inline-block text-xs font-semibold text-gray-100 bg-gray-800 px-2 py-0.5 rounded mb-1">
            World Cup 2026 ⚽
          </p>
          <h1 className="text-3xl font-bold text-white">Community</h1>
        </div>

        <CommunityWallCard user={user} />
        <MatchPredictionsCard />
        <TournamentPredictionsCard />
      </div>
    </div>
  )
}
