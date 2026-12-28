import { useState, type FormEvent } from 'react'
import { attendanceApi } from '../api/attendanceApi'
import { ApiError } from '../api/authFetch'
import { useSession } from '../auth/context'
import { fromInput, toInput } from '../lib/attendance'
import { INCIDENT_LABEL, type IncidentType, type Person } from '../types/attendance'
import { Modal } from './Modal'

const input = 'block w-full rounded-xl border border-stone-200 bg-white px-3 py-2'

/** Admin adds an incident (absence, leave…) or a shift that could not be recorded at the time. */
export function AddEntryModal({ kind, people, onClose, onSaved }: { kind: 'incident' | 'manual'; people: Person[]; onClose: () => void; onSaved: () => void }) {
  const { user } = useSession()!
  const now = toInput(new Date().toISOString())
  const [userId, setUserId] = useState('')
  const [day, setDay] = useState(now.slice(0, 10))
  const [type, setType] = useState<IncidentType>('falta')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const manual = kind === 'manual'

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      if (manual) await attendanceApi.addManual({ user_id: userId, check_in_at: fromInput(checkIn), check_out_at: checkOut ? fromInput(checkOut) : null, reason: text.trim() }, user)
      else await attendanceApi.report(user, { user_id: userId, day, type, note: text.trim() })
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError && err.status === 422 ? 'Revisa las horas.' : err instanceof ApiError && err.status === 409 ? 'Esta persona ya tiene un registro abierto.' : 'No se pudo guardar')
      setBusy(false)
    }
  }

  return (
    <Modal title={manual ? 'Registro manual' : 'Agregar incidencia'} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <label className="block text-sm text-stone-600">Persona
          <select required value={userId} onChange={(e) => setUserId(e.target.value)} className={input}>
            <option value="">Elegir…</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.full_name} · {p.position}</option>)}
          </select>
        </label>
        {manual ? (
          <>
            <label className="block text-sm text-stone-600">Entrada<input type="datetime-local" required value={checkIn} max={now} onChange={(e) => setCheckIn(e.target.value)} className={input} /></label>
            <label className="block text-sm text-stone-600">Salida<input type="datetime-local" value={checkOut} min={checkIn} max={now} onChange={(e) => setCheckOut(e.target.value)} className={input} /></label>
          </>
        ) : (
          <>
            <label className="block text-sm text-stone-600">Fecha<input type="date" required value={day} onChange={(e) => setDay(e.target.value)} className={input} /></label>
            <label className="block text-sm text-stone-600">Tipo
              <select value={type} onChange={(e) => setType(e.target.value as IncidentType)} className={input}>
                {Object.entries(INCIDENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </>
        )}
        <label className="block text-sm text-stone-600">{manual ? 'Motivo' : 'Detalle'}<input required={manual} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} className={input} /></label>
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        <button disabled={busy} className="w-full py-2.5 rounded-xl bg-brand-700 text-white font-medium disabled:opacity-60">Guardar</button>
      </form>
    </Modal>
  )
}
