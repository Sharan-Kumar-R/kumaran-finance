import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "@/index.css"
import App from "@/App"
import { AuthGate } from "@/auth/AuthGate"
import { AuthProvider } from "@/auth/AuthProvider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { LanguageProvider } from "@/i18n/LanguageProvider"
import { SampleModeProvider } from "@/providers/SampleModeProvider"
import { ThemeProvider } from "@/providers/ThemeProvider"

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: true, retry: 1 } },
})

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
    <LanguageProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SampleModeProvider>
            <TooltipProvider>
              <AuthGate>
                <App />
              </AuthGate>
              <Toaster position="top-center" richColors />
            </TooltipProvider>
          </SampleModeProvider>
        </AuthProvider>
      </QueryClientProvider>
    </LanguageProvider>
    </ThemeProvider>
  </StrictMode>,
)
