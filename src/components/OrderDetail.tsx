import { MapPin, StickyNote, Printer } from 'lucide-react'
import type { LineItem, Order } from '../types/order'
import { isMulti, itemStatus } from '../lib/items'
import { STATUS_META, nextStatus } from '../lib/status'
import { getRoute, routeColor, routeLabel } from '../lib/routes'
import { variantLabel } from '../lib/format'
import { useState } from 'react'
import { Modal } from './Modal'
import { PrintCardsFlow } from './PrintCardsFlow'
import { isCardPrinted } from '../lib/cards'
import { dateTimeLabel } from '../lib/format'
import { ProductImage } from './ProductImage'

export function OrderDetail({ order, onClose, onEdit, onAdvance, onCardPrinted }: { order: Order; onClose: () => void; onEdit: () => void; onAdvance: (li?: LineItem) => void; onCardPrinted: (printed: boolean) => void }) {
  const a = order.shipping_address
  const next = nextStatus(order.board.status)
  const route = getRoute(order)
  const [printing, setPrinting] = useState(false)
  const [printItem, setPrintItem] = useState<LineItem | undefined>()
  const multi = isMulti(order)
  return (
    <>
    <Modal side title={`Pedido ${order.name}`} onClose={onClose}>
      <div className="space-y-5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_META[order.board.status].badge}`}>{STATUS_META[order.board.status].label}</span>
          {route != null && <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${routeColor(route).chip}`}>{routeLabel(route)}</span>}
          {isCardPrinted(order)
            ? <button onClick={() => onCardPrinted(false)} title="Marcar como no impresa" className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 hover:bg-emerald-200 flex items-center gap-1"><Printer size={12} /> Tarjeta impresa · {dateTimeLabel(order.board.card_printed_at!)} ✕</button>
            : <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-stone-100 text-stone-600 flex items-center gap-1"><Printer size={12} /> Tarjeta sin imprimir</span>}
        </div>

        <section className="space-y-3">
          {order.line_items.map((l) => (
            <div key={l.id} className="flex gap-3 items-center">
              <ProductImage src={l.image_url ?? ''} alt={l.title} className="w-24 h-24 rounded-xl shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-lg font-bold leading-tight">{l.quantity > 1 && `${l.quantity}× `}{l.title}</p>
                {variantLabel(l) && <p className="text-base text-brand-700 font-semibold">{variantLabel(l)}</p>}
                {multi && (() => {
                  const st = itemStatus(order, l), n = nextStatus(st)
                  return (
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_META[st].badge}`}>{STATUS_META[st].label}</span>
                      {n && <button onClick={() => onAdvance(l)} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-brand-700 text-white hover:bg-brand-600">{STATUS_META[st].action}</button>}
                      <button onClick={() => { setPrintItem(l); setPrinting(true) }} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center gap-1"><Printer size={12} /> Tarjeta</button>
                    </div>
                  )
                })()}
              </div>
            </div>
          ))}
        </section>

        <section className="rounded-xl border border-stone-200 p-4 space-y-1">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-stone-500 uppercase tracking-wide"><MapPin size={16} className="text-brand-600" /> Dirección de envío</h3>
          <p className="font-medium text-base">{a.address1}{a.address2 ? `, ${a.address2}` : ''}</p>
          <p>{[a.city, a.province].filter(Boolean).join(', ')}</p>
        </section>

        <section className="rounded-xl bg-amber-50 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-800 uppercase tracking-wide mb-1"><StickyNote size={16} /> Nota</h3>
          {order.note?.trim() ? <p className="whitespace-pre-line text-base">{order.note.trim()}</p> : <p className="text-stone-500">Sin nota</p>}
        </section>

        {order.board.updated_by && <p className="text-xs text-stone-500">Último cambio por {order.board.updated_by} · {dateTimeLabel(order.board.updated_at)}</p>}

        <div className="flex gap-2 pt-2 sticky bottom-0 bg-white">
          <button onClick={() => { setPrintItem(undefined); setPrinting(true) }} className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium flex items-center gap-2"><Printer size={16} /> Tarjeta</button>
          <button onClick={onEdit} className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium">Editar</button>
          {next && !order.board.dismissed && <button onClick={() => onAdvance()} className="flex-1 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600">{multi ? `Todos: ${STATUS_META[order.board.status].action}` : STATUS_META[order.board.status].action}</button>}
        </div>
      </div>
    </Modal>
    {printing && <PrintCardsFlow key={printItem?.id ?? 'all'} jobs={[{ orderId: order.id, itemId: printItem?.id }]} orders={[order]} onPrinted={() => onCardPrinted(true)} onClose={() => setPrinting(false)} />}
    </>
  )
}
