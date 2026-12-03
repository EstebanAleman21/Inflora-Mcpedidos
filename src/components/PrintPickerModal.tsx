import { useMemo, useState } from 'react'
import { CheckCircle2, Printer } from 'lucide-react'
import type { Order } from '../types/order'
import { getDeliveryInfo } from '../lib/delivery'
import { getRoute, routeColor, routeLabel, type Route } from '../lib/routes'
import { isCardPrinted, sortForPrinting } from '../lib/cards'
import { Modal } from './Modal'

type Group = 'todas' | 'sin' | Route
const groupOf = (o: Order): Group => getRoute(o) ?? 'sin'
const groupLabel = (g: Group) => (g === 'todas' ? 'Todo el día' : g === 'sin' ? 'Sin ruta' : routeLabel(g))

/** Pick which cards to print: the whole day, one route / pickup, or any orders by hand. */
export function PrintPickerModal({ orders, dayLabel, onStart, onClose }: {
  orders: Order[]; dayLabel: string; onStart: (orders: Order[]) => void; onClose: () => void
}) {
  // Same order as the queue will run in: route, then delivery slot, then order number.
  const list = useMemo(() => sortForPrinting(orders.filter((o) => !o.board.dismissed && o.board.status !== 'cancelado')), [orders])
  const [onlyPending, setOnlyPending] = useState(true)
  const [selected, setSelected] = useState<Set<string>>(() => new Set(list.filter((o) => !isCardPrinted(o)).map((o) => o.id)))

  const groups = useMemo(() => {
    const gs: Group[] = []
    for (const o of list) if (!gs.includes(groupOf(o))) gs.push(groupOf(o))
    return gs
  }, [list])

  const inGroup = (g: Group) => list.filter((o) => (g === 'todas' || groupOf(o) === g) && (!onlyPending || !isCardPrinted(o)))
  const pickGroup = (g: Group) => setSelected(new Set(inGroup(g).map((o) => o.id)))
  const toggle = (id: string) => setSelected((cur) => { const n = new Set(cur); if (n.has(id)) n.delete(id); else n.add(id); return n })

  const chosen = list.filter((o) => selected.has(o.id))
  const pendingCount = list.filter((o) => !isCardPrinted(o)).length

  return (
    <Modal title={`Imprimir tarjetas · ${dayLabel}`} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-stone-600">{pendingCount} de {list.length} pedidos sin tarjeta impresa.</p>
        <div className="flex flex-wrap gap-2">
          {(['todas', ...groups] as Group[]).map((g) => {
            const n = inGroup(g).length
            const color = g === 'todas' || g === 'sin' ? 'bg-stone-900 text-white' : routeColor(g).chip
            return <button key={String(g)} disabled={n === 0} onClick={() => pickGroup(g)} className={`px-3 py-1.5 rounded-full text-sm font-semibold disabled:opacity-40 ${color}`}>{groupLabel(g)} · {n}</button>
          })}
          <button onClick={() => setSelected(new Set())} className="px-3 py-1.5 rounded-full text-sm font-medium bg-stone-100 hover:bg-stone-200">Ninguno</button>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} />
          Los botones de arriba eligen solo las que no se han impreso
        </label>

        <ul className="divide-y divide-stone-100 max-h-[45vh] overflow-y-auto -mx-1">
          {list.length === 0 && <li className="py-6 text-center text-stone-500">No hay pedidos para esta fecha.</li>}
          {list.map((o) => {
            const r = getRoute(o)
            const { slot } = getDeliveryInfo(o)
            const printed = isCardPrinted(o)
            return (
              <li key={o.id}>
                <label className="flex items-center gap-3 px-1 py-2 cursor-pointer hover:bg-stone-50 rounded-lg">
                  <input type="checkbox" className="w-5 h-5" checked={selected.has(o.id)} onChange={() => toggle(o.id)} />
                  <span className="font-bold tabular-nums w-20">{o.name}</span>
                  <span className="flex-1 min-w-0 truncate text-sm text-stone-700">{o.shipping_address.name}{slot && <span className="text-stone-400"> · {slot}</span>}</span>
                  {r != null && <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${routeColor(r).chip}`}>{routeLabel(r)}</span>}
                  {printed
                    ? <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1"><CheckCircle2 size={12} /> Impresa</span>
                    : <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">Pendiente</span>}
                </label>
              </li>
            )
          })}
        </ul>

        <button disabled={chosen.length === 0} onClick={() => onStart(chosen)} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600 disabled:opacity-50">
          <Printer size={18} /> Empezar · {chosen.length} tarjeta{chosen.length === 1 ? '' : 's'}
        </button>
      </div>
    </Modal>
  )
}
