import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getComments, createComment, updateComment,
  deleteComment, likeComment, unlikeComment,
} from '../services/api'

function formatTime(dateStr) {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function Avatar({ name }) {
  const letter = name?.[0]?.toUpperCase() ?? '?'
  return (
    <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-xs font-semibold text-gray-300 shrink-0">
      {letter}
    </div>
  )
}

export default function CommentsSection({ matchId, user }) {
  const queryClient = useQueryClient()
  const queryKey = ['comments', String(matchId)]

  const [newBody, setNewBody]     = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editBody, setEditBody]   = useState('')

  const { data: comments = [], isLoading } = useQuery({
    queryKey,
    queryFn: () => getComments({ matchId }),
  })

  const invalidate = () => queryClient.invalidateQueries({ queryKey })

  const postMutation = useMutation({
    mutationFn: () => createComment({ match_id: Number(matchId), body: newBody.trim() }),
    onSuccess: () => { setNewBody(''); invalidate() },
  })

  const editMutation = useMutation({
    mutationFn: (id) => updateComment(id, editBody.trim()),
    onSuccess: () => { setEditingId(null); setEditBody(''); invalidate() },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteComment,
    onSuccess: invalidate,
  })

  const likeMutation = useMutation({
    mutationFn: ({ id, liked }) => liked ? unlikeComment(id) : likeComment(id),
    onSuccess: invalidate,
  })

  const visibleCount = comments.filter(c => !c.deleted).length

  return (
    <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
      <h2 className="text-lg font-bold text-white mb-5">
        Comments
        {visibleCount > 0 && (
          <span className="text-gray-500 font-normal text-sm ml-2">({visibleCount})</span>
        )}
      </h2>

      {/* Post form */}
      {user ? (
        <form
          onSubmit={e => { e.preventDefault(); if (newBody.trim()) postMutation.mutate() }}
          className="mb-6"
        >
          <textarea
            value={newBody}
            onChange={e => setNewBody(e.target.value)}
            placeholder="Write a comment…"
            maxLength={2000}
            rows={3}
            className="w-full bg-gray-800 text-white rounded-lg px-4 py-3 text-sm placeholder-gray-500 border border-gray-700 focus:outline-none focus:border-green-600 resize-none"
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-gray-600">{newBody.length}/2000</span>
            <button
              type="submit"
              disabled={!newBody.trim() || postMutation.isPending}
              className="bg-green-600 hover:bg-green-500 disabled:opacity-40 text-white text-sm px-5 py-2 rounded-lg transition cursor-pointer"
            >
              {postMutation.isPending ? 'Posting…' : 'Post'}
            </button>
          </div>
          {postMutation.isError && (
            <p className="text-red-400 text-xs mt-1">
              {postMutation.error?.response?.data?.message ?? 'Failed to post comment'}
            </p>
          )}
        </form>
      ) : (
        <p className="text-gray-500 text-sm mb-6">
          <Link to="/login" className="text-green-400 hover:text-green-300">Sign in</Link>
          {' '}to join the discussion
        </p>
      )}

      {/* List */}
      {isLoading ? (
        <div className="text-gray-500 text-sm">Loading comments…</div>
      ) : comments.length === 0 ? (
        <div className="text-gray-600 text-sm">No comments yet — be the first!</div>
      ) : (
        <div className="space-y-5">
          {comments.map(comment => (
            <div key={comment.id} className="flex gap-3">
              <Avatar name={comment.deleted ? null : comment.author_name} />

              <div className="flex-1 min-w-0">
                {comment.deleted ? (
                  <p className="text-gray-600 text-sm italic">[comment deleted]</p>
                ) : editingId === comment.id ? (
                  <div>
                    <textarea
                      value={editBody}
                      onChange={e => setEditBody(e.target.value)}
                      maxLength={2000}
                      rows={3}
                      className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm border border-gray-700 focus:outline-none focus:border-green-600 resize-none"
                    />
                    <div className="flex gap-2 mt-1.5">
                      <button
                        onClick={() => editMutation.mutate(comment.id)}
                        disabled={!editBody.trim() || editMutation.isPending}
                        className="text-xs bg-green-600 hover:bg-green-500 disabled:opacity-40 text-white px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        {editMutation.isPending ? 'Saving…' : 'Save'}
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="text-xs text-gray-400 hover:text-white px-3 py-1.5 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="text-sm font-medium text-white">
                        {comment.author_name ?? 'Anonymous'}
                      </span>
                      <span className="text-xs text-gray-600">{formatTime(comment.created_at)}</span>
                      {comment.updated_at && comment.updated_at !== comment.created_at && (
                        <span className="text-xs text-gray-700">(edited)</span>
                      )}
                    </div>

                    <p className="text-gray-300 text-sm whitespace-pre-wrap break-words leading-relaxed">
                      {comment.body}
                    </p>

                    <div className="flex items-center gap-4 mt-2">
                      {/* Like */}
                      {user ? (
                        <button
                          onClick={() => likeMutation.mutate({ id: comment.id, liked: comment.liked_by_me })}
                          disabled={likeMutation.isPending}
                          className={`flex items-center gap-1 text-xs transition cursor-pointer ${
                            comment.liked_by_me
                              ? 'text-green-400 hover:text-green-300'
                              : 'text-gray-600 hover:text-gray-300'
                          }`}
                        >
                          ♥{comment.like_count > 0 && <span>{comment.like_count}</span>}
                        </button>
                      ) : comment.like_count > 0 ? (
                        <span className="text-xs text-gray-700">♥ {comment.like_count}</span>
                      ) : null}

                      {/* Own comment: edit / delete */}
                      {user?.id === comment.user_id && (
                        <>
                          <button
                            onClick={() => { setEditingId(comment.id); setEditBody(comment.body) }}
                            className="text-xs text-gray-600 hover:text-gray-300 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteMutation.mutate(comment.id)}
                            disabled={deleteMutation.isPending}
                            className="text-xs text-gray-600 hover:text-red-400 cursor-pointer"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
