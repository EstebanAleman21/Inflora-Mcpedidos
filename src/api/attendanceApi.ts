import type { AttendanceRecord, Mark, Store } from '../types/attendance'
import type { User } from '../auth/types'
import { USE_MOCKS } from './ordersApi'
import { authFetch } from './authFetch'

export interface MyAttendance { open: AttendanceRecord | null; recent: AttendanceRecord[] }

export interface AttendanceApi {
  stores(): Promise<Store[]>
  mine(user: User): Promise<MyAttendance>
  checkIn(user: User, pos: Mark): Promise<AttendanceRecord>
  checkOut(user: User, pos: Mark): Promise<AttendanceRecord>
}

const post = async <T,>(path: string, body: unknown): Promise<T> => (await authFetch(path, { method: 'POST', body: JSON.stringify(body) })).json()

const http: AttendanceApi = {
  stores: async () => (await authFetch('/attendance/stores')).json(),
  mine: async () => (await authFetch('/attendance/me')).json(),
  checkIn: (_, pos) => post('/attendance/check-in', pos),
  checkOut: (_, pos) => post('/attendance/check-out', pos),
}

// Demo mode: records in this browser only.
const KEY = 'inflora.mock.attendance'
export const mockRecords = {
  load: (): AttendanceRecord[] => JSON.parse(localStorage.getItem(KEY) ?? '[]'),
  save: (r: AttendanceRecord[]) => localStorage.setItem(KEY, JSON.stringify(r)),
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
}

export const attendanceApi: AttendanceApi = USE_MOCKS ? mock : http
