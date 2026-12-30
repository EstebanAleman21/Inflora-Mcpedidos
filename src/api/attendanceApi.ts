import type { AttendanceEdit, AttendanceFilter, AttendanceRecord, Correction, Mark, Store } from '../types/attendance'
import { FLAG_LABEL, toInput } from '../lib/attendance'
import type { User } from '../auth/types'
import { USE_MOCKS } from './ordersApi'
import { authFetch } from './authFetch'

export interface MyAttendance { open: AttendanceRecord | null; recent: AttendanceRecord[] }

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
}

const query = ({ from, to, userId }: AttendanceFilter) => new URLSearchParams({ from, to, ...(userId && { user_id: userId }) }).toString()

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
}

// Demo mode: records in this browser only.
const KEY = 'inflora.mock.attendance'
export const mockRecords = {
  load: (): AttendanceRecord[] => JSON.parse(localStorage.getItem(KEY) ?? '[]'),
  save: (r: AttendanceRecord[]) => localStorage.setItem(KEY, JSON.stringify(r)),
}

const EDITS = 'inflora.mock.attendance.edits'
const loadEdits = (): (AttendanceEdit & { id: string })[] => JSON.parse(localStorage.getItem(EDITS) ?? '[]')
const inRange = (f: AttendanceFilter) => mockRecords.load().filter((r) => {
  const day = toInput(r.check_in_at).slice(0, 10)
  return day >= f.from && day <= f.to && (!f.userId || r.user_id === f.userId)
})

// Made-up coordinates for demo mode only; the real ones live in the database.
const DEMO_STORES: Store[] = [
  { id: 1, name: 'Inflora sucursal', lat: 25.66, lng: -100.37, radius_m: 150 },
  { id: 2, name: 'Chiltepec', lat: 25.65, lng: -100.39, radius_m: 150 },
]
const storeName = (id: number | null) => DEMO_STORES.find((s) => s.id === id)?.name ?? null

const mock: AttendanceApi = {
  async stores() { return DEMO_STORES },
  async mine(user) {
    const mine = mockRecords.load().filter((r) => r.user_id === user.id)
    return { open: mine.find((r) => !r.check_out_at) ?? null, recent: mine.slice(0, 10) }
  },
  async checkIn(user, pos) {
    const record: AttendanceRecord = {
      id: crypto.randomUUID(), user_id: user.id, username: user.username, full_name: user.full_name, role: user.role, edited: false,
      check_in_at: new Date().toISOString(), check_in_store: storeName(pos.store_id), check_in_distance_m: null, check_in_flags: pos.lat == null ? ['no_location'] : [],
      check_out_at: null, check_out_store: null, check_out_distance_m: null, check_out_flags: [],
    }
    mockRecords.save([record, ...mockRecords.load()])
    return record
  },
  async checkOut(user, pos) {
    const all = mockRecords.load()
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
}

export const attendanceApi: AttendanceApi = USE_MOCKS ? mock : http
