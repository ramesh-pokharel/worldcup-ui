import { createContext, useContext } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getUser } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const { data: user, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await getUser()
      } catch {
        return null
      }
    },
    staleTime: Infinity,
    retry: false,
  })

  return (
    <AuthContext.Provider value={{ user: user ?? null, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
