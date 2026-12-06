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
