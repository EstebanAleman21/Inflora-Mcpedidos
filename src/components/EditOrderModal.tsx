import { useState } from 'react'
import type { BoardStatus, Order, OrderPatch } from '../types/order'
import { STATUS_META } from '../lib/status'
import { ATTR, getDeliveryInfo, setAttr, withDeliveryTag } from '../lib/delivery'
import { ROUTE_CHOICES, getRoute, routeColor, withRouteTag, type Route } from '../lib/routes'
import { Modal } from './Modal'

const STATUSES: BoardStatus[] = ['nuevo', 'preparando', 'listo', 'en_camino', 'entregado', 'cancelado']
const field = 'w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-brand-500'

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="text-sm font-medium text-stone-700">{label}</span>{children}</label>
}

export function EditOrderModal({ order, onClose, onSave }: { order: Order; onClose: () => void; onSave: (patch: OrderPatch) => void }) {
  const d = getDeliveryInfo(order)
  const [status, setStatus] = useState(order.board.status)
  const [date, setDate] = useState(d.date)
  const [slot, setSlot] = useState(d.slot)
  const [message, setMessage] = useState(d.message)
  const [addr, setAddr] = useState(order.shipping_address)
  const [notes, setNotes] = useState(order.board.internal_notes)
  const [route, setRoute] = useState<Route | null>(getRoute(order))

  const save = () => {
    let attrs = setAttr(order.note_attributes, ATTR.slot, slot)
    if (date) attrs = setAttr(attrs, ATTR.date, date)
    attrs = setAttr(attrs, ATTR.message, message)
    let tags = order.tags
    if (date !== d.date && date && tags.some((t) => /^entrega:/i.test(t.trim()))) tags = withDeliveryTag(tags, date)
    if (route !== getRoute(order)) tags = withRouteTag(tags, route)
    const patch: OrderPatch = { shipping_address: addr, note_attributes: attrs, board: { status, internal_notes: notes } }
    if (tags !== order.tags) patch.tags = tags
    onSave(patch)
  }

  return (
    <Modal title={`Editar ${order.name}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save() }}>
        <div>
          <span className="text-sm font-medium text-stone-700">Estado</span>
          <div className="flex flex-wrap gap-2 mt-1">
            {STATUSES.map((s) => (
              <button type="button" key={s} onClick={() => setStatus(s)} className={`px-3 py-1.5 rounded-full text-sm font-medium border ${status === s ? 'bg-stone-900 text-white border-stone-900' : 'bg-white border-stone-300 hover:bg-stone-100'}`}>{STATUS_META[s].label}</button>
            ))}
          </div>
        </div>
        <div>
          <span className="text-sm font-medium text-stone-700">Ruta</span>
          <div className="flex flex-wrap gap-2 mt-1">
            <button type="button" onClick={() => setRoute(null)} className={`px-3 py-1.5 rounded-full text-sm font-medium border ${route == null ? 'bg-stone-900 text-white border-stone-900' : 'bg-white border-stone-300'}`}>Sin ruta</button>
            {ROUTE_CHOICES.map((n) => (
              <button type="button" key={n} onClick={() => setRoute(n)} className={`w-9 h-9 rounded-full text-sm font-bold ${routeColor(n).chip} ${route === n ? 'ring-4 ring-stone-900/30' : 'opacity-80'}`}>{n}</button>
            ))}
            <button type="button" onClick={() => setRoute('pickup')} className={`px-3 h-9 rounded-full text-sm font-bold ${routeColor('pickup').chip} ${route === 'pickup' ? 'ring-4 ring-stone-900/30' : 'opacity-80'}`}>Pickup</button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <L label="Fecha de entrega"><input type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} /></L>
          <L label="Franja horaria"><input className={field} placeholder="14:00-16:00" value={slot} onChange={(e) => setSlot(e.target.value)} /></L>
        </div>
        <L label="Destinatario"><input className={field} value={addr.name} onChange={(e) => setAddr({ ...addr, name: e.target.value })} /></L>
        <L label="Dirección"><input className={field} value={addr.address1} onChange={(e) => setAddr({ ...addr, address1: e.target.value })} /></L>
        <div className="grid grid-cols-2 gap-3">
          <L label="Ciudad"><input className={field} value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} /></L>
          <L label="Teléfono"><input className={field} value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value })} /></L>
        </div>
        <L label="Mensaje de tarjeta"><textarea rows={2} className={field} value={message} onChange={(e) => setMessage(e.target.value)} /></L>
        <L label="Notas internas"><textarea rows={2} className={field} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Solo visibles para el equipo" /></L>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200">Cancelar</button>
          <button type="submit" className="px-5 py-2 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600">Guardar</button>
        </div>
      </form>
    </Modal>
  )
}
