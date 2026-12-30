import type { Dashboard, DashboardFilter } from '../types/dashboard'
import { authFetch } from './authFetch'
import { USE_MOCKS } from './config'

export interface DashboardApi {
  /** Copies new Shopify and promo data. complete=false means call again. */
  sync(): Promise<{ complete: boolean; errors: string[] }>
  get(filter: DashboardFilter): Promise<Dashboard>
  exportCsv(filter: DashboardFilter): Promise<Blob>
}

const query = (f: DashboardFilter) => new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString()

const http: DashboardApi = {
  sync: async () => (await authFetch('/dashboard/sync', { method: 'POST' })).json(),
  get: async (f) => (await authFetch(`/dashboard?${query(f)}`)).json(),
  exportCsv: async (f) => (await authFetch(`/dashboard/export.csv?${query(f)}`)).blob(),
}

// Demo mode: made-up numbers.
const ranked = (...rows: [string, number][]) => rows.map(([label, value]) => ({ label, value }))

function demo({ from, to }: DashboardFilter): Dashboard {
  const days: string[] = []
  for (let t = Date.parse(from); t <= Date.parse(to) && days.length < 92; t += 864e5) days.push(new Date(t).toISOString().slice(0, 10))
  return {
    totals: { revenue: 186400, orders: 142, average: 1313, pending: 3, cancelled: 2 },
    previous: { revenue: 166400, orders: 130, average: 1280, pending: 1, cancelled: 4 },
    by_day: days.map((day, i) => ({ day, revenue: 6000 + ((i * 37) % 11) * 900, orders: 4 + ((i * 37) % 11) })),
    by_occasion: ranked(['Cumpleaños', 68200], ['Aniversario', 42100], ['Sin etiqueta', 30300], ['Condolencias', 21000]),
    products: ranked(['Ramo de rosas', 38], ['Orquídea', 24], ['Girasoles', 17], ['Caja premium', 11]),
    zones: ranked(['San Pedro', 71], ['Monterrey', 39], ['San Nicolás', 14], ['Guadalupe', 12]),
    customers: { new: 88, returning: 54 },
    options: { occasions: ['Aniversario', 'Condolencias', 'Cumpleaños', 'Sin etiqueta'], zones: ['Guadalupe', 'Monterrey', 'San Nicolás', 'San Pedro'] },
    history_from: from, synced_at: new Date().toISOString(), errors: [],
    promo: {
      sent: 200, delivered: 184, read: 122, failed: 6, orders: 18, revenue: 23400,
      templates: [
        { template: 'cumpleanos_a', sent: 80, delivered: 75, read: 51, failed: 2, orders: 9, revenue: 11200 },
        { template: 'cumpleanos_b', sent: 72, delivered: 66, read: 40, failed: 3, orders: 5, revenue: 5900 },
        { template: 'aniversario', sent: 48, delivered: 43, read: 31, failed: 1, orders: 4, revenue: 6300 },
      ],
    },
    audience: { opted_in: 240, opted_out: 46, scheduled_weeks: [34, 43, 30, 22] },
    operation: {
      delivered: 130, on_time: 121, today_without_route: 2, next_7_days: 46, pending_payment: 3,
      stages: [{ from: 'nuevo', to: 'preparando', minutes: 126 }, { from: 'preparando', to: 'listo', minutes: 48 }, { from: 'listo', to: 'en_camino', minutes: 78 }, { from: 'en_camino', to: 'entregado', minutes: 52 }],
    },
    team: { on_shift: 6, people: 9, week_minutes: 12720, extra_minutes: 180 },
  }
}

const mock: DashboardApi = {
  async sync() { return { complete: true, errors: [] } },
  async get(f) { return demo(f) },
  async exportCsv(f) { return new Blob(['\ufeffFecha,Ventas\n' + demo(f).by_day.map((d) => `${d.day},${d.revenue}`).join('\n')], { type: 'text/csv' }) },
}

export const dashboardApi: DashboardApi = USE_MOCKS ? mock : http
