import { useState, type FormEvent } from 'react'
import { INCIDENT_LABEL, type IncidentType } from '../types/attendance'

const input = 'block w-full rounded-xl border border-stone-200 bg-white px-3 py-2'

/** Worker reports something about today. Incidents cannot be edited or deleted afterwards. */
export function IncidentForm({ onSubmit }: { onSubmit: (i: { type: IncidentType; note: string }) => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<IncidentType>('retardo')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const send = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    try { await onSubmit({ type, note: note.trim() }); setOpen(false); setNote('') } catch { setError('No se pudo guardar') } finally { setBusy(false) }
  }

  if (!open) return <button onClick={() => setOpen(true)} className="w-full py-3 rounded-xl bg-white font-medium">Reportar incidencia</button>
  return (
    <form onSubmit={send} className="rounded-2xl bg-white shadow-sm p-4 space-y-3">
      <label className="block text-sm text-stone-600">Incidencia de hoy
        <select value={type} onChange={(e) => setType(e.target.value as IncidentType)} className={input}>
          {Object.entries(INCIDENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="block text-sm text-stone-600">Detalle<input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className={input} /></label>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="flex-1 py-2.5 rounded-xl bg-stone-100 font-medium">Cancelar</button>
        <button disabled={busy} className="flex-1 py-2.5 rounded-xl bg-brand-700 text-white font-medium disabled:opacity-60">Guardar</button>
      </div>
    </form>
  )
}
