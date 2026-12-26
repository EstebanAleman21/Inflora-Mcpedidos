import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { authClient, LoginError } from './client'
import { SessionContext } from './context'
import type { User } from './types'
import { SESSION_EXPIRED } from '../api/authFetch'
import { LoginScreen } from '../screens/LoginScreen'
import { AdminShell } from '../screens/AdminShell'

type State = { kind: 'loading' } | { kind: 'out' } | { kind: 'in'; user: User } | { kind: 'error'; message: string }

/** Shows the login screen until signed in, then the screen for the user's role. */
export function AuthGate({ board, staff }: { board: ReactNode; staff: ReactNode }) {
  const [state, setState] = useState<State>({ kind: 'loading' })

  const load = useCallback(async () => {
    try {
      const user = await authClient!.loadUser()
      setState(user ? { kind: 'in', user } : { kind: 'out' })
    } catch (e) {
      setState({ kind: 'error', message: e instanceof LoginError ? e.message : 'No se pudo cargar la sesión' })
    }
  }, [])

  const signOut = useCallback(async () => { await authClient?.signOut(); setState({ kind: 'out' }) }, [])

  useEffect(() => {
    if (!authClient) return
    load()
    window.addEventListener(SESSION_EXPIRED, signOut)
    return () => window.removeEventListener(SESSION_EXPIRED, signOut)
  }, [load, signOut])

  if (!authClient) return <>{board}</>
  if (state.kind === 'loading') return <p className="p-10 text-center text-stone-500">Cargando…</p>
  if (state.kind === 'out') return <LoginScreen onSubmit={async (u, p) => { await authClient!.signIn(u, p); await load() }} />
  if (state.kind === 'error') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg">{state.message}</p>
        <div className="flex gap-2">
          <button onClick={() => { setState({ kind: 'loading' }); load() }} className="px-4 py-2 rounded-xl bg-brand-700 text-white font-medium">Reintentar</button>
          <button onClick={signOut} className="px-4 py-2 rounded-xl bg-white font-medium">Cerrar sesión</button>
        </div>
      </div>
    )
  }
  const { role } = state.user
  return (
    <SessionContext.Provider value={{ user: state.user, signOut }}>
      {role === 'admin' ? <AdminShell board={board} /> : role === 'manager' ? board : staff}
    </SessionContext.Provider>
  )
}
