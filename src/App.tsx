import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Toaster, toast } from 'sonner'
import type { Order } from './types/order'
import { useOrders } from './hooks/useOrders'
import { useNow } from './hooks/useNow'
import { USE_MOCKS } from './api/ordersApi'
import { nextStatus, STATUS_META } from './lib/status'
import { getDeliveryInfo } from './lib/delivery'
import { toISODate } from './lib/format'
import { Header, type DateFilter } from './components/Header'
import { StatusTabs, type TabKey } from './components/StatusTabs'
import { OrderGrid } from './components/OrderGrid'
import { OrderDetail } from './components/OrderDetail'
import { EditOrderModal } from './components/EditOrderModal'
import { RouteModal } from './components/RouteModal'
import { RouteFilter, type RouteFilterValue } from './components/RouteFilter'
import { getRoute, withRouteTag } from './lib/routes'
import { byManualOrder, computeReorder } from './lib/dnd'

export default function App() {
  const { orders, loading, error, setStatus, update, dismiss, restore, setSortKeys, simulate, incoming, clearIncoming } = useOrders()
  const now = useNow()
  const [tab, setTab] = useState<TabKey>('todos')
  const [query, setQuery] = useState('')
  const [date, setDate] = useState<DateFilter>('hoy')
  const [detailId, setDetailId] = useState<string | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [routeId, setRouteId] = useState<string | null>(null)
  const [routeFilter, setRouteFilter] = useState<RouteFilterValue>('todas')

  useEffect(() => { if (error) toast.error(error) }, [error])
  useEffect(() => {
    if (incoming) { toast(`🌸 Nuevo pedido ${incoming.name}`, { description: incoming.shipping_address.name }); clearIncoming() }
  }, [incoming, clearIncoming])

  const dateKey = date === 'hoy' ? toISODate(new Date(now)) : date === 'manana' ? toISODate(new Date(now + 864e5)) : date

  // Search + date filter (route chips count from this list).
  const searched = useMemo(() => {
    const q = query.trim().toLowerCase()
    return orders.filter((o) => {
      if (date !== 'todas' && getDeliveryInfo(o).date !== dateKey) return false
      if (!q) return true
      const hay = `${o.name} ${o.customer.first_name} ${o.customer.last_name} ${o.shipping_address.name} ${o.shipping_address.city}`.toLowerCase()
      return hay.includes(q)
    })
  }, [orders, query, date, dateKey])

  const routeStats = useMemo(() => {
    const counts: Record<number, number> = {}
    let none = 0
    for (const o of searched) {
      if (o.board.dismissed) continue
      const r = getRoute(o)
      if (r == null) none++
      else counts[r] = (counts[r] ?? 0) + 1
    }
    return { counts, none, routes: Object.keys(counts).map(Number).sort((a, b) => a - b) }
  }, [searched])

  // Applies to every tab, so tab counts stay consistent.
  const base = useMemo(
    () => searched.filter((o) => (routeFilter === 'todas' ? true : routeFilter === 'sin' ? getRoute(o) == null : getRoute(o) === routeFilter)),
    [searched, routeFilter],
  )

  const counts = useMemo(() => {
    const c: Record<TabKey, number> = { todos: 0, nuevo: 0, preparando: 0, listo: 0, en_camino: 0, entregado: 0, cancelado: 0, descartados: 0 }
    for (const o of base) {
      if (o.board.dismissed) c.descartados++
      else { c.todos++; c[o.board.status]++ }
    }
    return c
  }, [base])

  const visible = useMemo(() => {
    const list = base.filter((o) => (tab === 'descartados' ? o.board.dismissed : !o.board.dismissed && (tab === 'todos' || o.board.status === tab)))
    // Manual order only (drag & drop). Un-positioned orders keep the backend's order, on top.
    return [...list].sort(byManualOrder)
  }, [base, tab])

  const detail = orders.find((o) => o.id === detailId) ?? null
  const editing = orders.find((o) => o.id === editId) ?? null
  const routing = orders.find((o) => o.id === routeId) ?? null

  const advance = (o: Order) => {
    const n = nextStatus(o.board.status)
    if (!n) return
    setStatus(o.id, n)
    toast.success(`${o.name} → ${STATUS_META[n].label}`)
  }
  const reorder = (dragId: string, targetId: string, before: boolean) => {
    if (dragId === targetId) return
    const keys = computeReorder(visible, dragId, targetId, before)
    if (Object.keys(keys).length) setSortKeys(keys)
  }
  const doDismiss = (o: Order) => {
    dismiss(o.id)
    toast(`${o.name} descartado`, { action: { label: 'Deshacer', onClick: () => restore(o.id) } })
  }

  return (
    <div className="max-w-[1600px] mx-auto p-4 sm:p-6 space-y-5">
      <Header now={now} query={query} onQuery={setQuery} date={date} onDate={setDate} onSimulate={simulate} canSimulate={USE_MOCKS} />
      <StatusTabs active={tab} counts={counts} onChange={setTab} />
      <RouteFilter value={routeFilter} routes={routeStats.routes} counts={routeStats.counts} noneCount={routeStats.none} onChange={setRouteFilter} />
      <OrderGrid
        orders={visible} loading={loading} now={now}
        emptyTitle={tab === 'descartados' ? 'No hay pedidos descartados' : 'No hay pedidos aquí'}
        handlers={{ open: (o) => setDetailId(o.id), edit: (o) => setEditId(o.id), route: (o) => setRouteId(o.id), advance, dismiss: doDismiss, restore: (o) => restore(o.id), reorder }}
      />
      <AnimatePresence>
        {detail && !editing && <OrderDetail key="detail" order={detail} onClose={() => setDetailId(null)} onEdit={() => setEditId(detail.id)} onAdvance={() => advance(detail)} />}
        {routing && (
          <RouteModal key="route" order={routing} onClose={() => setRouteId(null)}
            onPick={(r) => { update(routing.id, { tags: withRouteTag(routing.tags, r) }); setRouteId(null); toast.success(r == null ? `${routing.name} sin ruta` : `${routing.name} → Ruta ${r}`) }} />
        )}
        {editing && (
          <EditOrderModal key="edit" order={editing} onClose={() => setEditId(null)}
            onSave={(patch) => { update(editing.id, patch); setEditId(null); toast.success(`${editing.name} actualizado`) }} />
        )}
      </AnimatePresence>
      <Toaster position="bottom-right" richColors />
    </div>
  )
}
