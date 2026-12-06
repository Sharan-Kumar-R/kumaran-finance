import { Eye, EyeOff, Landmark, Loader2 } from "lucide-react"
import { useState, type FormEvent } from "react"

import { useAuth } from "@/auth/AuthProvider"
import { Field } from "@/components/common/Field"
import { LanguageToggle } from "@/components/layout/LanguageToggle"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useI18n } from "@/i18n/LanguageProvider"
import { ApiError } from "@/lib/api"

export function LoginPage() {
  const { t } = useI18n()
  const { login } = useAuth()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(username, password)
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? t("wrongLogin") : t("somethingWrong"))
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-secondary/60 to-background px-4 pt-[env(safe-area-inset-top)]">
      <div className="flex justify-end py-3">
        <LanguageToggle />
      </div>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center pb-16">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
            <Landmark className="size-7" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-semibold">{t("appName")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("loginSubtitle")}</p>
          </div>
        </div>
        <Card>
          <CardContent>
            <form onSubmit={onSubmit} className="grid gap-4" noValidate>
              <Field id="login-username" label={t("username")}>
                <Input
                  id="login-username"
                  name="username"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="h-12 text-base"
                />
              </Field>
              <Field id="login-password" label={t("password")}>
                <div className="relative">
                  <Input
                    id="login-password"
                    name="password"
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 pr-12 text-base"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={show ? t("hidePassword") : t("showPassword")}
                    className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
                  >
                    {show ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
                  </button>
                </div>
              </Field>
              {error && (
                <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy || !username || !password}>
                {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
                {busy ? t("loggingIn") : t("login")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
