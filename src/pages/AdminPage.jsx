import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  adminGetUsers, adminUpdateUser, adminDeleteUser,
  getMatches, adminUpdateMatch,
} from '../services/api'
import { useAuth } from '../context/AuthContext'

// ─── helpers ────────────────────────────────────────────────────────────────

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

function Badge({ on, onLabel, offLabel }) {
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
      on ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'
    }`}>
      {on ? onLabel : offLabel}
    </span>
  )
}

// ─── Users tab ───────────────────────────────────────────────────────────────

function UsersTab({ currentUserId }) {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(0)
  const [pendingDelete, setPendingDelete] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', page],
    queryFn: () => adminGetUsers(page, 20),
    keepPreviousData: true,
  })

  const users = data?.content ?? []
  const totalPages = data?.total_pages ?? 1

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
  }

  const roleMutation = useMutation({
    mutationFn: ({ id, role }) => adminUpdateUser(id, { role }),
    onSuccess: invalidate,
  })

  const activeMutation = useMutation({
    mutationFn: ({ id, is_active }) => adminUpdateUser(id, { is_active }),
    onSuccess: invalidate,
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => adminDeleteUser(id),
    onSuccess: () => { invalidate(); setPendingDelete(null) },
  })

  if (isLoading) return <div className="text-gray-400 py-8 text-center">Loading users…</div>

  return (
    <div>
      <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-left">
                <th className="text-gray-400 font-medium px-5 py-3">Email</th>
                <th className="text-gray-400 font-medium px-4 py-3">Role</th>
                <th className="text-gray-400 font-medium px-4 py-3">Status</th>
                <th className="text-gray-400 font-medium px-4 py-3">Verified</th>
                <th className="text-gray-400 font-medium px-4 py-3">Joined</th>
                <th className="text-gray-400 font-medium px-4 py-3">Last login</th>
                <th className="text-gray-400 font-medium px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => {
                const isSelf = u.id === currentUserId
                return (
                  <tr key={u.id} className="border-b border-gray-800 last:border-0 hover:bg-gray-800/40">
                    <td className="px-5 py-3 text-white">
                      {u.email}
                      {isSelf && <span className="ml-2 text-xs text-green-400">(you)</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge on={u.role === 'ADMIN'} onLabel="Admin" offLabel="User" />
                    </td>
                    <td className="px-4 py-3">
                      <Badge on={u.is_active !== false} onLabel="Active" offLabel="Banned" />
                    </td>
                    <td className="px-4 py-3">
                      <Badge on={!!u.is_verified} onLabel="Verified" offLabel="Unverified" />
                    </td>
                    <td className="px-4 py-3 text-gray-400">{formatDate(u.created_at)}</td>
                    <td className="px-4 py-3 text-gray-400">{formatDate(u.last_login_at)}</td>
                    <td className="px-4 py-3">
                      {isSelf ? (
                        <span className="text-gray-600 text-xs">—</span>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Promote / Demote */}
                          <button
                            onClick={() => roleMutation.mutate({ id: u.id, role: u.role === 'ADMIN' ? 'USER' : 'ADMIN' })}
                            disabled={roleMutation.isPending}
                            className="text-xs px-2.5 py-1 rounded bg-gray-700 hover:bg-gray-600 text-white transition cursor-pointer disabled:opacity-50"
                          >
                            {u.role === 'ADMIN' ? 'Demote' : 'Promote'}
                          </button>

                          {/* Ban / Unban */}
                          <button
                            onClick={() => activeMutation.mutate({ id: u.id, is_active: u.is_active === false })}
                            disabled={activeMutation.isPending}
                            className={`text-xs px-2.5 py-1 rounded transition cursor-pointer disabled:opacity-50 ${
                              u.is_active === false
                                ? 'bg-green-800 hover:bg-green-700 text-green-300'
                                : 'bg-yellow-800 hover:bg-yellow-700 text-yellow-300'
                            }`}
                          >
                            {u.is_active === false ? 'Unban' : 'Ban'}
                          </button>

                          {/* Delete — two-click confirm */}
                          {pendingDelete === u.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => deleteMutation.mutate(u.id)}
                                disabled={deleteMutation.isPending}
                                className="text-xs px-2.5 py-1 rounded bg-red-700 hover:bg-red-600 text-white transition cursor-pointer disabled:opacity-50"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setPendingDelete(null)}
                                className="text-xs px-2.5 py-1 rounded bg-gray-700 hover:bg-gray-600 text-gray-300 transition cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setPendingDelete(u.id)}
                              className="text-xs px-2.5 py-1 rounded bg-gray-800 hover:bg-red-900/50 text-red-400 border border-red-900/50 transition cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-4">
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            className="text-sm text-gray-400 hover:text-white disabled:opacity-30 transition cursor-pointer"
          >
            ← Previous
          </button>
          <span className="text-gray-500 text-sm">Page {page + 1} of {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="text-sm text-gray-400 hover:text-white disabled:opacity-30 transition cursor-pointer"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Match Results tab ───────────────────────────────────────────────────────

const STATUSES = ['SCHEDULED', 'IN_PROGRESS', 'FINISHED']

function MatchResultsTab() {
  const queryClient = useQueryClient()
  const [expandedId, setExpandedId] = useState(null)
  const [formState, setFormState] = useState({})

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => getMatches({}),
  })

  // Show non-finished matches first, then finished
  const sorted = [...matches].sort((a, b) => {
    const order = { IN_PROGRESS: 0, SCHEDULED: 1, FINISHED: 2 }
    return (order[a.status] ?? 1) - (order[b.status] ?? 1)
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => adminUpdateMatch(id, payload),
    onSuccess: (updated, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['matches'] })
      queryClient.setQueryData(['matches', String(id)], updated)
      setExpandedId(null)
    },
  })

  function openForm(match) {
    setExpandedId(match.id)
    setFormState({
      status: match.status,
      team1_score: match.team1_score ?? 0,
      team2_score: match.team2_score ?? 0,
    })
  }

  function handleSave(matchId) {
    updateMutation.mutate({
      id: matchId,
      payload: {
        status: formState.status,
        team1_score: Number(formState.team1_score),
        team2_score: Number(formState.team2_score),
      },
    })
  }

  if (isLoading) return <div className="text-gray-400 py-8 text-center">Loading matches…</div>

  return (
    <div className="space-y-2">
      {sorted.map(match => (
        <div key={match.id} className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
          {/* Match row */}
          <button
            onClick={() => setExpandedId(expandedId === match.id ? null : match.id)}
            className="w-full flex items-center px-5 py-3 hover:bg-gray-800 transition text-left gap-4 cursor-pointer"
          >
            <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
              match.status === 'IN_PROGRESS' ? 'bg-green-900/50 text-green-400' :
              match.status === 'FINISHED'    ? 'bg-blue-900/50 text-blue-400' :
                                               'bg-gray-800 text-gray-400'
            }`}>
              {match.status === 'IN_PROGRESS' ? 'Live' :
               match.status === 'FINISHED'    ? 'Done' : 'Soon'}
            </span>
            <span className="text-white font-medium flex-1">
              {match.team1_flag} {match.team1_name ?? 'TBD'}
              <span className="text-gray-500 mx-2">
                {match.status !== 'SCHEDULED'
                  ? `${match.team1_score ?? 0}–${match.team2_score ?? 0}`
                  : 'vs'}
              </span>
              {match.team2_name ?? 'TBD'} {match.team2_flag}
            </span>
            <span className="text-gray-600 text-xs shrink-0">
              {expandedId === match.id ? '▲' : '▼'}
            </span>
          </button>

          {/* Inline edit form */}
          {expandedId === match.id && (
            <div className="border-t border-gray-800 px-5 py-4 bg-gray-950">
              <div className="flex flex-wrap items-end gap-4">
                {/* Status */}
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Status</label>
                  <select
                    value={formState.status}
                    onChange={e => setFormState(s => ({ ...s, status: e.target.value }))}
                    className="bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-green-500 cursor-pointer"
                  >
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                {/* Scores */}
                <div>
                  <label className="block text-xs text-gray-400 mb-1">
                    {match.team1_name ?? 'Team 1'} score
                  </label>
                  <input
                    type="number" min="0"
                    value={formState.team1_score}
                    onChange={e => setFormState(s => ({ ...s, team1_score: e.target.value }))}
                    className="w-20 bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">
                    {match.team2_name ?? 'Team 2'} score
                  </label>
                  <input
                    type="number" min="0"
                    value={formState.team2_score}
                    onChange={e => setFormState(s => ({ ...s, team2_score: e.target.value }))}
                    className="w-20 bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleSave(match.id)}
                    disabled={updateMutation.isPending}
                    className="bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition cursor-pointer"
                  >
                    {updateMutation.isPending ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    onClick={() => setExpandedId(null)}
                    className="bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm px-4 py-2 rounded-lg transition cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {updateMutation.isError && (
                <p className="text-red-400 text-xs mt-3">
                  {updateMutation.error?.response?.data?.message ?? 'Update failed.'}
                </p>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Main AdminPage ───────────────────────────────────────────────────────────

export default function AdminPage() {
  const { user, isLoading } = useAuth()
  const [tab, setTab] = useState('users')

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="text-gray-400">Loading…</div>
    </div>
  )

  // Role guard — backend enforces this too, but fail fast on the frontend
  if (user?.role !== 'ADMIN') return <Navigate to="/" replace />

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-2">Admin</h1>
        <p className="text-gray-400 mb-8 text-sm">Signed in as {user.email}</p>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-gray-800 pb-px">
          {[['users', 'Users'], ['matches', 'Match Results']].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-2 text-sm font-medium transition cursor-pointer border-b-2 -mb-px ${
                tab === key
                  ? 'text-white border-green-500'
                  : 'text-gray-400 hover:text-white border-transparent'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'users'   && <UsersTab currentUserId={user.id} />}
        {tab === 'matches' && <MatchResultsTab />}
      </div>
    </div>
  )
}
