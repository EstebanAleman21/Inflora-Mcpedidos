import { ROUTE_CHOICES, routeColor, routeLabel, type Route } from '../lib/routes'
import type { Order } from '../types/order'
import { getRoute } from '../lib/routes'
import { Modal } from './Modal'

export function RouteModal({ order, onClose, onPick }: { order: Order; onClose: () => void; onPick: (route: Route | null) => void }) {
  const current = getRoute(order)
  return (
    <Modal title={`Ruta · ${order.name}`} onClose={onClose}>
      <div className="grid grid-cols-4 gap-3">
        {ROUTE_CHOICES.map((n) => (
          <button key={n} onClick={() => onPick(n)} className={`py-4 rounded-2xl text-xl font-bold ${routeColor(n).chip} ${current === n ? 'ring-4 ring-stone-900/30' : 'opacity-90 hover:opacity-100'}`}>{n}</button>
        ))}
      </div>
      <button onClick={() => onPick('pickup')} className={`mt-3 w-full py-4 rounded-2xl text-xl font-bold ${routeColor('pickup').chip} ${current === 'pickup' ? 'ring-4 ring-stone-900/30' : 'opacity-90 hover:opacity-100'}`}>Pickup</button>
      {current != null && <button onClick={() => onPick(null)} className="mt-4 w-full py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium">Quitar de {routeLabel(current)}</button>}
    </Modal>
  )
}
