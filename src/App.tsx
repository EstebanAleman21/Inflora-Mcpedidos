import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Toaster, toast } from 'sonner'
import type { LineItem, Order } from './types/order'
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
import { LineView } from './components/LineView'
import { LineScreen } from './components/LineScreen'
import { useLineSettings } from './hooks/useLineSettings'
import { isMulti, itemStatus, lineEntries, lineKey, linePosPatch, type LineEntry } from './lib/items'
import { STATUS_FLOW } from './lib/status'
import { SettingsModal } from './components/SettingsModal'
import { RouteModal } from './components/RouteModal'
import { RouteFilter, type RouteFilterValue } from './components/RouteFilter'
import { getRoute, withRouteTag, routeLabel, type Route } from './lib/routes'

import { exportOrdersPdf } from './lib/exportPdf'
import { PrintPickerModal } from './components/PrintPickerModal'
import { PrintCardsFlow, type CardJob } from './components/PrintCardsFlow'
import { isCardPrinted, sortForPrinting } from './lib/cards'

const STATUS_TAB_LABEL: Record<string, string> = { todos: 'Todos', descartados: 'Descartados', fila: 'Fila', ...Object.fromEntries(Object.entries(STATUS_META).map(([k, v]) => [k, v.label])) }

export default function App() {
  const { orders, loading, error, refreshing, refreshNow, backfillAll, setStatus, update, dismiss, restore, simulate, incoming, clearIncoming } = useOrders()
  const now = useNow()
  const [tab, setTab] = useState<TabKey>('todos')
  const [query, setQuery] = useState('')
  const [date, setDate] = useState<DateFilter>('hoy')
  const [detailId, setDetailId] = useState<string | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [lineSettings, setLineSettings] = useLineSettings()
  const [fullscreen, setFullscreen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [routeId, setRouteId] = useState<string | null>(null)
  const [routeFilter, setRouteFilter] = useState<RouteFilterValue>('todas')
  const [pickingCards, setPickingCards] = useState(false)
  const [cardJobs, setCardJobs] = useState<CardJob[] | null>(null)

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
    const counts: Record<string, number> = {}
    let none = 0
    for (const o of searched) {
      if (o.board.dismissed) continue
      const r = getRoute(o)
      if (r == null) none++
      else counts[r] = (counts[r] ?? 0) + 1
    }
    return { counts, none, routes: Object.keys(counts).map((k): Route => (k === 'pickup' ? 'pickup' : Number(k))).sort((a, b) => (a === 'pickup' ? 1 : b === 'pickup' ? -1 : a - b)) }
  }, [searched])

  // Applies to every tab, so tab counts stay consistent.
  const base = useMemo(
    () => searched.filter((o) => (routeFilter === 'todas' ? true : routeFilter === 'sin' ? getRoute(o) == null : getRoute(o) === routeFilter)),
    [searched, routeFilter],
  )

  const counts = useMemo(() => {
    const c: Record<TabKey, number> = { todos: 0, fila: 0, nuevo: 0, preparando: 0, listo: 0, en_camino: 0, entregado: 0, cancelado: 0, descartados: 0 }
    for (const o of base) {
      if (o.board.dismissed) c.descartados++
      else { c.todos++; c[o.board.status]++ }
    }
    c.fila = lineEntries(orders).length
    return c
  }, [base, orders])

  const visible = useMemo(() => {
    const list = base.filter((o) => (tab === 'descartados' ? o.board.dismissed : !o.board.dismissed && (tab === 'todos' || o.board.status === tab)))
    // Newest orders first.
    return [...list].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
  }, [base, tab])

  const detail = orders.find((o) => o.id === detailId) ?? null
  const editing = orders.find((o) => o.id === editId) ?? null
  const routing = orders.find((o) => o.id === routeId) ?? null

  /** Advance one product of a multi-item order (li), the whole order (multi, no li: only items that are behind), or a single-product order. */
  const advance = (o: Order, li?: LineItem) => {
    if (isMulti(o) && li) {
      const n = nextStatus(itemStatus(o, li))
      if (!n) return
      update(o.id, { board: { items: { [li.id]: { status: n } } } })
      toast.success(`${o.name} · ${li.title} → ${STATUS_META[n].label}`)
    } else if (isMulti(o)) {
      const n = nextStatus(o.board.status)
      if (!n) return
      const items = Object.fromEntries(o.line_items.filter((l) => STATUS_FLOW.indexOf(itemStatus(o, l)) < STATUS_FLOW.indexOf(n)).map((l) => [l.id, { status: n }]))
      update(o.id, { board: { items } })
      toast.success(`${o.name} → ${STATUS_META[n].label}`)
    } else {
      const n = nextStatus(o.board.status)
      if (!n) return
      setStatus(o.id, n)
      toast.success(`${o.name} → ${STATUS_META[n].label}`)
    }
  }
  const line = useMemo(() => lineEntries(orders), [orders])
  const linePos = useMemo(() => Object.fromEntries(line.map((e, i) => [e.key, i + 1])), [line])
  const label = (o: Order, li?: LineItem | null) => (li && isMulti(o) ? `${o.name} · ${li.title}` : o.name)
  const addToLine = (o: Order, li?: LineItem | null) => {
    const max = line.reduce((m, x) => Math.max(m, x.pos), 0)
    update(o.id, linePosPatch(o, li ?? null, max + 1))
    toast.success(`${label(o, li)} → Fila #${line.length + 1}`)
  }
  const removeFromLine = (o: Order, li?: LineItem | null) => { update(o.id, linePosPatch(o, li ?? null, -1)); toast(`${label(o, li)} salió de la fila`) }
  const toggleLine = (o: Order, li?: LineItem) => (linePos[lineKey(o, li)] != null ? removeFromLine(o, li) : addToLine(o, li))
  const moveInLine = (e: LineEntry, dir: -1 | 1) => {
    const i = line.findIndex((x) => x.key === e.key)
    const other = line[i + dir]
    if (!other) return
    update(e.order.id, linePosPatch(e.order, e.item, other.pos))
    update(other.order.id, linePosPatch(other.order, other.item, e.pos))
  }

  // Cards for the selected delivery date (search box applies; route chips don't, the picker has its own).
  const printable = useMemo(() => searched.filter((o) => !o.board.dismissed && o.board.status !== 'cancelado'), [searched])
  const pendingCards = printable.filter((o) => !isCardPrinted(o)).length
  const dayLabel = date === 'todas' ? 'Todas las fechas' : new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${dateKey}T12:00:00`))
  const markCard = (o: Order, printed: boolean) => update(o.id, { board: { card_printed_at: printed ? new Date().toISOString() : '' } })

  const doDismiss = (o: Order) => {
    dismiss(o.id)
    toast(`${o.name} descartado`, { action: { label: 'Deshacer', onClick: () => restore(o.id) } })
  }

  return (
    <div className="max-w-[1600px] mx-auto p-4 sm:p-6 space-y-5">
      <Header onSettings={() => setSettingsOpen(true)} now={now} query={query} onQuery={setQuery} date={date} onDate={setDate} onSimulate={simulate} canSimulate={USE_MOCKS} refreshing={refreshing} onPrintCards={() => setPickingCards(true)} pendingCards={pendingCards} exportCount={visible.length} onExportPdf={() => exportOrdersPdf(visible, `${date === 'todas' ? 'Todas las fechas' : new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${dateKey}T12:00:00`))} ·${STATUS_TAB_LABEL[tab] ?? tab}`)} onRefresh={async () => { if (await refreshNow()) toast.success('Pedidos actualizados') }} />
      <StatusTabs active={tab} counts={counts} onChange={setTab} />
      {tab !== 'fila' && <RouteFilter value={routeFilter} routes={routeStats.routes} counts={routeStats.counts} noneCount={routeStats.none} onChange={setRouteFilter} />}
      {tab === 'fila' ? (
        <LineView line={line} settings={lineSettings} onSettings={setLineSettings} onStart={() => { document.documentElement.requestFullscreen?.().catch(() => {}); setFullscreen(true) }}
          onMove={moveInLine} onRemove={(e) => removeFromLine(e.order, e.item)} onAdvance={(e) => advance(e.order, e.item ?? undefined)} onOpen={(e) => setDetailId(e.order.id)} />
      ) : (
      <OrderGrid linePos={linePos}
        orders={visible} loading={loading} now={now}
        emptyTitle={tab === 'descartados' ? 'No hay pedidos descartados' : 'No hay pedidos aquí'}
        handlers={{ open: (o) => setDetailId(o.id), edit: (o) => setEditId(o.id), route: (o) => setRouteId(o.id), line: toggleLine, advance, dismiss: doDismiss, restore: (o) => restore(o.id) }}
      />
      )}
      {fullscreen && <LineScreen line={line} settings={lineSettings} onSettings={setLineSettings} onClose={() => setFullscreen(false)} />}
      <AnimatePresence>
        {detail && !editing && <OrderDetail key="detail" order={detail} onClose={() => setDetailId(null)} onEdit={() => setEditId(detail.id)} onAdvance={(li) => advance(detail, li)} onCardPrinted={(p) => { markCard(detail, p); if (!p) toast(`${detail.name}: tarjeta marcada sin imprimir`) }} />}
        {settingsOpen && <SettingsModal key="settings" onClose={() => setSettingsOpen(false)} onBackfill={backfillAll} />}
        {routing && (
          <RouteModal key="route" order={routing} onClose={() => setRouteId(null)}
            onPick={(r) => { update(routing.id, { tags: withRouteTag(routing.tags, r) }); setRouteId(null); toast.success(r == null ? `${routing.name} sin ruta` : `${routing.name} → ${routeLabel(r)}`) }} />
        )}
        {pickingCards && !cardJobs && (
          <PrintPickerModal key="pick-cards" orders={printable} dayLabel={dayLabel} onClose={() => setPickingCards(false)}
            onStart={(list) => setCardJobs(sortForPrinting(list).map((o) => ({ orderId: o.id })))} />
        )}
        {cardJobs && (
          <PrintCardsFlow key="print-cards" jobs={cardJobs} orders={orders} onPrinted={(o) => markCard(o, true)}
            onClose={() => { setCardJobs(null); setPickingCards(false) }} />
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
