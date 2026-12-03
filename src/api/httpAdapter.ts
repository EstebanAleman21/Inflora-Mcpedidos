import type { OrdersApi } from './ordersApi'
import type { Order } from '../types/order'

// Talks to the Python backend. Endpoint contract (see README):
//   GET    /orders                 -> Order[]
//   PATCH  /orders/:id             -> Order   (body: OrderPatch)
const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, { headers: { 'Content-Type': 'application/json' }, ...init })
  if (!res.ok) throw new Error(`API ${res.status}`)
  return res.json()
}

const patch = (id: string, body: unknown) =>
  req<Order>(`/orders/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) })

export const httpAdapter: OrdersApi = {
  listOrders: (opts) => req<Order[]>(opts?.sync ? '/orders?sync=true' : '/orders'),
  updateOrder: (id, p) => patch(id, p),
  backfill: async () => (await req<{ upserted: number }>('/orders/backfill?force=true', { method: 'POST' })).upserted,
  setStatus: (id, status) => patch(id, { board: { status } }),
  dismissOrder: (id) => patch(id, { board: { dismissed: true } }),
  restoreOrder: (id) => patch(id, { board: { dismissed: false } }),
}
