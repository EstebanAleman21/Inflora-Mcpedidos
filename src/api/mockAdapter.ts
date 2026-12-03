import type { Order, OrderPatch, BoardStatus } from '../types/order'
import type { OrdersApi } from './ordersApi'
import { applyBoardPatch } from '../lib/items'
import { randomIncomingOrder, seedOrders } from '../mocks/orders'

const KEY = 'inflora.orders.v5'
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms))

function load(): Order[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* ignore */ }
  const seeded = seedOrders()
  localStorage.setItem(KEY, JSON.stringify(seeded))
  return seeded
}
const save = (o: Order[]) => localStorage.setItem(KEY, JSON.stringify(o))

function mutate(id: string, fn: (o: Order) => Order): Order {
  const all = load()
  const i = all.findIndex((o) => o.id === id)
  if (i < 0) throw new Error('Pedido no encontrado')
  all[i] = fn(all[i])
  save(all)
  return all[i]
}

const touch = (o: Order, bp: OrderPatch['board']): Order => {
  const now = new Date().toISOString()
  const board = applyBoardPatch(o, bp)
  const history = board.status !== o.board.status ? [...o.board.history, { status: board.status, at: now }] : o.board.history
  return { ...o, board: { ...board, history, updated_at: now } }
}

export const mockAdapter: OrdersApi = {
  async listOrders() { await wait(); return load().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)) },
  async updateOrder(id, patch: OrderPatch) {
    await wait(120)
    return mutate(id, (o) => {
      const { board, ...rest } = patch
      return touch({ ...o, ...rest }, board ?? {})
    })
  },
  async backfill() { await wait(600); return load().length },
  async setStatus(id, status: BoardStatus) { await wait(120); return mutate(id, (o) => touch(o, { status })) },
  async dismissOrder(id) { await wait(80); return mutate(id, (o) => touch(o, { dismissed: true })) },
  async restoreOrder(id) { await wait(80); return mutate(id, (o) => touch(o, { dismissed: false })) },
  async simulateIncoming() {
    const all = load()
    const max = Math.max(...all.map((o) => parseInt(o.name.slice(1), 10)))
    const order = randomIncomingOrder(max + 1)
    save([order, ...all])
    return order
  },
}
