import type { AttendanceEdit, AttendanceFilter, AttendanceRecord, Correction, Employer, Incident, IncidentType, Mark, Person, Store, Worker } from '../types/attendance'
import { FLAG_LABEL, toInput } from '../lib/attendance'
import { ROLE_LABEL, ROLES, type User } from '../auth/types'
import { USE_MOCKS } from './ordersApi'
import { authFetch } from './authFetch'

export interface MyAttendance { open: AttendanceRecord | null; recent: AttendanceRecord[]; person?: Worker; employer?: Employer }
export interface NewIncident { type: IncidentType; note: string; user_id?: string; day?: string }

export interface AttendanceApi {
  stores(): Promise<Store[]>
  mine(user: User): Promise<MyAttendance>
  checkIn(user: User, pos: Mark): Promise<AttendanceRecord>
  checkOut(user: User, pos: Mark): Promise<AttendanceRecord>
  /** Admin. */
  list(filter: AttendanceFilter): Promise<AttendanceRecord[]>
  exportCsv(filter: AttendanceFilter): Promise<Blob>
  correct(id: string, change: Correction, editor: User): Promise<void>
  edits(id: string): Promise<AttendanceEdit[]>
  startBreak(user: User): Promise<void>
  endBreak(user: User): Promise<void>
  report(user: User, incident: NewIncident): Promise<void>
  /** Admin. */
  people(): Promise<Person[]>
  incidents(filter: AttendanceFilter): Promise<Incident[]>
  addManual(record: Correction & { user_id: string }, editor: User): Promise<void>
}

const query = ({ from, to, userId, position, overtime, incidents }: AttendanceFilter) =>
  new URLSearchParams({ from, to, ...(userId && { user_id: userId }), ...(position && { position }), ...(overtime && { overtime: 'true' }), ...(incidents && { incidents: 'true' }) }).toString()

const post = async <T,>(path: string, body: unknown): Promise<T> => (await authFetch(path, { method: 'POST', body: JSON.stringify(body) })).json()

const http: AttendanceApi = {
  stores: async () => (await authFetch('/attendance/stores')).json(),
  mine: async () => (await authFetch('/attendance/me')).json(),
  checkIn: (_, pos) => post('/attendance/check-in', pos),
  checkOut: (_, pos) => post('/attendance/check-out', pos),
  list: async (f) => (await authFetch(`/attendance?${query(f)}`)).json(),
  exportCsv: async (f) => (await authFetch(`/attendance/export.csv?${query(f)}`)).blob(),
  correct: async (id, change) => { await authFetch(`/attendance/${id}`, { method: 'PATCH', body: JSON.stringify(change) }) },
  edits: async (id) => (await authFetch(`/attendance/${id}/edits`)).json(),
  startBreak: async () => { await post('/attendance/break/start', {}) },
  endBreak: async () => { await post('/attendance/break/end', {}) },
  report: async (_, incident) => { await post('/attendance/incidents', incident) },
  people: async () => (await authFetch('/attendance/people')).json(),
  incidents: async (f) => (await authFetch(`/attendance/incidents?${query(f)}`)).json(),
  addManual: async (record) => { await post('/attendance/manual', record) },
}

// Demo mode: records in this browser only.
const KEY = 'inflora.mock.attendance'
export const mockRecords = {
  load: (): AttendanceRecord[] => JSON.parse(localStorage.getItem(KEY) ?? '[]'),
  save: (r: AttendanceRecord[]) => localStorage.setItem(KEY, JSON.stringify(r)),
}

const EDITS = 'inflora.mock.attendance.edits'
const loadEdits = (): (AttendanceEdit & { id: string })[] => JSON.parse(localStorage.getItem(EDITS) ?? '[]')
const INCIDENTS = 'inflora.mock.attendance.incidents'
const loadIncidents = (): Incident[] => JSON.parse(localStorage.getItem(INCIDENTS) ?? '[]')
const demoPeople = (): Person[] => ROLES.map((r) => ({ id: `demo-${r}`, full_name: `Demo ${r}`, position: ROLE_LABEL[r] }))

/** Demo only: daily 8 h rule. The real calculation is on the server. */
function withHours(r: AttendanceRecord): AttendanceRecord {
  const breaks = r.breaks ?? []
  const rest = Math.floor(breaks.reduce((sum, b) => sum + (b.end_at ? Date.parse(b.end_at) - Date.parse(b.start_at) : 0), 0) / 60000)
  const worked = r.check_out_at ? Math.max(0, Math.floor((Date.parse(r.check_out_at) - Date.parse(r.check_in_at)) / 60000) - rest) : null
  return { ...r, breaks, break_minutes: rest, worked_minutes: worked, ordinary_minutes: worked == null ? null : Math.min(worked, 480), extra_minutes: worked == null ? null : Math.max(0, worked - 480) }
}
const inDates = (f: AttendanceFilter, day: string, userId: string) => day >= f.from && day <= f.to && (!f.userId || userId === f.userId)
const inRange = (f: AttendanceFilter) => mockRecords.load().map(withHours).map((r) => ({
  ...r, incidents: loadIncidents().filter((i) => i.user_id === r.user_id && i.day === toInput(r.check_in_at).slice(0, 10)),
})).filter((r) => inDates(f, toInput(r.check_in_at).slice(0, 10), r.user_id) && (!f.position || r.position === f.position)
  && (!f.overtime || !!r.extra_minutes) && (!f.incidents || r.incidents.length > 0 || r.edited || r.check_in_flags.length + r.check_out_flags.length > 0))

