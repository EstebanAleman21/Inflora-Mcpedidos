import type { Order, OrderPatch, BoardStatus } from '../types/order'
import { mockAdapter } from './mockAdapter'
import { httpAdapter } from './httpAdapter'

export interface OrdersApi {
  /** sync=true asks the backend to pull fresh data from Shopify first (Refresh button). */
  listOrders(opts?: { sync?: boolean }): Promise<Order[]>
  updateOrder(id: string, patch: OrderPatch): Promise<Order>
  setStatus(id: string, status: BoardStatus): Promise<Order>
  dismissOrder(id: string): Promise<Order>
  restoreOrder(id: string): Promise<Order>
  /** Full Shopify -> Redis resync (POST /orders/backfill?force=true). Returns how many orders were upserted. */
  backfill(): Promise<number>
  /** Mock only: simulate a Shopify order arriving. */
  simulateIncoming?(): Promise<Order>
}

export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== 'false'
export const ordersApi: OrdersApi = USE_MOCKS ? mockAdapter : httpAdapter
