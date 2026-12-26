// Sign-in and session token. Real accounts live in Supabase Auth; the role comes from the backend (/me).
import { createClient } from '@supabase/supabase-js'
import { USE_MOCKS } from '../api/ordersApi'
import { ROLES, type Role, type User } from './types'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
/** Staff type a username; Supabase needs an email. Must match set_staff_profile() in the backend. */
const EMAIL_DOMAIN = 'inflora.internal'

export class LoginError extends Error {}

export interface AuthClient {
  signIn(username: string, password: string): Promise<void>
  signOut(): Promise<void>
  getToken(): Promise<string | null>
  /** null = not signed in. Throws LoginError if the account has no access or the server can't be reached. */
  loadUser(): Promise<User | null>
}

function supabaseAuth(url: string, key: string): AuthClient {
  const sb = createClient(url, key)
  const getToken = async () => (await sb.auth.getSession()).data.session?.access_token ?? null
  return {
    getToken,
    async signIn(username, password) {
      const name = username.trim().toLowerCase()
      const { error } = await sb.auth.signInWithPassword({ email: name.includes('@') ? name : `${name}@${EMAIL_DOMAIN}`, password })
      if (error) throw new LoginError(error.status === 400 ? 'Usuario o contraseña incorrectos' : 'No se pudo iniciar sesión')
    },
    async signOut() { await sb.auth.signOut({ scope: 'local' }) },
    async loadUser() {
      const token = await getToken()
      if (!token) return null
      let res: Response
      try { res = await fetch(`${API}/me`, { headers: { Authorization: `Bearer ${token}` } }) } catch { throw new LoginError('No se pudo conectar con el servidor') }
      if (res.status === 401) { await sb.auth.signOut({ scope: 'local' }); return null }
      if (res.status === 403) throw new LoginError('Tu cuenta no tiene acceso. Pide ayuda a un administrador.')
      if (!res.ok) throw new LoginError('No se pudo comprobar tu cuenta. Inténtalo de nuevo.')
      return res.json()
    },
  }
}

/** Demo mode (mock data): the username picks the role, any password works. */
function mockAuth(): AuthClient {
  const KEY = 'inflora.mock.user'
  return {
    async getToken() { return null },
    async signIn(username) {
      const role = username.trim().toLowerCase() as Role
      if (!ROLES.includes(role)) throw new LoginError(`Modo demo: usa ${ROLES.join(', ')}`)
      localStorage.setItem(KEY, role)
    },
    async signOut() { localStorage.removeItem(KEY) },
    async loadUser() {
      const role = localStorage.getItem(KEY) as Role | null
      return role && ROLES.includes(role) ? { id: `demo-${role}`, username: role, full_name: `Demo ${role}`, role } : null
    },
  }
}

/** null = login not configured: the board opens directly, as before. */
export const authClient: AuthClient | null = USE_MOCKS ? mockAuth() : SUPABASE_URL && SUPABASE_KEY ? supabaseAuth(SUPABASE_URL, SUPABASE_KEY) : null
