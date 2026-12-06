import { Loader2 } from "lucide-react"
import type { ReactNode } from "react"

import { useAuth } from "@/auth/AuthProvider"
import { LoginPage } from "@/pages/LoginPage"

export function AuthGate({ children }: { children: ReactNode }) {
  const { enabled, token } = useAuth()
  if (enabled === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" aria-label="Loading" />
      </div>
    )
  }
  if (enabled && !token) return <LoginPage />
  return <>{children}</>
}
