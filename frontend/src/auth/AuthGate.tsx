import type { ReactNode } from "react"

import { useAuth } from "@/auth/AuthProvider"
import { PageLoader } from "@/components/common/Loader"
import { LoginPage } from "@/pages/LoginPage"

export function AuthGate({ children }: { children: ReactNode }) {
  const { enabled, token } = useAuth()
  if (enabled === null) {
    return <PageLoader fullScreen />
  }
  if (enabled && !token) return <LoginPage />
  return <>{children}</>
}
