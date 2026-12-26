import { useEffect, useState, type FormEvent } from 'react'
import { attendanceApi } from '../api/attendanceApi'
import { ApiError } from '../api/authFetch'
import { useSession } from '../auth/context'
import { dayOf, fromInput, timeOf, toInput } from '../lib/attendance'
import type { AttendanceEdit, AttendanceRecord } from '../types/attendance'
import { Modal } from './Modal'

const input = 'block w-full rounded-xl border border-stone-200 px-3 py-2'
const when = (iso: string | null) => (iso ? `${dayOf(iso)} ${timeOf(iso)}` : 'sin salida')

/** Admin fixes a record's times. A reason is required and the old values are kept. */
export function CorrectionModal({ record, onClose, onSaved }: { record: AttendanceRecord; onClose: () => void; onSaved: () => void }) {
  const { user } = useSession()!
  const [checkIn, setCheckIn] = useState(toInput(record.check_in_at))
  const [checkOut, setCheckOut] = useState(record.check_out_at ? toInput(record.check_out_at) : '')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState<AttendanceEdit[]>([])

  useEffect(() => { if (record.edited) attendanceApi.edits(record.id).then(setHistory).catch(() => setError('No se pudo cargar el historial')) }, [record])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    // An untouched field keeps its exact time (the input has no seconds).
    const keep = (value: string, original: string | null) => (original && value === toInput(original) ? original : fromInput(value))
    try {
      await attendanceApi.correct(record.id, { check_in_at: keep(checkIn, record.check_in_at), check_out_at: checkOut ? keep(checkOut, record.check_out_at) : null, reason: reason.trim() }, user)
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError && err.status === 422 ? 'Revisa las horas: la salida va después de la entrada y ninguna puede ser futura.'
        : err instanceof ApiError && err.status === 409 ? 'Esta persona ya tiene otro registro abierto.' : 'No se pudo guardar')
      setBusy(false)
    }
  }

  return (
    <Modal title={`Corregir · ${record.full_name || record.username}`} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <label className="block text-sm text-stone-600">Entrada (hora de Monterrey)<input type="datetime-local" required value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className={input} /></label>
        <label className="block text-sm text-stone-600">Salida (vacío = sigue dentro)<input type="datetime-local" value={checkOut} min={checkIn} onChange={(e) => setCheckOut(e.target.value)} className={input} /></label>
        <label className="block text-sm text-stone-600">Motivo<input required maxLength={500} pattern=".*\S.*" value={reason} onChange={(e) => setReason(e.target.value)} className={input} /></label>
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        <button disabled={busy} className="w-full py-2.5 rounded-xl bg-brand-700 text-white font-medium disabled:opacity-60">{busy ? 'Guardando…' : 'Guardar corrección'}</button>
      </form>
      {history.length > 0 && (
        <div className="mt-4 space-y-2 text-sm">
          <h3 className="font-semibold text-stone-500">Correcciones anteriores</h3>
          {history.map((h) => (
            <p key={h.edited_at} className="rounded-xl bg-stone-50 p-3">
              <span className="font-medium">{h.edited_by}</span> · {when(h.edited_at)} · {h.reason}
              <span className="block text-stone-500">Antes: {when(h.before.check_in_at)} → {when(h.before.check_out_at)}</span>
            </p>
          ))}
        </div>
      )}
    </Modal>
  )
}
