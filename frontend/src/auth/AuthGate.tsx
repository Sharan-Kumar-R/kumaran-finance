import type { ReactNode } from "react"

import { useAuth } from "@/auth/AuthProvider"
import { PageLoader } from "@/components/common/Loader"
import { LoginPage } from "@/pages/LoginPage"

export const LOGIN_PATH = "/login"

function syncUrl(loggedIn: boolean) {
  const { pathname, search } = window.location
  if (!loggedIn && pathname !== LOGIN_PATH) {
    const next = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`
    window.history.replaceState(null, "", LOGIN_PATH + next)
  } else if (loggedIn && pathname === LOGIN_PATH) {
    window.history.replaceState(null, "", "/")
  }
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { enabled, token } = useAuth()
  if (enabled === null) return <PageLoader fullScreen />
  const loggedIn = !enabled || Boolean(token)
  syncUrl(loggedIn)
  if (!loggedIn) return <LoginPage />
  return <>{children}</>
}
