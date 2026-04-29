import { useState, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getTeamById, getPlayers, getMatches } from '../services/api'
import FlagIcon from '../components/FlagIcon'
import FavoriteButton from '../components/FavoriteButton'

const POSITION_GROUPS = [
  { key: 'GK',  label: 'Goalkeepers', positions: ['GK'] },
  { key: 'DEF', label: 'Defenders',   positions: ['CB','LB','RB','LWB','RWB'] },
  { key: 'MID', label: 'Midfielders', positions: ['CDM','CM','CAM','LM','RM'] },
  { key: 'FWD', label: 'Forwards',    positions: ['LW','RW','SS','ST','CF'] },
]

const STAGE_ORDER = ['GROUP','ROUND_OF_32','ROUND_OF_16','QUARTER_FINAL','SEMI_FINAL','THIRD_PLACE','FINAL']
const STAGE_LABEL = {
  GROUP:        'Group Stage',
  ROUND_OF_32:  'Round of 32',
  ROUND_OF_16:  'Round of 16',
  QUARTER_FINAL:'Quarter-final',
  SEMI_FINAL:   'Semi-final',
  THIRD_PLACE:  'Third Place',
  FINAL:        'Final',
}

function statusStyle(status) {
  if (status === 'IN_PROGRESS') return 'bg-green-900/50 text-green-400'
  if (status === 'FINISHED')    return 'bg-blue-900/50 text-blue-400'
  return 'bg-gray-800 text-gray-400'
}

