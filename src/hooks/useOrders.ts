import { useCallback, useEffect, useRef, useState } from 'react'
import type { Order, OrderPatch, BoardStatus } from '../types/order'
import { ordersApi } from '../api/ordersApi'
import { applyBoardPatch } from '../lib/items'

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const known = useRef<Set<string> | null>(null)
  const [incoming, setIncoming] = useState<Order | null>(null)
  // A poll that started before (or while) we saved something would bring back stale data and
  // make cards jump. We discard any poll result if a mutation started/is running meanwhile.
  const version = useRef(0)
  const inflight = useRef(0)

  const [refreshing, setRefreshing] = useState(false)

  const refresh = useCallback(async (sync = false) => {
    const v = version.current
    try {
      const list = await ordersApi.listOrders({ sync })
      if (v !== version.current || inflight.current > 0) return
      if (known.current) {
        const fresh = list.find((o) => !known.current!.has(o.id) && o.board.status === 'nuevo')
        if (fresh) setIncoming(fresh)
      }
      known.current = new Set(list.map((o) => o.id))
      setOrders(list)
      setError(null)
    } catch {
      setError('No se pudieron cargar los pedidos')
    } finally {
      setLoading(false)
    }
  }, [])

  // No background polling (saves Redis commands): load once on mount, then only when the
  // user hits the refresh button or reloads the page.
  useEffect(() => {
    refresh()
  }, [refresh])

  const track = async <T,>(fn: () => Promise<T>) => {
    version.current++
    inflight.current++
    try { return await fn() } finally { inflight.current--; version.current++ }
  }

  /** Optimistic: update UI first, then persist; roll back on failure. */
  const apply = useCallback(
    async (id: string, optimistic: (o: Order) => Order, call: () => Promise<Order>) => {
      let prev: Order[] = []
      setOrders((cur) => { prev = cur; return cur.map((o) => (o.id === id ? optimistic(o) : o)) })
      try {
        const saved = await track(call)
        setOrders((cur) => cur.map((o) => (o.id === id ? saved : o)))
      } catch {
        setOrders(prev)
        setError('No se pudo guardar el cambio')
      }
    },
    [],
  )

  const setStatus = (id: string, status: BoardStatus) =>
    apply(id, (o) => ({ ...o, board: applyBoardPatch(o, { status }) }), () => ordersApi.setStatus(id, status))
  const update = (id: string, raw: OrderPatch) => {
    const patch = Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== undefined)) as OrderPatch
    return apply(id, (o) => ({ ...o, ...patch, board: applyBoardPatch(o, patch.board) }) as Order, () => ordersApi.updateOrder(id, patch))
  }
  const dismiss = (id: string) =>
    apply(id, (o) => ({ ...o, board: { ...o.board, dismissed: true } }), () => ordersApi.dismissOrder(id))
  const restore = (id: string) =>
    apply(id, (o) => ({ ...o, board: { ...o.board, dismissed: false } }), () => ordersApi.restoreOrder(id))

  /** Refresh button: forces a Shopify sync on the backend, then reloads the list. */
  const refreshNow = async () => {
    setRefreshing(true)
    try {
      await refresh(true)
      return true
    } finally { setRefreshing(false) }
  }

  /** Full backend resync (settings modal), then reload the list. */
  const backfillAll = async () => {
    const n = await ordersApi.backfill()
    await refresh()
    return n
  }

  const simulate = async () => { await ordersApi.simulateIncoming?.(); await refresh() }

  return { orders, loading, error, refreshing, refreshNow, backfillAll, refresh, setStatus, update, dismiss, restore, simulate, incoming, clearIncoming: () => setIncoming(null) }
}
