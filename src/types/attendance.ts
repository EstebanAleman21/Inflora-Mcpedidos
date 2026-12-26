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
