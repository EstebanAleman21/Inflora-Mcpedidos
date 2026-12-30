export type AttendanceFlag = 'no_location' | 'outside_store' | 'low_accuracy'

export interface AttendanceRecord {
  id: string
  user_id: string
  username: string
  full_name: string
  role: string
  check_in_at: string
  check_in_store: string | null
  check_in_distance_m: number | null
  check_in_flags: AttendanceFlag[]
  check_out_at: string | null
  check_out_store: string | null
  check_out_distance_m: number | null
  check_out_flags: AttendanceFlag[]
  edited: boolean
}

export interface Position { lat: number | null; lng: number | null; accuracy_m: number | null }

export interface Correction { check_in_at: string; check_out_at: string | null; reason: string }

export interface AttendanceEdit {
  edited_at: string
  edited_by: string | null
  reason: string
  before: { check_in_at: string; check_out_at: string | null }
  after: { check_in_at: string; check_out_at: string | null }
}

export interface AttendanceFilter { from: string; to: string; userId: string }

export interface Store { id: number; name: string; lat: number; lng: number; radius_m: number }

/** What is sent when checking in or out. store_id = the location picked in the dropdown. */
export type Mark = Position & { store_id: number | null }