function statusLabel(status) {
  if (status === 'IN_PROGRESS') return 'Live'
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

export default function TeamDetailPage() {
  const { id } = useParams()
  const [activeTab, setActiveTab] = useState('matches')

  const { data: team, isLoading: teamLoading } = useQuery({
    queryKey: ['teams', id],
    queryFn: () => getTeamById(id),
  })

  const { data: playersData, isLoading: playersLoading } = useQuery({
    queryKey: ['players', { teamId: id }],
    queryFn: () => getPlayers({ teamId: id, size: 50 }),
    enabled: !!id,
  })

  const { data: allMatches = [], isLoading: matchesLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => getMatches({}),
  })

  const players = Array.isArray(playersData) ? playersData : (playersData?.content ?? [])

  const teamIdNum = Number(id)

  const matchesByStage = useMemo(() => {
    const teamMatches = allMatches
      .filter(m => m.team1_id === teamIdNum || m.team2_id === teamIdNum)
      .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))
    const grouped = {}
    teamMatches.forEach(m => {
      if (!grouped[m.stage]) grouped[m.stage] = []
      grouped[m.stage].push(m)
    })
    return STAGE_ORDER.filter(s => grouped[s]).map(s => ({ stage: s, matches: grouped[s] }))
  }, [allMatches, teamIdNum])

  if (teamLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="text-gray-400">Loading…</div>
    </div>
  )

  if (!team) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="text-gray-400">Team not found.</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-3xl mx-auto">
        <Link to="/teams" className="text-gray-400 hover:text-white text-sm mb-6 inline-block">
          ← Back to teams
        </Link>

        {/* Team header */}
        <div className="bg-gray-900 rounded-2xl p-6 mb-6 border border-gray-800">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <FlagIcon flagCode={team.flag_code} className="text-5xl" />
              <div>
                <h1 className="text-3xl font-bold text-white">{team.country_name}</h1>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-gray-400 text-sm">{team.confederation}</p>
                  <FavoriteButton type="team" id={team.id} name={team.country_name} />
                </div>
              </div>
            </div>
            <span className="bg-green-900/50 text-green-400 px-3 py-1.5 rounded-lg text-sm font-medium shrink-0">
              Group {team.group_id}
            </span>
          </div>
          <div className="flex gap-8 text-sm">
            <div>
              <span className="text-gray-500">FIFA Ranking</span>
              <p className="text-white font-semibold mt-0.5">#{team.fifa_ranking}</p>
            </div>
            <div>
              <span className="text-gray-500">Manager</span>
              <p className="text-white font-semibold mt-0.5">{team.manager ?? 'TBD'}</p>
            </div>
            {team.is_host && (
              <div>
                <span className="text-yellow-400 font-semibold">Host Nation</span>
              </div>
            )}
          </div>
        </div>

        {/* Tab navigation */}
        <div className="flex gap-1 mb-6 bg-gray-900 rounded-xl p-1 border border-gray-800">
          {[
            { key: 'matches', label: 'Matches' },
            { key: 'squad',   label: 'Squad' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-green-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Matches tab */}
        {activeTab === 'matches' && (
          matchesLoading ? (
            <div className="text-gray-400">Loading matches…</div>
          ) : matchesByStage.length === 0 ? (
            <div className="text-gray-400">No matches found for this team.</div>
          ) : (
            <div className="space-y-6">
              {matchesByStage.map(({ stage, matches }) => (
                <div key={stage}>
                  <h3 className="text-xs font-semibold text-green-400 uppercase tracking-widest mb-3">
                    {STAGE_LABEL[stage] ?? stage}
                  </h3>
                  <div className="space-y-3">
                    {matches.map(match => (
                      <Link
                        key={match.id}
                        to={`/matches/${match.id}`}
                        className="block bg-gray-900 rounded-xl p-4 hover:bg-gray-800 transition border border-gray-800 hover:border-green-600"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${statusStyle(match.status)}`}>
                            {statusLabel(match.status)}
                          </span>
                          <span className="text-xs text-gray-500">{formatDate(match.scheduled_at)}</span>
                        </div>
                        <div className="flex items-center">
                          <div className="flex-1 min-w-0 flex items-center justify-end gap-2">
                            <span className={`font-semibold ${match.team1_id === teamIdNum ? 'text-white' : 'text-gray-400'}`}>
                              {match.team1_name ?? 'TBD'}
                            </span>
                            <FlagIcon flagCode={match.team1_flag_code} className="text-xl" />
                          </div>
                          <span className="mx-2 sm:mx-5 shrink-0 text-center font-mono font-bold text-lg text-white w-16">
                            {match.status === 'SCHEDULED'
                              ? 'vs'
                              : `${match.team1_score ?? 0}–${match.team2_score ?? 0}`}
                          </span>
                          <div className="flex-1 min-w-0 flex items-center justify-start gap-2">
                            <FlagIcon flagCode={match.team2_flag_code} className="text-xl" />
                            <span className={`font-semibold ${match.team2_id === teamIdNum ? 'text-white' : 'text-gray-400'}`}>
                              {match.team2_name ?? 'TBD'}
                            </span>
                          </div>
                        </div>
                        {match.stadium_name && (
                          <p className="text-gray-500 text-xs text-center mt-2">
                            {match.stadium_name}, {match.stadium_city}
                          </p>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Squad tab */}
        {activeTab === 'squad' && (
          playersLoading ? (
            <div className="text-gray-400">Loading squad…</div>
          ) : players.length === 0 ? (
            <div className="text-gray-400">No squad data available.</div>
          ) : (
            POSITION_GROUPS.map(({ key, label, positions }) => {
              const group = players.filter(p => positions.includes(p.position?.toUpperCase()))
              if (group.length === 0) return null
              return (
                <div key={key} className="mb-6">
                  <h3 className="text-xs font-semibold text-green-400 uppercase tracking-widest mb-3">
                    {label}
                  </h3>
                  <div className="bg-gray-900 rounded-xl overflow-hidden border border-gray-800">
                    {group.map((player, i) => (
                      <div
                        key={player.id}
                        className={`flex items-center px-5 py-3 ${
                          i !== group.length - 1 ? 'border-b border-gray-800' : ''
                        }`}
                      >
                        <span className="text-gray-500 w-10 text-sm tabular-nums shrink-0">
                          {player.shirt_number ?? '—'}
                        </span>
                        <span className="text-white flex-1">{player.name}</span>
                        <span className="text-gray-600 text-xs mr-3">{player.position}</span>
                        <FavoriteButton type="player" id={player.id} name={player.name} />
                      </div>
                    ))}
                  </div>
                </div>
              )
            })
          )
        )}
      </div>
    </div>
  )
}
