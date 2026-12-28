export interface Totals { revenue: number; orders: number; average: number; pending: number; cancelled: number }
export interface Ranked { label: string; value: number }
export interface Funnel { sent: number; delivered: number; read: number; failed: number; orders: number; revenue: number }

export interface Dashboard {
  totals: Totals
  /** null when there is not enough history to compare with. */
  previous: Totals | null
  by_day: { day: string; revenue: number; orders?: number }[]
  by_occasion: Ranked[]
  products: Ranked[]
  zones: Ranked[]
  customers: { new: number; returning: number }
  options: { occasions: string[]; zones: string[] }
  history_from: string | null
  synced_at: string | null
  /** Each section is null when its source failed. */
  promo: (Funnel & { templates: (Funnel & { template: string })[] }) | null
  audience: { opted_in: number; opted_out: number; scheduled_weeks: number[] } | null
  operation: {
    delivered: number; on_time: number; today_without_route: number; next_7_days: number; pending_payment: number
    stages: { from: string; to: string; minutes: number | null }[]
  } | null
  team: { on_shift: number; people: number; week_minutes: number; extra_minutes: number } | null
  errors: string[]
}

export interface DashboardFilter { from: string; to: string; occasion: string; zone: string; payment: '' | 'paid' | 'pending' | 'refunded' }
