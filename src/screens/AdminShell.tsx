import { useState, type ReactNode } from 'react'
import { useSession } from '../auth/context'
import { ROLE_LABEL, ROLES, type Role } from '../auth/types'
import { UserMenu } from '../components/UserMenu'
import { AttendanceView } from './AttendanceView'
import { CheckInScreen } from './CheckInScreen'
import { DashboardView } from './DashboardView'

/** Manager: the board and their own record. Admin: also everyone's records and a preview of each role. */
export function AdminShell({ board }: { board: ReactNode }) {
  const { user } = useSession()!
  const isAdmin = user.role === 'admin'
  const [tab, setTab] = useState<'board' | 'mine' | 'attendance' | 'dashboard'>('board')
  const [viewAs, setViewAs] = useState<Role>(user.role)
  const tabButton = (key: typeof tab, label: string) => (
    <button onClick={() => setTab(key)} aria-pressed={tab === key} className={`px-4 py-1.5 rounded-full text-sm font-semibold ${tab === key ? 'bg-brand-700 text-white' : 'text-stone-700 hover:bg-stone-200'}`}>{label}</button>
  )
  const staffPreview = viewAs === 'florista' || viewAs === 'conductor'

  const own = viewAs === user.role

  return (
    <>
      <nav className="max-w-[1600px] mx-auto px-4 sm:px-6 pt-3 flex items-center gap-2 flex-wrap">
        {own && <>{tabButton('board', 'Pedidos')}{tabButton('mine', 'Mi registro')}{isAdmin && tabButton('attendance', 'Asistencia')}{isAdmin && tabButton('dashboard', 'Panel')}</>}
        {isAdmin && (
          <label className="ml-auto text-sm text-stone-500 flex items-center gap-2">
            Ver como
            <select value={viewAs} onChange={(e) => setViewAs(e.target.value as Role)} className="rounded-full bg-white border border-stone-200 px-3 py-1.5 text-stone-800">
              {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </select>
          </label>
        )}
        {(staffPreview || (own && tab !== 'board')) && <span className={isAdmin ? '' : 'ml-auto'}><UserMenu /></span>}
      </nav>
      {!own && <p className="mx-4 mt-2 rounded-xl bg-amber-100 text-amber-900 text-sm text-center py-2 px-3">Vista previa de {ROLE_LABEL[viewAs]}. Sigues siendo admin{staffPreview ? '; aquí no se registra nada.' : ' y los cambios en pedidos sí se guardan.'}</p>}
      {/* The board stays mounted while hidden so switching tabs does not reload every order. */}
      <div hidden={staffPreview || (own && tab !== 'board')}>{board}</div>
      {own && tab === 'mine' && <CheckInScreen embedded />}
      {own && tab === 'attendance' && <AttendanceView />}
      {own && tab === 'dashboard' && <DashboardView />}
      {staffPreview && <CheckInScreen preview={viewAs} />}
    </>
  )
}
