import { motion } from 'framer-motion'
import { Pencil, X, ArrowRight, CalendarDays, Undo2, Route as RouteIcon, ListPlus, ListChecks, Printer } from 'lucide-react'
import { isCardPrinted } from '../lib/cards'
import type { LineItem, Order } from '../types/order'
import { isMulti, itemStatus, lineKey } from '../lib/items'
import { STATUS_META, nextStatus } from '../lib/status'
import { dateLabel, variantLabel } from '../lib/format'
import { getDeliveryInfo, urgency } from '../lib/delivery'
import { ProductImage } from './ProductImage'
import { getRoute, routeColor, routeLabel } from '../lib/routes'

const URG = { ok: 'bg-emerald-100 text-emerald-800', soon: 'bg-amber-100 text-amber-800', late: 'bg-rose-600 text-white' }

export function OrderCard({ order, now, onOpen, onEdit, onRoute, onLine, linePos, onAdvance, onDismiss, onRestore }: {
  order: Order; now: number
  onOpen: () => void; onEdit: () => void; onRoute: () => void; onLine: (li?: LineItem) => void; linePos: Record<string, number>; onAdvance: (li?: LineItem) => void; onDismiss: () => void; onRestore: () => void
}) {
  const { status, dismissed } = order.board
  const meta = STATUS_META[status]
  const next = nextStatus(status)
  const d = getDeliveryInfo(order)
  const open = status !== 'entregado' && status !== 'cancelado'
  const urg = open ? urgency(order, now) : null
  const first = order.line_items[0]
  const route = getRoute(order)
  const multi = isMulti(order)
  const orderPos = multi ? null : linePos[order.id] ?? null

  return (
    <motion.article layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
      className={`bg-white rounded-2xl shadow-sm hover:shadow-lg transition overflow-hidden flex flex-col ${dismissed ? 'opacity-70' : ''}`}>
      <button onClick={onOpen} className="relative block text-left" aria-label={`Ver pedido ${order.name}`}>
        {multi ? <Collage order={order} /> : <ProductImage src={first?.image_url} alt={first?.title ?? 'Pedido'} className="w-full aspect-[4/5]" />}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent pointer-events-none" />
        <span className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full ${meta.badge}`}>{meta.label}</span>
        {route != null && <span className={`absolute top-3 right-3 text-sm font-bold px-3 py-1 rounded-full shadow ${routeColor(route).chip}`}>{routeLabel(route)}</span>}
        {urg && <span className={`absolute top-12 left-3 text-xs font-semibold px-2.5 py-1 rounded-full shadow ${URG[urg.level]}`}>{urg.label}</span>}
        <div className="absolute bottom-3 left-4 right-4 text-white">
          <p className="text-sm opacity-80 mb-0.5">{order.name}{multi && ` · ${order.line_items.length} productos`}</p>
          {!multi && order.line_items.map((l) => (
            <div key={l.id}>
              <h3 className="font-extrabold text-2xl leading-tight drop-shadow">
                {l.quantity > 1 && <span className="text-brand-100">{l.quantity}× </span>}{l.title}
              </h3>
              {variantLabel(l) && <p className="text-lg font-semibold text-brand-100 leading-tight drop-shadow">{variantLabel(l)}</p>}
            </div>
          ))}
        </div>
      </button>

      <div className="p-3 flex flex-col gap-2.5">
        <p className="flex items-center gap-1.5 text-sm text-stone-700">
          <CalendarDays size={14} className="shrink-0 text-stone-400" />
          {d.date ? dateLabel(d.date) : 'Sin fecha'}{d.slot && ` · ${d.slot}`}
          {orderPos != null && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-stone-900 text-white">Fila #{orderPos}</span>}
          {!dismissed && status !== 'cancelado' && (isCardPrinted(order)
            ? <span title="Tarjeta impresa" className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1"><Printer size={12} /> ✓</span>
            : <span title="Tarjeta sin imprimir" className="text-xs font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-500 flex items-center gap-1"><Printer size={12} /> Pendiente</span>)}
          {order.financial_status !== 'paid' && <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-800">Pago pendiente</span>}
        </p>
        {multi && !dismissed && <ItemRows order={order} linePos={linePos} onAdvance={onAdvance} onLine={onLine} />}
        <div className="flex items-center gap-2">
          {dismissed ? (
            <button onClick={onRestore} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-stone-900 text-white font-medium hover:bg-stone-700"><Undo2 size={16} /> Restaurar</button>
          ) : (
            <>
              {next ? (
                <button onClick={() => onAdvance()} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600 active:scale-[.98]">{multi ? `Todos: ${meta.action}` : meta.action} <ArrowRight size={16} /></button>
              ) : (
                <span className="flex-1 text-center text-sm text-stone-400 py-2.5">{status === 'entregado' ? 'Completado ✓' : 'Cancelado'}</span>
              )}
              {open && !multi && <button onClick={() => onLine()} aria-label={orderPos != null ? 'Quitar de la fila' : 'Agregar a la fila'} title={orderPos != null ? 'Quitar de la fila' : 'Agregar a la fila'} className={`p-2.5 rounded-xl ${orderPos != null ? 'bg-stone-900 text-white hover:bg-stone-700' : 'bg-stone-100 hover:bg-stone-200'}`}>{orderPos != null ? <ListChecks size={16} /> : <ListPlus size={16} />}</button>}
              <button onClick={onRoute} aria-label="Asignar ruta" title="Asignar ruta" className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200"><RouteIcon size={16} /></button>
              <button onClick={onEdit} aria-label="Editar" title="Editar" className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200"><Pencil size={16} /></button>
              <button onClick={onDismiss} aria-label="Descartar" title="Descartar" className="p-2.5 rounded-xl bg-stone-100 hover:bg-rose-100 hover:text-rose-700"><X size={16} /></button>
            </>
          )}
        </div>
      </div>
    </motion.article>
  )
}

/** Photo area of a multi-item order: 2 side by side, 3 = one tall + two stacked, 4+ = 2x2 (+N). Each tile shows its own status dot. */
function Collage({ order }: { order: Order }) {
  const items = order.line_items.slice(0, 4)
  const extra = order.line_items.length - items.length
  const layout = items.length === 2 ? 'grid-cols-2' : 'grid-cols-2 grid-rows-2'
  return (
    <div className={`grid gap-0.5 w-full aspect-[4/5] bg-white ${layout}`}>
      {items.map((l, i) => (
        <div key={l.id} className={`relative overflow-hidden ${items.length === 3 && i === 0 ? 'row-span-2' : ''}`}>
          <ProductImage src={l.image_url} alt={l.title} className="w-full h-full" />
          <span className={`absolute top-2 left-2 w-3.5 h-3.5 rounded-full ring-2 ring-white ${STATUS_META[itemStatus(order, l)].dot}`} />
          {l.quantity > 1 && <span className="absolute top-1.5 right-1.5 text-xs font-bold px-1.5 py-0.5 rounded-full bg-black/60 text-white">{l.quantity}×</span>}
          {extra > 0 && i === 3 && <span className="absolute inset-0 bg-black/55 text-white text-3xl font-bold flex items-center justify-center">+{extra + 1}</span>}
        </div>
      ))}
    </div>
  )
}

/** One row per product: its own status and advance button, plus its own Fila toggle. */
function ItemRows({ order, linePos, onAdvance, onLine }: {
  order: Order; linePos: Record<string, number>; onAdvance: (li?: LineItem) => void; onLine: (li?: LineItem) => void
}) {
  return (
    <ul className="divide-y divide-stone-100 -mx-1">
      {order.line_items.map((l) => {
        const st = itemStatus(order, l)
        const m = STATUS_META[st]
        const next = nextStatus(st)
        const pos = linePos[lineKey(order, l)]
        const live = st !== 'entregado' && st !== 'cancelado'
        return (
          <li key={l.id} className="flex items-center gap-2 px-1 py-1.5">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${m.dot}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-tight truncate">{l.quantity > 1 && `${l.quantity}× `}{l.title}{variantLabel(l) && <span className="font-normal text-stone-500"> · {variantLabel(l)}</span>}</p>
              <p className="text-xs text-stone-500">{m.label}{pos != null && ` · Fila #${pos}`}</p>
            </div>
            {next && <button onClick={() => onAdvance(l)} title={m.action} className="shrink-0 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-brand-700 text-white hover:bg-brand-600 flex items-center gap-1">{m.action} <ArrowRight size={12} /></button>}
            {live && <button onClick={() => onLine(l)} aria-label={pos != null ? 'Quitar de la fila' : 'Agregar a la fila'} title={pos != null ? 'Quitar de la fila' : 'Agregar a la fila'} className={`shrink-0 p-1.5 rounded-lg ${pos != null ? 'bg-stone-900 text-white' : 'bg-stone-100 hover:bg-stone-200'}`}>{pos != null ? <ListChecks size={14} /> : <ListPlus size={14} />}</button>}
          </li>
        )
      })}
    </ul>
  )
}
