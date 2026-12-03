import { motion } from 'framer-motion'
import { Pencil, X, ArrowRight, CalendarDays, Undo2, Route as RouteIcon, ListPlus, ListChecks } from 'lucide-react'
import type { Order } from '../types/order'
import { STATUS_META, nextStatus } from '../lib/status'
import { dateLabel, variantLabel } from '../lib/format'
import { getDeliveryInfo, urgency } from '../lib/delivery'
import { ProductImage } from './ProductImage'
import { getRoute, routeColor, routeLabel } from '../lib/routes'

const URG = { ok: 'bg-emerald-100 text-emerald-800', soon: 'bg-amber-100 text-amber-800', late: 'bg-rose-600 text-white' }

export function OrderCard({ order, now, onOpen, onEdit, onRoute, onLine, linePos, onAdvance, onDismiss, onRestore }: {
  order: Order; now: number
  onOpen: () => void; onEdit: () => void; onRoute: () => void; onLine: () => void; linePos: number | null; onAdvance: () => void; onDismiss: () => void; onRestore: () => void
}) {
  const { status, dismissed } = order.board
  const meta = STATUS_META[status]
  const next = nextStatus(status)
  const d = getDeliveryInfo(order)
  const open = status !== 'entregado' && status !== 'cancelado'
  const urg = open ? urgency(order, now) : null
  const first = order.line_items[0]
  const route = getRoute(order)

  return (
    <motion.article layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
      className={`bg-white rounded-2xl shadow-sm hover:shadow-lg transition overflow-hidden flex flex-col ${dismissed ? 'opacity-70' : ''}`}>
      <button onClick={onOpen} className="relative block text-left" aria-label={`Ver pedido ${order.name}`}>
        <ProductImage src={first?.image_url} alt={first?.title ?? 'Pedido'} className="w-full aspect-[4/5]" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent" />
        <span className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full ${meta.badge}`}>{meta.label}</span>
        {route != null && <span className={`absolute top-3 right-3 text-sm font-bold px-3 py-1 rounded-full shadow ${routeColor(route).chip}`}>{routeLabel(route)}</span>}
        {urg && <span className={`absolute top-12 left-3 text-xs font-semibold px-2.5 py-1 rounded-full shadow ${URG[urg.level]}`}>{urg.label}</span>}
        <div className="absolute bottom-3 left-4 right-4 text-white">
          <p className="text-sm opacity-80 mb-0.5">{order.name}</p>
          {order.line_items.map((l) => (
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
          {linePos != null && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-stone-900 text-white">Fila #{linePos}</span>}
          {order.financial_status !== 'paid' && <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-800">Pago pendiente</span>}
        </p>
        <div className="flex items-center gap-2">
          {dismissed ? (
            <button onClick={onRestore} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-stone-900 text-white font-medium hover:bg-stone-700"><Undo2 size={16} /> Restaurar</button>
          ) : (
            <>
              {next ? (
                <button onClick={onAdvance} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600 active:scale-[.98]">{meta.action} <ArrowRight size={16} /></button>
              ) : (
                <span className="flex-1 text-center text-sm text-stone-400 py-2.5">{status === 'entregado' ? 'Completado ✓' : 'Cancelado'}</span>
              )}
              {open && <button onClick={onLine} aria-label={linePos != null ? 'Quitar de la fila' : 'Agregar a la fila'} title={linePos != null ? 'Quitar de la fila' : 'Agregar a la fila'} className={`p-2.5 rounded-xl ${linePos != null ? 'bg-stone-900 text-white hover:bg-stone-700' : 'bg-stone-100 hover:bg-stone-200'}`}>{linePos != null ? <ListChecks size={16} /> : <ListPlus size={16} />}</button>}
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
