import type { OrdersApi } from './ordersApi'
import type { Order } from '../types/order'
import { authFetch } from './authFetch'

// Talks to the Python backend. Endpoint contract (see README):
//   GET    /orders                 -> Order[]
//   PATCH  /orders/:id             -> Order   (body: OrderPatch)
const req = async <T>(path: string, init?: RequestInit): Promise<T> => (await authFetch(path, init)).json()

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
