import { useCallback, useEffect, useMemo, useState } from 'react'
import { FileDown, Pencil, RefreshCw } from 'lucide-react'
import { attendanceApi } from '../api/attendanceApi'
import { ROLE_LABEL, type Role } from '../auth/types'
import { dayOf, duration, FLAG_LABEL, isLongShift, timeOf, toInput } from '../lib/attendance'
import { CorrectionModal } from '../components/CorrectionModal'
import type { AttendanceFilter, AttendanceFlag, AttendanceRecord } from '../types/attendance'

const daysAgo = (n: number) => toInput(new Date(Date.now() - n * 864e5).toISOString()).slice(0, 10)
const field = 'rounded-xl bg-white border border-stone-200 px-3 py-2 text-sm'
const pill = 'text-xs font-semibold px-2 py-0.5 rounded-full'

function Mark({ at, flags, store, distance }: { at: string; flags: AttendanceFlag[]; store: string | null; distance: number | null }) {
  return (
    <>
      <span className="tabular-nums font-medium">{timeOf(at)}</span>
      {store && <span className="block text-xs text-stone-500">{store}{distance != null && ` · ${distance} m`}</span>}
      {flags.map((f) => <span key={f} className={`${pill} bg-amber-100 text-amber-800 mr-1`}>{FLAG_LABEL[f]}</span>)}
    </>
  )
}

export function AttendanceView() {
  const [filter, setFilter] = useState<AttendanceFilter>({ from: daysAgo(6), to: daysAgo(0), userId: '' })
  const [records, setRecords] = useState<AttendanceRecord[] | null>(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<AttendanceRecord | null>(null)
  const { from, to, userId } = filter

  // Everyone in the range; the person filter is applied here so the list of names stays complete.
  const load = useCallback(async () => {
    setRecords(null); setError('')
    try { setRecords(await attendanceApi.list({ from, to, userId: '' })) } catch { setError('No se pudo cargar la asistencia. Revisa las fechas.'); setRecords([]) }
  }, [from, to])
  useEffect(() => { load() }, [load])

  const people = useMemo(() => [...new Map((records ?? []).map((r) => [r.user_id, r.full_name || r.username])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [records])
  const shown = (records ?? []).filter((r) => !userId || r.user_id === userId)
  const now = Date.now()

  const download = async () => {
    setError('')
    try {
      const url = URL.createObjectURL(await attendanceApi.exportCsv(filter))
      const a = Object.assign(document.createElement('a'), { href: url, download: `asistencia_${from}_${to}.csv` })
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch { setError('No se pudo exportar') }
  }

  return (
    <div className="max-w-[1600px] mx-auto p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-stone-500">Desde<input type="date" value={from} max={to} onChange={(e) => e.target.value && setFilter({ ...filter, from: e.target.value })} className={`block ${field}`} /></label>
        <label className="text-xs text-stone-500">Hasta<input type="date" value={to} min={from} onChange={(e) => e.target.value && setFilter({ ...filter, to: e.target.value })} className={`block ${field}`} /></label>
        <label className="text-xs text-stone-500">Persona
          <select value={userId} onChange={(e) => setFilter({ ...filter, userId: e.target.value })} className={`block ${field}`}>
            <option value="">Todas</option>
            {people.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <button onClick={load} className={`${field} flex items-center gap-1.5`}><RefreshCw size={14} /> Actualizar</button>
        <button onClick={download} disabled={!shown.length} className={`${field} flex items-center gap-1.5 disabled:opacity-60`}><FileDown size={14} /> CSV</button>
      </div>
      {error && <p role="alert" className="text-rose-700">{error}</p>}

      {records === null ? <p className="text-stone-500">Cargando…</p> : shown.length === 0 ? <p className="text-stone-500">No hay registros en estas fechas.</p> : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-stone-500 border-b border-stone-200">
              <tr>{['Persona', 'Fecha', 'Entrada', 'Salida', 'Tiempo', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-b border-stone-100 last:border-0 align-top">
                  <td className="px-4 py-3"><span className="font-semibold">{r.full_name || r.username}</span><span className="block text-xs text-stone-500">{ROLE_LABEL[r.role as Role] ?? r.role}</span></td>
                  <td className="px-4 py-3 whitespace-nowrap">{dayOf(r.check_in_at)}</td>
                  <td className="px-4 py-3"><Mark at={r.check_in_at} flags={r.check_in_flags} store={r.check_in_store} distance={r.check_in_distance_m} /></td>
                  <td className="px-4 py-3">{r.check_out_at ? <Mark at={r.check_out_at} flags={r.check_out_flags} store={r.check_out_store} distance={r.check_out_distance_m} /> : <span className={`${pill} bg-emerald-100 text-emerald-800`}>Dentro</span>}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.check_out_at && duration(r.check_in_at, r.check_out_at)}
                    {isLongShift(r.check_in_at, r.check_out_at, now) && <span className={`block ${pill} bg-rose-100 text-rose-800`}>¿Olvidó salir?</span>}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {r.edited && <span className={`${pill} bg-stone-100 text-stone-600 mr-2`}>Corregido</span>}
                    <button onClick={() => setEditing(r)} aria-label="Corregir" title="Corregir" className="p-2 -m-1 rounded-lg hover:bg-stone-100"><Pencil size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <CorrectionModal record={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
    </div>
  )
}
