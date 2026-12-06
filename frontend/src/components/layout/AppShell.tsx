import { FlaskConical, HandCoins, Landmark, LayoutDashboard, LogOut, Users, WalletCards } from "lucide-react"
import { NavLink, Outlet } from "react-router-dom"

import { useAuth } from "@/auth/AuthProvider"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { LanguageToggle } from "@/components/layout/LanguageToggle"
import { SampleToggle } from "@/components/layout/SampleToggle"
import { ThemeToggle } from "@/components/layout/ThemeToggle"
import { Button } from "@/components/ui/button"
import type { TranslationKey } from "@/i18n/en"
import { useI18n } from "@/i18n/LanguageProvider"
import { cn } from "@/lib/utils"
import { useSampleMode } from "@/providers/SampleModeProvider"

const NAV: { to: string; label: TranslationKey; icon: typeof Users; end: boolean }[] = [
  { to: "/", label: "navHome", icon: LayoutDashboard, end: true },
  { to: "/people", label: "navPeople", icon: Users, end: false },
  { to: "/loans", label: "navLoans", icon: HandCoins, end: false },
  { to: "/debts", label: "navDebts", icon: WalletCards, end: false },
]

export function AppShell() {
  const { t } = useI18n()
  const { enabled, logout } = useAuth()
  const { sample } = useSampleMode()
  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
          <NavLink to="/" aria-label={t("appName")} className="flex h-11 min-w-0 items-center gap-2 font-semibold">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Landmark className="size-4" aria-hidden />
            </span>
            <span className="hidden truncate sm:inline">{t("appName")}</span>
          </NavLink>
          <nav className="ml-auto hidden gap-1 md:flex" aria-label="Main">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    "flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors",
                    isActive ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )
                }
              >
                <Icon className="size-4" aria-hidden />
                {t(label)}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-0.5 md:ml-2">
            <SampleToggle />
            <ThemeToggle />
            <LanguageToggle />
            {enabled && (
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" size="icon" className="size-10 text-muted-foreground hover:text-foreground" aria-label={t("logout")} title={t("logout")}>
                    <LogOut className="size-5" aria-hidden />
                  </Button>
                }
                title={t("logoutConfirm")}
                description={t("logoutHint")}
                confirmLabel={t("logout")}
                onConfirm={logout}
              />
            )}
          </div>
        </div>
        {sample && (
          <div role="status" className="border-t border-warning/30 bg-warning-soft text-warning">
            <p className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-1.5 text-xs font-medium sm:text-sm">
              <FlaskConical className="size-4 shrink-0" aria-hidden />
              {t("sampleBanner")}
            </p>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5 pb-28 md:pb-10">
        <Outlet />
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-4">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex h-16 flex-col items-center justify-center gap-1 px-1 text-center text-xs leading-tight font-medium transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground",
                )
              }
            >
              <Icon className="size-5" aria-hidden />
              {t(label)}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
