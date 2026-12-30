import { authClient } from '../auth/client'

/** Fired when the backend rejects the session, so the app can return to the login screen. */
export const SESSION_EXPIRED = 'inflora:session-expired'

export class ApiError extends Error {
  status: number
  constructor(status: number, detail?: string) {
    super(detail || `API ${status}`)
    this.status = status
  }
}

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

/** fetch against the backend with the signed-in user's token. Throws ApiError on a non-2xx answer. */
export async function authFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await authClient?.getToken()
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const res = await fetch(BASE + path, { ...init, headers })
  if (res.status === 401 && authClient) window.dispatchEvent(new Event(SESSION_EXPIRED))
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new ApiError(res.status, typeof body?.detail === 'string' ? body.detail : undefined)
  }
  return res
}
