import { createContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from 'firebase/auth'

interface AuthContextValue {
  user: User | null
  loading: boolean
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined
    void Promise.all([import('../lib/firebase'), import('firebase/auth')])
      .then(([firebase, authModule]) => {
        if (!active) return
        if (!firebase.auth) {
          setLoading(false)
          return
        }
        unsubscribe = authModule.onAuthStateChanged(firebase.auth, (currentUser) => {
          setUser(currentUser)
          setLoading(false)
        })
      })
      .catch((error: unknown) => {
        console.error('Unable to initialize Firebase authentication', error)
        if (active) setLoading(false)
      })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const value = useMemo(() => ({ user, loading }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
