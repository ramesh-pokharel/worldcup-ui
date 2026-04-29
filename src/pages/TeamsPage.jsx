import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getTeams } from '../services/api'
import FlagIcon from '../components/FlagIcon'
import FavoriteButton from '../components/FavoriteButton'

const GROUPS = ['A','B','C','D','E','F','G','H','I','J','K','L']

export default function TeamsPage() {
  const [group, setGroup] = useState(null)

  const { data: teams = [], isLoading } = useQuery({
    queryKey: ['teams', group],
    queryFn: () => getTeams(group),
  })

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Desktop-only title — mobile title is in Navbar */}
        <div className="hidden md:block mb-6">
          <p className="inline-block text-xs font-semibold text-gray-100 bg-gray-800 px-2 py-0.5 rounded mb-1">World Cup 2026 ⚽</p>
          <h1 className="text-3xl font-bold text-white">Teams</h1>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          <button
            onClick={() => setGroup(null)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition cursor-pointer ${
              group === null ? 'bg-green-600 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            All
          </button>
          {GROUPS.map(g => (
            <button
              key={g}
              onClick={() => setGroup(g)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition cursor-pointer ${
                group === g ? 'bg-green-600 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              Group {g}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="text-gray-400">Loading teams…</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {teams.map(team => (
              <Link
                key={team.id}
                to={`/teams/${team.id}`}
                className="bg-gray-900 rounded-xl p-5 hover:bg-gray-800 transition border border-gray-800 hover:border-green-600"
              >
                <div className="flex items-start justify-between mb-3">
                  <span className="text-xs bg-green-900/50 text-green-400 px-2 py-1 rounded font-medium">
                    Group {team.group_id}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">#{team.fifa_ranking}</span>
                    <FavoriteButton type="team" id={team.id} name={team.country_name} />
                  </div>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <FlagIcon flagCode={team.flag_code} className="text-2xl" />
                  <h3 className="text-white font-semibold text-lg">{team.country_name}</h3>
                </div>
                <p className="text-gray-400 text-sm">{team.manager ?? 'TBD'}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
