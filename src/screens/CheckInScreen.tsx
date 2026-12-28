import { useCallback, useEffect, useRef, useState } from 'react'
import { Coffee, LogIn, LogOut, MapPin } from 'lucide-react'
import { attendanceApi, type MyAttendance } from '../api/attendanceApi'
import { ApiError } from '../api/authFetch'
import { useSession } from '../auth/context'
import { ROLE_LABEL, type Role } from '../auth/types'
import { UserMenu } from '../components/UserMenu'
import { dayOf, duration, FLAG_LABEL, getPosition, hoursMinutes, nearestStore, timeOf } from '../lib/attendance'
import { useNow } from '../hooks/useNow'
import { IncidentForm } from '../components/IncidentForm'
import type { AttendanceFlag, Store } from '../types/attendance'

const flagText = (flags: AttendanceFlag[]) => flags.map((f) => FLAG_LABEL[f]).join(', ')

/** A person's own record: check in / out, breaks and incidents.
 *  preview: the admin's "view as". embedded: inside a tab, which has its own sign-out. */
export function CheckInScreen({ preview, embedded }: { preview?: Role; embedded?: boolean }) {
  const { user } = useSession()!
  const now = useNow()
  const [data, setData] = useState<MyAttendance | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [stores, setStores] = useState<Store[]>([])
  const [storeId, setStoreId] = useState<number | null>(null)
  const picked = useRef(false) // once chosen by hand, the location is not overwritten

  // Pre-fill the dropdown with the nearest location. Without the list the button still works.
  const prefill = useCallback(async () => {
    try {
      const list = await attendanceApi.stores()
      setStores(list)
      if (preview || !list.length) return
      const near = nearestStore(await getPosition(), list)
      if (near && !picked.current) setStoreId(near.id)
    } catch { setStores([]) }
  }, [preview])
  useEffect(() => { prefill() }, [prefill])

  const load = useCallback(async () => {
    if (preview) return setData({ open: null, recent: [] })
    try { setData(await attendanceApi.mine(user)); setError('') } catch { setError('No se pudo cargar tu registro') }
  }, [user, preview])
  useEffect(() => { load() }, [load])

  const record = async () => {
    const leaving = !!data!.open
    setError(''); setNotice('')
    try {
      setBusy('Obteniendo ubicación…')
      const pos = await getPosition()
      const store_id = picked.current ? storeId : nearestStore(pos, stores)?.id ?? storeId
      setStoreId(store_id)
      setBusy('Guardando…')
      const saved = leaving ? await attendanceApi.checkOut(user, { ...pos, store_id }) : await attendanceApi.checkIn(user, { ...pos, store_id })
      const flags = leaving ? saved.check_out_flags : saved.check_in_flags
      setNotice(`${leaving ? 'Salida' : 'Entrada'} registrada a las ${timeOf((leaving ? saved.check_out_at : saved.check_in_at)!)}${flags.length ? ` · Quedó marcada: ${flagText(flags).toLowerCase()}` : ''}`)
      picked.current = false // the next check-in or out suggests the nearest again
      await load()
    } catch (e) {
      await load() // e.g. already checked in from another phone
      setError(e instanceof ApiError && e.status === 409 ? 'Tu registro ya había cambiado. Revisa tu estado.' : 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.')
    } finally { setBusy('') }
  }

  const open = data?.open
  const resting = !!open?.breaks?.some((b) => !b.end_at)

  const toggleBreak = async () => {
    setError(''); setNotice(''); setBusy('Guardando…')
    try {
      await (resting ? attendanceApi.endBreak(user) : attendanceApi.startBreak(user))
      setNotice(resting ? 'Descanso terminado' : 'Descanso iniciado')
    } catch { setError('No se pudo guardar el descanso') }
    await load()
    setBusy('')
  }
  return (
    <div className="max-w-md mx-auto p-5 space-y-6">
      {!preview && !embedded && <div className="flex justify-end"><UserMenu /></div>}
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-bold">Hola, {user.full_name || user.username}</h1>
        <p className="text-stone-500">{ROLE_LABEL[preview ?? user.role]} · {dayOf(new Date(now).toISOString())} · {timeOf(new Date(now).toISOString())}</p>
      </div>

      {data && (
        <div className="rounded-2xl bg-white shadow-sm p-5 text-center space-y-4">
          <p className="text-lg font-semibold">{open ? `Entraste a las ${timeOf(open.check_in_at)}` : 'No has registrado entrada'}</p>
          {open && <p className="text-stone-500">{dayOf(open.check_in_at)} · llevas {duration(open.check_in_at, new Date(now).toISOString())}</p>}
          {stores.length > 0 && (
            <label className="block text-left text-sm text-stone-500">Ubicación
              <select value={storeId ?? ''} disabled={!!busy || !!preview} onChange={(e) => { picked.current = !!e.target.value; setStoreId(Number(e.target.value) || null) }} className="mt-1 block w-full rounded-xl border border-stone-200 bg-white px-3 py-3 text-base text-stone-900">
                <option value="">Automática (la más cercana)</option>
                {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          )}
          <button onClick={record} disabled={!!busy || !!preview} className={`w-full py-6 rounded-2xl text-white text-xl font-bold flex items-center justify-center gap-3 disabled:opacity-60 ${open ? 'bg-rose-600' : 'bg-brand-700'}`}>
            {open ? <LogOut /> : <LogIn />}{busy || (open ? 'Registrar salida' : 'Registrar entrada')}
          </button>
          {open && (
            <button onClick={toggleBreak} disabled={!!busy || !!preview} className="w-full py-3 rounded-2xl bg-amber-100 text-amber-900 font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
              <Coffee size={18} />{resting ? 'Terminar descanso' : 'Iniciar descanso'}
            </button>
          )}
          <p className="text-xs text-stone-500 flex items-center justify-center gap-1"><MapPin size={12} /> Se guarda la ubicación de tu teléfono al registrar.</p>
        </div>
      )}
      {!data && !error && <p className="text-center text-stone-500">Cargando…</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 text-emerald-800 p-3 text-center">{notice}</p>}
      {error && <div className="text-center space-y-2"><p role="alert" className="text-rose-700">{error}</p>{!data && <button onClick={load} className="px-4 py-2 rounded-xl bg-white font-medium">Reintentar</button>}</div>}

      {data && !preview && <IncidentForm onSubmit={async (incident) => { await attendanceApi.report(user, incident); setNotice('Incidencia registrada') }} />}

      {data && data.recent.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-stone-500 uppercase tracking-wide">Tus últimos registros</h2>
          {data.recent.map((r) => (
            <div key={r.id} className="rounded-xl bg-white px-4 py-3">
              <div className="flex justify-between gap-3">
                <span>{dayOf(r.check_in_at)}</span>
                <span className="tabular-nums">{timeOf(r.check_in_at)} – {r.check_out_at ? timeOf(r.check_out_at) : 'abierto'}</span>
              </div>
              {r.worked_minutes != null && <p className="text-xs text-stone-500">{hoursMinutes(r.worked_minutes)}{!!r.break_minutes && ` · descanso ${hoursMinutes(r.break_minutes)}`}{!!r.extra_minutes && ` · extra ${hoursMinutes(r.extra_minutes)}`}</p>}
            </div>
          ))}
        </section>
      )}
      {data?.person && !preview && (
        <details className="rounded-xl bg-white px-4 py-3 text-sm">
          <summary className="font-semibold cursor-pointer">Mis datos</summary>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            {[['Nombre', data.person.full_name], ['Núm. empleado', data.person.employee_number], ['CURP', data.person.curp], ['Puesto', data.person.position],
              ['Patrón', data.employer?.legal_name], ['RFC patrón', data.employer?.rfc], ['Registro patronal', data.employer?.registro_patronal]].map(([k, v]) => (
              <div key={String(k)} className="contents"><dt className="text-stone-500">{k}</dt><dd>{v || '—'}</dd></div>
            ))}
          </dl>
        </details>
      )}
    </div>
  )
}
