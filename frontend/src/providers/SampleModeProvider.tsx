import { useQueryClient } from "@tanstack/react-query"
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"

import { isSampleMode, setSampleMode } from "@/lib/session"

const SampleModeContext = createContext<{ sample: boolean; setSample: (on: boolean) => void } | null>(null)

export function SampleModeProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [sample, setSampleState] = useState(isSampleMode)

  const setSample = useCallback(
    (on: boolean) => {
      setSampleMode(on)
      setSampleState(on)
      queryClient.resetQueries()
    },
    [queryClient],
  )

  const value = useMemo(() => ({ sample, setSample }), [sample, setSample])
  return <SampleModeContext.Provider value={value}>{children}</SampleModeContext.Provider>
}

export function useSampleMode() {
  const ctx = useContext(SampleModeContext)
  if (!ctx) throw new Error("useSampleMode must be used inside SampleModeProvider")
  return ctx
}
