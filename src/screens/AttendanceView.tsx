import { useCallback, useEffect, useMemo, useState } from 'react'
import { FileDown, Pencil, RefreshCw } from 'lucide-react'
import { attendanceApi } from '../api/attendanceApi'
import { ROLE_LABEL, type Role } from '../auth/types'
import { dayOf, FLAG_LABEL, hoursMinutes, isLongShift, timeOf, toInput } from '../lib/attendance'
import { CorrectionModal } from '../components/CorrectionModal'
import { AddEntryModal } from '../components/AddEntryModal'
import { INCIDENT_LABEL, type AttendanceFilter, type AttendanceFlag, type AttendanceRecord, type Incident, type Person } from '../types/attendance'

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
  const [filter, setFilter] = useState<AttendanceFilter>({ from: daysAgo(6), to: daysAgo(0), userId: '', position: '', overtime: false, incidents: false })
  const [records, setRecords] = useState<AttendanceRecord[] | null>(null)
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [adding, setAdding] = useState<'incident' | 'manual' | null>(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<AttendanceRecord | null>(null)
  const { from, to, userId } = filter

  // Filtering happens on the server so the CSV matches what is on screen.
  const load = useCallback(async () => {
    setRecords(null); setError('')
    try {
      const [list, reported] = await Promise.all([attendanceApi.list(filter), attendanceApi.incidents(filter)])
      setRecords(list); setIncidents(reported)
    } catch { setError('No se pudo cargar la asistencia. Revisa las fechas.'); setRecords([]); setIncidents([]) }
  }, [filter])
  useEffect(() => { load() }, [load])
  useEffect(() => { attendanceApi.people().then(setPeople).catch(() => setError('No se pudo cargar la lista de personas')) }, [])

  const positions = useMemo(() => [...new Set(people.map((p) => p.position))].sort(), [people])
  const shown = records ?? []
  // Absences and the like have no shift to sit next to.
  const loose = filter.overtime ? [] : incidents.filter((i) => !shown.some((r) => r.user_id === i.user_id && toInput(r.check_in_at).slice(0, 10) === i.day))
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
            {people.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
        </label>
        <label className="text-xs text-stone-500">Puesto
          <select value={filter.position} onChange={(e) => setFilter({ ...filter, position: e.target.value })} className={`block ${field}`}>
            <option value="">Todos</option>
            {positions.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label className={`${field} flex items-center gap-2`}><input type="checkbox" checked={filter.overtime} onChange={(e) => setFilter({ ...filter, overtime: e.target.checked })} /> Con horas extra</label>
        <label className={`${field} flex items-center gap-2`}><input type="checkbox" checked={filter.incidents} onChange={(e) => setFilter({ ...filter, incidents: e.target.checked })} /> Con incidencias</label>
        <button onClick={load} className={`${field} flex items-center gap-1.5`}><RefreshCw size={14} /> Actualizar</button>
        <button onClick={download} disabled={!shown.length && !loose.length} className={`${field} flex items-center gap-1.5 disabled:opacity-60`}><FileDown size={14} /> CSV</button>
        <button onClick={() => setAdding('incident')} className={field}>+ Incidencia</button>
        <button onClick={() => setAdding('manual')} className={field}>+ Registro manual</button>
      </div>
      {error && <p role="alert" className="text-rose-700">{error}</p>}

      {records === null ? <p className="text-stone-500">Cargando…</p> : shown.length === 0 ? <p className="text-stone-500">No hay registros con estos filtros.</p> : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-stone-500 border-b border-stone-200">
              <tr>{['Persona', 'Fecha', 'Entrada', 'Salida', 'Descanso', 'Ordinarias', 'Extra', 'Incidencias', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-b border-stone-100 last:border-0 align-top">
                  <td className="px-4 py-3"><span className="font-semibold">{r.full_name || r.username}</span><span className="block text-xs text-stone-500">{r.position || (ROLE_LABEL[r.role as Role] ?? r.role)}{r.employee_number != null && ` · #${r.employee_number}`}</span>{r.curp && <span className="block text-xs text-stone-400">{r.curp}</span>}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{dayOf(r.check_in_at)}</td>
                  <td className="px-4 py-3"><Mark at={r.check_in_at} flags={r.check_in_flags} store={r.check_in_store} distance={r.check_in_distance_m} /></td>
                  <td className="px-4 py-3">{r.check_out_at ? <Mark at={r.check_out_at} flags={r.check_out_flags} store={r.check_out_store} distance={r.check_out_distance_m} /> : <span className={`${pill} bg-emerald-100 text-emerald-800`}>Dentro</span>}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.breaks?.map((br) => <span key={br.start_at} className="block tabular-nums">{timeOf(br.start_at)}–{br.end_at ? timeOf(br.end_at) : '…'}</span>)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.ordinary_minutes != null && hoursMinutes(r.ordinary_minutes)}
                    {isLongShift(r.check_in_at, r.check_out_at, now) && <span className={`block ${pill} bg-rose-100 text-rose-800`}>¿Olvidó salir?</span>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{!!r.extra_minutes && <span className={`${pill} bg-violet-100 text-violet-800`}>{hoursMinutes(r.extra_minutes)}</span>}</td>
                  <td className="px-4 py-3">{r.incidents?.map((i, n) => <span key={n} className="block">{INCIDENT_LABEL[i.type]}{i.note && `: ${i.note}`}</span>)}</td>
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
      {loose.length > 0 && (
        <div className="rounded-2xl bg-white shadow-sm p-4 space-y-1 text-sm">
          <h3 className="font-semibold text-stone-500">Incidencias sin registro de jornada</h3>
          {loose.map((i) => <p key={i.id}><span className="font-medium">{i.full_name}</span> · {i.day} · {INCIDENT_LABEL[i.type]}{i.note && `: ${i.note}`}</p>)}
        </div>
      )}
      {adding && <AddEntryModal kind={adding} people={people} onClose={() => setAdding(null)} onSaved={() => { setAdding(null); load() }} />}
      {editing && <CorrectionModal record={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
    </div>
  )
}
