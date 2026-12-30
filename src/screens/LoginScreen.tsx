import { useState, type FormEvent } from 'react'
import { Flower2 } from 'lucide-react'
import { LoginError } from '../auth/client'

const input = 'w-full px-4 py-3 rounded-xl bg-white border border-stone-200 focus:outline-none focus:ring-2 focus:ring-brand-500'

export function LoginScreen({ onSubmit }: { onSubmit: (username: string, password: string) => Promise<void> }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try { await onSubmit(username, password) } catch (err) { setError(err instanceof LoginError ? err.message : 'No se pudo iniciar sesión') } finally { setBusy(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <div className="flex items-center justify-center gap-2 text-brand-700"><Flower2 size={32} /><h1 className="text-2xl font-bold tracking-wide">INFLORA</h1></div>
        <label className="block space-y-1"><span className="text-sm text-stone-600">Usuario</span>
          <input className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" required />
        </label>
        <label className="block space-y-1"><span className="text-sm text-stone-600">Contraseña</span>
          <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        <button disabled={busy} className="w-full py-3 rounded-xl bg-brand-700 text-white font-semibold hover:bg-brand-600 disabled:opacity-60">{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  )
}
