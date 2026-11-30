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
import { StatusTabs, DRAG_TYPE, type TabKey } from './components/StatusTabs'
import { OrderGrid } from './components/OrderGrid'
import { OrderDetail } from './components/OrderDetail'
import { EditOrderModal } from './components/EditOrderModal'
import { RouteModal } from './components/RouteModal'
import { RouteFilter, type RouteFilterValue } from './components/RouteFilter'
import { getRoute, withRouteTag, ROUTE_CHOICES } from './lib/routes'

export default function App() {
  const { orders, loading, error, setStatus, update, dismiss, restore, simulate, incoming, clearIncoming } = useOrders()
  const now = useNow()
  const [tab, setTab] = useState<TabKey>('todos')
  const [query, setQuery] = useState('')
  const [date, setDate] = useState<DateFilter>('hoy')
  const [detailId, setDetailId] = useState<string | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [routeId, setRouteId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [routeFilter, setRouteFilter] = useState<RouteFilterValue>('todas')

  useEffect(() => { if (error) toast.error(error) }, [error])
  // While a card is being dragged, reveal every route as a drop target.
  useEffect(() => {
    const start = (e: DragEvent) => setDragging(!!e.dataTransfer?.types.includes(DRAG_TYPE))
    const end = () => setDragging(false)
    document.addEventListener('dragstart', start)
    document.addEventListener('dragend', end)
    document.addEventListener('drop', end)
    return () => { document.removeEventListener('dragstart', start); document.removeEventListener('dragend', end); document.removeEventListener('drop', end) }
  }, [])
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
    // Newest orders first.
    return [...list].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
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
  const dropOnTab = (key: TabKey, id: string) => {
    const o = orders.find((x) => x.id === id)
    if (!o || key === 'todos') return
    if (key === 'descartados') { if (!o.board.dismissed) doDismiss(o); return }
    if (o.board.dismissed) restore(o.id)
    if (o.board.status !== key) { setStatus(o.id, key); toast.success(`${o.name} → ${STATUS_META[key].label}`) }
  }
  const dropOnRoute = (route: number | null, id: string) => {
    const o = orders.find((x) => x.id === id)
    if (!o || getRoute(o) === route) return
    update(o.id, { tags: withRouteTag(o.tags, route) })
    toast.success(route == null ? `${o.name} sin ruta` : `${o.name} → Ruta ${route}`)
  }
  const doDismiss = (o: Order) => {
    dismiss(o.id)
    toast(`${o.name} descartado`, { action: { label: 'Deshacer', onClick: () => restore(o.id) } })
  }

  return (
    <div className="max-w-[1600px] mx-auto p-4 sm:p-6 space-y-5">
      <Header now={now} query={query} onQuery={setQuery} date={date} onDate={setDate} onSimulate={simulate} canSimulate={USE_MOCKS} />
      <StatusTabs active={tab} counts={counts} onChange={setTab} onDropOrder={dropOnTab} />
      <RouteFilter value={routeFilter} routes={dragging ? Array.from(new Set([...ROUTE_CHOICES, ...routeStats.routes])).sort((a, b) => a - b) : routeStats.routes} counts={routeStats.counts} noneCount={routeStats.none} onChange={setRouteFilter} onDropOrder={dropOnRoute} />
      <OrderGrid
        orders={visible} loading={loading} now={now}
        emptyTitle={tab === 'descartados' ? 'No hay pedidos descartados' : 'No hay pedidos aquí'}
        handlers={{ open: (o) => setDetailId(o.id), edit: (o) => setEditId(o.id), route: (o) => setRouteId(o.id), advance, dismiss: doDismiss, restore: (o) => restore(o.id) }}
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