function toggleBreak(user: User, start: boolean) {
  const all = mockRecords.load()
  const record = all.find((r) => r.user_id === user.id && !r.check_out_at)!
  const now = new Date().toISOString()
  record.breaks = start ? [...(record.breaks ?? []), { start_at: now, end_at: null }] : record.breaks.map((b) => ({ ...b, end_at: b.end_at ?? now }))
  mockRecords.save(all)
}

// Made-up coordinates for demo mode only; the real ones live in the database.
const DEMO_STORES: Store[] = [
  { id: 1, name: 'Inflora sucursal', lat: 25.66, lng: -100.37, radius_m: 150 },
  { id: 2, name: 'Chiltepec', lat: 25.65, lng: -100.39, radius_m: 150 },
]
const storeName = (id: number | null) => DEMO_STORES.find((s) => s.id === id)?.name ?? null

const mock: AttendanceApi = {
  async stores() { return DEMO_STORES },
  async mine(user) {
    const mine = mockRecords.load().filter((r) => r.user_id === user.id).map(withHours)
    return {
      open: mine.find((r) => !r.check_out_at) ?? null, recent: mine.slice(0, 10),
      person: { full_name: user.full_name, curp: 'DEMO000000XXXXXX00', position: ROLE_LABEL[user.role], employee_number: 0 },
      employer: { legal_name: 'Patrón de demostración', rfc: 'XAXX010101000', registro_patronal: 'DEMO' },
    }
  },
  async checkIn(user, pos) {
    const record: AttendanceRecord = {
      id: crypto.randomUUID(), user_id: user.id, username: user.username, full_name: user.full_name, role: user.role, edited: false,
      check_in_at: new Date().toISOString(), check_in_store: storeName(pos.store_id), check_in_distance_m: null, check_in_flags: pos.lat == null ? ['no_location'] : [],
      check_out_at: null, check_out_store: null, check_out_distance_m: null, check_out_flags: [],
      position: ROLE_LABEL[user.role], curp: null, employee_number: null, breaks: [], break_minutes: 0, worked_minutes: null, ordinary_minutes: null, extra_minutes: null,
    }
    mockRecords.save([record, ...mockRecords.load()])
    return record
  },
  async checkOut(user, pos) {
    const all = mockRecords.load()
    toggleBreak(user, false)
    all.splice(0, all.length, ...mockRecords.load())
    const record = all.find((r) => r.user_id === user.id && !r.check_out_at)!
    Object.assign(record, { check_out_at: new Date().toISOString(), check_out_store: storeName(pos.store_id), check_out_flags: pos.lat == null ? ['no_location'] : [] })
    mockRecords.save(all)
    return record
  },
  async list(f) { return inRange(f) },
  async exportCsv(f) {
    const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`
    const rows = [['Usuario', 'Entrada', 'Salida', 'Avisos'], ...inRange(f).map((r) => [r.username, toInput(r.check_in_at), r.check_out_at ? toInput(r.check_out_at) : '', [...r.check_in_flags, ...r.check_out_flags].map((x) => FLAG_LABEL[x]).join(' ')])]
    return new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv' })
  },
  async correct(id, { reason, ...times }, editor) {
    const all = mockRecords.load()
    const record = all.find((r) => r.id === id)!
    const before = { check_in_at: record.check_in_at, check_out_at: record.check_out_at }
    Object.assign(record, times, { edited: true })
    mockRecords.save(all)
    localStorage.setItem(EDITS, JSON.stringify([{ id, reason, before, after: times, edited_at: new Date().toISOString(), edited_by: editor.username }, ...loadEdits()]))
  },
  async edits(id) { return loadEdits().filter((e) => e.id === id) },
  async startBreak(user) { toggleBreak(user, true) },
  async endBreak(user) { toggleBreak(user, false) },
  async report(user, { type, note, user_id = user.id, day = toInput(new Date().toISOString()).slice(0, 10) }) {
    const full_name = demoPeople().find((p) => p.id === user_id)?.full_name ?? user_id
    localStorage.setItem(INCIDENTS, JSON.stringify([{ id: Date.now(), user_id, full_name, day, type, note }, ...loadIncidents()]))
  },
  async people() { return demoPeople() },
  async incidents(f) { return loadIncidents().filter((i) => inDates(f, i.day, i.user_id) && (!f.position || demoPeople().find((p) => p.id === i.user_id)?.position === f.position)) },
  async addManual({ user_id, check_in_at, check_out_at }) {
    const person = demoPeople().find((p) => p.id === user_id)!
    mockRecords.save([{
      id: crypto.randomUUID(), user_id, username: user_id, full_name: person.full_name, role: user_id.replace('demo-', ''), position: person.position, edited: true,
      check_in_at, check_out_at, check_in_store: null, check_in_distance_m: null, check_in_flags: [], check_out_store: null, check_out_distance_m: null, check_out_flags: [],
      curp: null, employee_number: null, breaks: [], break_minutes: 0, worked_minutes: null, ordinary_minutes: null, extra_minutes: null,
    }, ...mockRecords.load()])
  },
}

export const attendanceApi: AttendanceApi = USE_MOCKS ? mock : http
