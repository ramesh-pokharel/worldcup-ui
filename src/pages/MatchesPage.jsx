import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getMatches } from '../services/api'
import FlagIcon from '../components/FlagIcon'

const STAGES = [
  { value: 'GROUP',         label: 'Group Stage' },
  { value: 'ROUND_OF_32',   label: 'Round of 32' },
  { value: 'ROUND_OF_16',   label: 'Round of 16' },
  { value: 'QUARTER_FINAL', label: 'Quarter-final' },
  { value: 'SEMI_FINAL',    label: 'Semi-final' },
  { value: 'FINAL',         label: 'Final' },
]

const STATUSES = [
  { value: null,         label: 'All' },
  { value: 'SCHEDULED', label: 'Upcoming' },
  { value: 'FINISHED',  label: 'Finished' },
]

const GROUPS = ['A','B','C','D','E','F','G','H','I','J','K','L']

const STAGE_LABEL = Object.fromEntries(STAGES.map(s => [s.value, s.label]))

const selectClass = 'bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-green-500 cursor-pointer'

function statusStyle(status) {
  if (status === 'LIVE') return 'bg-green-900/50 text-green-400'
  if (status === 'FINISHED')    return 'bg-blue-900/50 text-blue-400'
  return 'bg-gray-800 text-gray-400'
}

function statusLabel(status) {
  if (status === 'LIVE') return 'Live'
  if (status === 'FINISHED')    return 'Finished'
  return 'Upcoming'
}

function formatDate(dateStr) {
  if (!dateStr) return 'TBD'
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function FilterBar({ options, active, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => (
        <button
          key={String(o.value)}
          onClick={() => onChange(o.value)}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition cursor-pointer ${
            active === o.value
              ? 'bg-green-600 text-white'
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export default function MatchesPage() {
  const [stage, setStage]   = useState('GROUP')
  const [group, setGroup]   = useState('')       // '' = all groups
  const [status, setStatus] = useState(null)

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => getMatches({}),
  })

  const filtered = useMemo(() => matches.filter(m => {
    if (m.stage !== stage) return false
    if (stage === 'GROUP' && group && m.group_id !== group) return false
    if (status && m.status !== status) return false
    return true
  }), [matches, stage, group, status])

  function handleStageChange(e) {
    setStage(e.target.value)
    setGroup('')
  }

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-3xl mx-auto">
        <div className="hidden md:block mb-6">
          <p className="inline-block text-xs font-semibold text-gray-100 bg-gray-800 px-2 py-0.5 rounded mb-1">World Cup 2026 ⚽</p>
          <h1 className="text-3xl font-bold text-white">Matches</h1>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          {/* Stage dropdown */}
          <select value={stage} onChange={handleStageChange} className={selectClass}>
            {STAGES.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>

          {/* Group sub-select — only when Group Stage is chosen */}
          {stage === 'GROUP' && (
            <select value={group} onChange={e => setGroup(e.target.value)} className={selectClass}>
              <option value="">All Groups</option>
              {GROUPS.map(g => (
                <option key={g} value={g}>Group {g}</option>
              ))}
            </select>
          )}

          {/* Status filter */}
          <FilterBar options={STATUSES} active={status} onChange={setStatus} />
        </div>

        {isLoading ? (
          <div className="text-gray-400">Loading matches…</div>
        ) : filtered.length === 0 ? (
          <div className="text-gray-400">No matches found.</div>
        ) : (
          <div className="space-y-3">
            {filtered.map(match => (
              <Link
                key={match.id}
                to={`/matches/${match.id}`}
                className="block bg-gray-900 rounded-xl p-5 hover:bg-gray-800 transition border border-gray-800 hover:border-green-600"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">
                      {match.stage === 'GROUP'
                        ? `Group ${match.group_id}`
                        : STAGE_LABEL[match.stage] ?? match.stage}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${statusStyle(match.status)}`}>
                      {statusLabel(match.status)}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500">{formatDate(match.scheduled_at)}</span>
                </div>

                <div className="flex items-center">
                  <div className="flex-1 min-w-0 flex items-center justify-end gap-2">
                    <span className="text-white font-semibold">{match.team1_name ?? 'TBD'}</span>
                    <FlagIcon flagCode={match.team1_flag_code} className="text-xl" />
                  </div>
                  <span className="mx-2 sm:mx-6 shrink-0 text-center font-mono font-bold text-lg text-white w-16">
                    {match.status === 'SCHEDULED'
                      ? 'vs'
                      : `${match.team1_score ?? 0}–${match.team2_score ?? 0}`}
                  </span>
                  <div className="flex-1 min-w-0 flex items-center justify-start gap-2">
                    <FlagIcon flagCode={match.team2_flag_code} className="text-xl" />
                    <span className="text-white font-semibold">{match.team2_name ?? 'TBD'}</span>
                  </div>
                </div>

                {match.stadium_name && (
                  <p className="text-gray-500 text-xs text-center mt-3">
                    {match.stadium_name}, {match.stadium_city}
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
