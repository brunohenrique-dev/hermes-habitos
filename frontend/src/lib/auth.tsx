import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, tokenStore } from './api'
import type { User } from './types'

const USER_KEY = 'hermes.user'

import { AuthContext, type AuthState } from './authContext'

function storedUser(): User | null {
  if (!tokenStore.get()) return null
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null') as User | null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(storedUser)
  const queryClient = useQueryClient()

  const save = useCallback((token: string, u: User) => {
    tokenStore.set(token)
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setUser(u)
  }, [])

  const logout = useCallback(() => {
    tokenStore.clear()
    localStorage.removeItem(USER_KEY)
    queryClient.clear()
    setUser(null)
  }, [queryClient])

  useEffect(() => {
    window.addEventListener('hermes:logout', logout)
    return () => window.removeEventListener('hermes:logout', logout)
  }, [logout])

  const value = useMemo<AuthState>(
    () => ({
      user,
      logout,
      login: async (email, password) => {
        const r = await api.login(email, password)
        save(r.access_token, r.user)
      },
      register: async (name, email, password) => {
        const r = await api.register(name, email, password)
        save(r.access_token, r.user)
      },
    }),
    [user, logout, save],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
