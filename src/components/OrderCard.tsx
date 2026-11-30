import { useEffect, useRef, useState } from 'react'
import { DRAG_TYPE } from '../lib/dnd'
import { motion } from 'framer-motion'
import { Pencil, X, ArrowRight, CalendarDays, Undo2, Route as RouteIcon } from 'lucide-react'
import type { Order } from '../types/order'
import { STATUS_META, nextStatus } from '../lib/status'
import { dateLabel } from '../lib/format'
import { getDeliveryInfo, urgency } from '../lib/delivery'
import { ProductImage } from './ProductImage'
import { getRoute, routeColor } from '../lib/routes'

const URG = { ok: 'bg-emerald-100 text-emerald-800', soon: 'bg-amber-100 text-amber-800', late: 'bg-rose-600 text-white' }

export function OrderCard({ order, now, onOpen, onEdit, onRoute, onAdvance, onDismiss, onRestore, onReorder }: {
  order: Order; now: number
  onOpen: () => void; onEdit: () => void; onRoute: () => void; onAdvance: () => void; onDismiss: () => void; onRestore: () => void; onReorder: (dragId: string, before: boolean) => void
}) {
  const { status, dismissed } = order.board
  const ref = useRef<HTMLElement>(null)
  const [drop, setDrop] = useState<'before' | 'after' | null>(null)
  const [dragging, setDragging] = useState(false)
  const onReorderRef = useRef(onReorder)
  onReorderRef.current = onReorder
  // Native HTML5 drag & drop (framer-motion's own drag props are pointer-based, so we attach DOM listeners directly).
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const side = (e: DragEvent): 'before' | 'after' => { const r = el.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? 'before' : 'after' }
    const start = (e: DragEvent) => {
      e.dataTransfer?.setData(DRAG_TYPE, order.id)
      if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
      setDragging(true)
    }
    const end = () => setDragging(false)
    const over = (e: DragEvent) => { if (e.dataTransfer?.types.includes(DRAG_TYPE)) { e.preventDefault(); setDrop(side(e)) } }
    const leave = (e: DragEvent) => { if (!el.contains(e.relatedTarget as Node | null)) setDrop(null) }
    const dropped = (e: DragEvent) => {
      e.preventDefault()
      setDrop(null)
      const id = e.dataTransfer?.getData(DRAG_TYPE)
      if (id) onReorderRef.current(id, side(e) === 'before')
    }
    el.addEventListener('dragstart', start); el.addEventListener('dragend', end)
    el.addEventListener('dragover', over); el.addEventListener('dragleave', leave); el.addEventListener('drop', dropped)
    return () => {
      el.removeEventListener('dragstart', start); el.removeEventListener('dragend', end)
      el.removeEventListener('dragover', over); el.removeEventListener('dragleave', leave); el.removeEventListener('drop', dropped)
    }
  }, [order.id])
  const meta = STATUS_META[status]
  const next = nextStatus(status)
  const d = getDeliveryInfo(order)
  const open = status !== 'entregado' && status !== 'cancelado'
  const urg = open ? urgency(order, now) : null
  const first = order.line_items[0]
  const route = getRoute(order)

  return (
    <motion.article ref={ref} draggable layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
      className={`bg-white rounded-2xl shadow-sm hover:shadow-lg transition overflow-hidden flex flex-col cursor-grab active:cursor-grabbing ${dismissed || dragging ? 'opacity-50' : ''}`}
      style={drop ? { boxShadow: `${drop === 'before' ? '-8px' : '8px'} 0 0 0 var(--color-brand-600)` } : undefined}>
      <button onClick={onOpen} className="relative block text-left" aria-label={`Ver pedido ${order.name}`}>
        <ProductImage src={first?.image_url} alt={first?.title ?? 'Pedido'} className="w-full aspect-[4/5]" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent" />
        <span className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full ${meta.badge}`}>{meta.label}</span>
        {route != null && <span className={`absolute top-3 right-3 text-sm font-bold px-3 py-1 rounded-full shadow ${routeColor(route).chip}`}>Ruta {route}</span>}
        {urg && <span className={`absolute top-12 left-3 text-xs font-semibold px-2.5 py-1 rounded-full shadow ${URG[urg.level]}`}>{urg.label}</span>}
        <div className="absolute bottom-3 left-4 right-4 text-white">
          <p className="text-sm opacity-80 mb-0.5">{order.name}</p>
          {order.line_items.map((l) => (
            <h3 key={l.id} className="font-extrabold text-2xl leading-tight drop-shadow">
              {l.quantity > 1 && <span className="text-brand-100">{l.quantity}× </span>}{l.title}
            </h3>
          ))}
        </div>
      </button>

      <div className="p-3 flex flex-col gap-2.5">
        <p className="flex items-center gap-1.5 text-sm text-stone-700">
          <CalendarDays size={14} className="shrink-0 text-stone-400" />
          {d.date ? dateLabel(d.date) : 'Sin fecha'}{d.slot && ` · ${d.slot}`}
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
