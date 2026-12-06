import { useQueryClient } from "@tanstack/react-query"
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { api } from "@/lib/api"
import { clearToken, getToken, LOGOUT_EVENT, setToken } from "@/lib/session"

interface AuthState {
  enabled: boolean | null
  token: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [token, setTokenState] = useState<string | null>(() => getToken())

  useEffect(() => {
    api
      .authStatus()
      .then((s) => setEnabled(s.enabled))
      .catch(() => setEnabled(true))
  }, [])

  useEffect(() => {
    const onLogout = () => {
      setTokenState(null)
      queryClient.clear()
    }
    window.addEventListener(LOGOUT_EVENT, onLogout)
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout)
  }, [queryClient])

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.login(username, password)
    const next = new URLSearchParams(window.location.search).get("next") ?? ""
    const safe = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login")
    window.history.replaceState(null, "", safe ? next : "/")
    setToken(res.token)
    setTokenState(res.token)
  }, [])

  const logout = useCallback(() => {
    window.history.replaceState(null, "", "/login")
    clearToken()
  }, [])

  const value = useMemo(() => ({ enabled, token, login, logout }), [enabled, token, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider")
  return ctx
}
