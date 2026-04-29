import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import {
  getFavoriteTeams, addFavoriteTeam, removeFavoriteTeam,
  getFavoritePlayers, addFavoritePlayer, removeFavoritePlayer,
} from '../services/api'

export default function FavoriteButton({ type, id, name }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const isTeam = type === 'team'
  const qKey   = ['favorites', isTeam ? 'teams' : 'players']
  const getFn  = isTeam ? getFavoriteTeams   : getFavoritePlayers
  const addFn  = isTeam ? addFavoriteTeam    : addFavoritePlayer
  const delFn  = isTeam ? removeFavoriteTeam : removeFavoritePlayer

  const { data: favs = [] } = useQuery({
    queryKey: qKey,
    queryFn:  getFn,
    enabled:  !!user,
  })

  const isFavorited = favs.some(f => f.id === id)

  const { mutate, isPending } = useMutation({
    mutationFn: () => isFavorited ? delFn(id) : addFn(id),
    onSuccess: () => {
      console.log(`[Favorites] ${isFavorited ? 'unstarred' : 'starred'} ${type}: ${name} (id=${id})`)
      queryClient.invalidateQueries({ queryKey: qKey })
    },
  })

  if (!user) return null

  return (
    <button
      onClick={e => { e.preventDefault(); e.stopPropagation(); mutate() }}
      disabled={isPending}
      aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
      className={`text-xl transition disabled:opacity-40 cursor-pointer leading-none
        ${isFavorited ? 'text-yellow-400 hover:text-yellow-300' : 'text-gray-600 hover:text-yellow-400'}`}
    >
      {isFavorited ? '★' : '☆'}
    </button>
  )
}
