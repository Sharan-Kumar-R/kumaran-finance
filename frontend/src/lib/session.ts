const KEY = "kf-token"
export const LOGOUT_EVENT = "kf-logout"

export function getToken(): string | null {
  return localStorage.getItem(KEY)
}

export function setToken(token: string) {
  localStorage.setItem(KEY, token)
}

export function clearToken() {
  localStorage.removeItem(KEY)
  window.dispatchEvent(new Event(LOGOUT_EVENT))
}

const MODE_KEY = "kf-data-mode"

export function isSampleMode(): boolean {
  return localStorage.getItem(MODE_KEY) === "demo"
}

export function setSampleMode(on: boolean) {
  if (on) localStorage.setItem(MODE_KEY, "demo")
  else localStorage.removeItem(MODE_KEY)
}
