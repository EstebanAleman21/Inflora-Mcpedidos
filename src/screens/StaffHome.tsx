import { UserMenu } from '../components/UserMenu'
import { useSession } from '../auth/context'
import { ROLE_LABEL } from '../auth/types'

/** Florista / conductor screen. Check-in arrives in the next PR. */
export function StaffHome() {
  const session = useSession()!
  return (
    <div className="max-w-md mx-auto p-6 space-y-6 text-center">
      <div className="flex justify-end"><UserMenu /></div>
      <h1 className="text-2xl font-bold">Hola, {session.user.full_name || session.user.username}</h1>
      <p className="text-stone-500">{ROLE_LABEL[session.user.role]} · El registro de entrada y salida estará disponible pronto.</p>
    </div>
  )
}
