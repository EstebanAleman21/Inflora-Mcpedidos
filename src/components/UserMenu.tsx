import { LogOut } from 'lucide-react'
import { useSession } from '../auth/context'

export function UserMenu() {
  const session = useSession()
  if (!session) return null
  return (
    <button onClick={session.signOut} title="Cerrar sesión" className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full bg-white text-stone-700 hover:bg-stone-200 shadow-sm">
      {session.user.full_name || session.user.username} <LogOut size={14} />
    </button>
  )
}
