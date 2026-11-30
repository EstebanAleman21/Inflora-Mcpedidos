import { Phone, MessageCircle, MapPin, Quote, StickyNote } from 'lucide-react'
import type { Order } from '../types/order'
import { STATUS_META, nextStatus } from '../lib/status'
import { dateLabel, timeLabel, waLink } from '../lib/format'
import { getDeliveryInfo } from '../lib/delivery'
import { Modal } from './Modal'
import { ProductImage } from './ProductImage'

function Contact({ label, name, phone }: { label: string; name: string; phone: string }) {
  return (
    <div className="rounded-xl bg-stone-50 p-3">
      <p className="text-xs uppercase tracking-wide text-stone-500">{label}</p>
      <p className="font-medium">{name}</p>
      <p className="text-sm text-stone-600">{phone}</p>
      <div className="flex gap-2 mt-2">
        <a href={`tel:${phone.replace(/\s/g, '')}`} className="flex items-center gap-1 text-sm px-2.5 py-1 rounded-lg bg-white border border-stone-200 hover:bg-stone-100"><Phone size={14} /> Llamar</a>
        <a href={waLink(phone)} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"><MessageCircle size={14} /> WhatsApp</a>
      </div>
    </div>
  )
}

export function OrderDetail({ order, onClose, onEdit, onAdvance }: { order: Order; onClose: () => void; onEdit: () => void; onAdvance: () => void }) {
  const d = getDeliveryInfo(order)
  const a = order.shipping_address
  const next = nextStatus(order.board.status)
  return (
    <Modal side title={`Pedido ${order.name}`} onClose={onClose}>
      <div className="space-y-5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_META[order.board.status].badge}`}>{STATUS_META[order.board.status].label}</span>
          <span className="text-sm text-stone-500">Creado {timeLabel(order.created_at)}</span>
        </div>

        <section className="space-y-2">
          {order.line_items.map((l) => (
            <div key={l.id} className="flex gap-3 items-center">
              <ProductImage src={l.image_url} alt={l.title} className="w-24 h-24 rounded-xl shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{l.title}</p>
                <p className="text-xs text-stone-500">{[l.variant_title, l.sku].filter(Boolean).join(' · ')}</p>
              </div>
              <p className="text-sm font-medium">×{l.quantity}</p>
            </div>
          ))}
        </section>

        <section className="rounded-xl border border-stone-200 p-3 space-y-1.5 text-sm">
          <p className="flex items-center gap-2"><MapPin size={16} className="text-brand-600" /><span>{a.address1}{a.address2 ? `, ${a.address2}` : ''} — {a.city}, {a.province}</span></p>
          <p><b>{d.date ? dateLabel(d.date) : 'Sin fecha'}</b> {d.slot && `· ${d.slot}`}</p>
          {d.message && <p className="flex gap-2 italic text-stone-600"><Quote size={16} className="shrink-0 text-brand-500" />“{d.message}”</p>}
        </section>

        <section className="grid sm:grid-cols-2 gap-3">
          <Contact label="Destinatario" name={a.name} phone={a.phone} />
          <Contact label="Comprador" name={`${order.customer.first_name} ${order.customer.last_name}`} phone={order.customer.phone} />
        </section>

        {(order.note || order.board.internal_notes) && (
          <section className="rounded-xl bg-amber-50 p-3 text-sm space-y-1">
            {order.note && <p className="flex gap-2"><StickyNote size={16} className="shrink-0 text-amber-700" /><span><b>Nota del cliente:</b> {order.note}</span></p>}
            {order.board.internal_notes && <p><b>Nota interna:</b> {order.board.internal_notes}</p>}
          </section>
        )}

        <section>
          <h3 className="text-sm font-semibold mb-2">Historial</h3>
          <ol className="space-y-1.5">
            {order.board.history.map((h, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                <span className={`w-2.5 h-2.5 rounded-full ${STATUS_META[h.status].dot}`} />
                {STATUS_META[h.status].label}<span className="text-stone-400">· {timeLabel(h.at)}</span>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex gap-2 pt-2 sticky bottom-0 bg-white">
          <button onClick={onEdit} className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium">Editar</button>
          {next && !order.board.dismissed && <button onClick={onAdvance} className="flex-1 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600">{STATUS_META[order.board.status].action}</button>}
        </div>
      </div>
    </Modal>
  )
}
