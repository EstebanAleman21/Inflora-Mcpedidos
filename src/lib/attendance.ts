import type { AttendanceFlag, Position } from '../types/attendance'

export const FLAG_LABEL: Record<AttendanceFlag, string> = {
  no_location: 'Sin ubicación',
  outside_store: 'Lejos de la tienda',
  low_accuracy: 'Ubicación imprecisa',
}

const TZ = 'America/Monterrey'
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-MX', { timeZone: TZ, ...o })
export const timeOf = (iso: string) => fmt({ hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
export const dayOf = (iso: string) => fmt({ weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso))

export function duration(from: string, to: string): string {
  const min = Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 60000))
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`
}

const NOWHERE: Position = { lat: null, lng: null, accuracy_m: null }

/** The device's position. Never fails: without permission or signal it returns nulls (the record is flagged). */
export function getPosition(): Promise<Position> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(NOWHERE)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude, accuracy_m: coords.accuracy }),
      () => resolve(NOWHERE),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  })
}
