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
  position: string
  curp: string | null
  employee_number: number | null
  breaks: Break[]
  /** Server-computed; null while the shift is open. */
  break_minutes: number
  worked_minutes: number | null
  ordinary_minutes: number | null
  extra_minutes: number | null
  /** Admin list only. */
  incidents?: { type: IncidentType; note: string }[]
}

export interface Break { start_at: string; end_at: string | null }

export const INCIDENT_LABEL = {
  retardo: 'Retardo', falta: 'Falta', permiso: 'Permiso', incapacidad: 'Incapacidad', vacaciones: 'Vacaciones',
  olvido: 'Olvido de registro', falla_sistema: 'Falla del sistema', otro: 'Otro',
} as const
export type IncidentType = keyof typeof INCIDENT_LABEL

export interface Incident { id: number; user_id: string; full_name: string; day: string; type: IncidentType; note: string }
export interface Person { id: string; full_name: string; position: string }
export interface Employer { legal_name: string; rfc: string; registro_patronal: string }
export interface Worker { full_name: string; curp: string | null; position: string; employee_number: number | null }

export interface Position { lat: number | null; lng: number | null; accuracy_m: number | null }

export interface Correction { check_in_at: string; check_out_at: string | null; reason: string }

export interface AttendanceEdit {
  edited_at: string
  edited_by: string | null
  reason: string
  before: { check_in_at: string; check_out_at: string | null }
  after: { check_in_at: string; check_out_at: string | null }
}

export interface AttendanceFilter { from: string; to: string; userId: string; position: string; overtime: boolean; incidents: boolean }

export interface Store { id: number; name: string; lat: number; lng: number; radius_m: number }

/** What is sent when checking in or out. store_id = the location picked in the dropdown. */
export type Mark = Position & { store_id: number | null }
