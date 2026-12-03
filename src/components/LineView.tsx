import { ArrowLeft, ArrowRight, ArrowRight as Go, Maximize, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import type { LineEntry } from '../lib/items'
import { entryItems, entryTag } from '../lib/items'
import type { LineSettings } from '../lib/line'
import { STATUS_META, nextStatus } from '../lib/status'
import { getRoute, routeColor, routeLabel } from '../lib/routes'
import { getDeliveryInfo } from '../lib/delivery'
import { dateLabel, variantLabel } from '../lib/format'
import { ProductImage } from './ProductImage'
import { EmptyState } from './EmptyState'

const SECONDS = [5, 8, 10, 15, 20, 30, 60]

export function LineView({ line, settings, onSettings, onStart, onMove, onRemove, onAdvance, onOpen }: {
  line: LineEntry[]; settings: LineSettings; onSettings: (p: Partial<LineSettings>) => void; onStart: () => void
  onMove: (e: LineEntry, dir: -1 | 1) => void; onRemove: (e: LineEntry) => void; onAdvance: (e: LineEntry) => void; onOpen: (e: LineEntry) => void
}) {
  const seg = (on: boolean) => `px-3.5 py-1.5 text-sm font-semibold rounded-full ${on ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 hover:bg-stone-200'}`
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 bg-white rounded-2xl p-4 shadow-sm">
        <div>
          <p className="font-bold text-lg">Fila · {line.length} {line.length === 1 ? 'producto' : 'productos'}</p>
          <p className="text-xs text-stone-500">Los pedidos salen de la fila al marcarlos entregados. No aplica filtros de fecha ni búsqueda.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-stone-500">Mostrar</span>
          {([1, 2, 3] as const).map((n) => <button key={n} onClick={() => onSettings({ perScreen: n })} className={seg(settings.perScreen === n)}>{n}</button>)}
        </div>
        <label className="flex items-center gap-2 text-sm text-stone-500">
          Cambiar cada
          <select value={settings.seconds} onChange={(e) => onSettings({ seconds: Number(e.target.value) })} className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-stone-900">
            {SECONDS.map((s) => <option key={s} value={s}>{s} s</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
          <input type="checkbox" checked={settings.auto} onChange={(e) => onSettings({ auto: e.target.checked })} className="w-4 h-4 accent-[var(--color-brand-700)]" />
          Automático
        </label>
        <button onClick={onStart} disabled={line.length === 0} className="ml-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-700 text-white font-semibold hover:bg-brand-600 disabled:opacity-40">
          <Maximize size={18} /> Pantalla completa
        </button>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {line.length === 0 && <EmptyState title="La fila está vacía" hint="Agrega pedidos con el botón de fila en cada tarjeta." />}
        <AnimatePresence mode="popLayout">
          {line.map((e, i) => {
            const o = e.order
            const shown = entryItems(e)
            const route = getRoute(o)
            const d = getDeliveryInfo(o)
            const next = nextStatus(e.status)
            return (
              <motion.article key={e.key} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white rounded-2xl shadow-sm overflow-hidden flex flex-col">
                <button onClick={() => onOpen(e)} className="relative block text-left" aria-label={`Ver pedido ${o.name}`}>
                  <ProductImage src={shown[0]?.image_url ?? ''} alt={shown[0]?.title ?? 'Pedido'} className="w-full aspect-[4/5]" />
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent" />
                  <span className="absolute top-3 left-3 w-14 h-14 rounded-full bg-stone-900 text-white text-2xl font-extrabold flex items-center justify-center shadow-lg">{i + 1}</span>
                  <span className={`absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_META[e.status].badge}`}>{STATUS_META[e.status].label}</span>
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <p className="text-sm opacity-80 mb-0.5">{o.name}{entryTag(e)}{route != null && ` · ${routeLabel(route)}`}{d.date && ` · ${dateLabel(d.date)}`}</p>
                    {shown.map((l) => (
                      <div key={l.id}>
                        <h3 className="font-extrabold text-2xl leading-tight drop-shadow">{l.quantity > 1 && `${l.quantity}× `}{l.title}</h3>
                        {variantLabel(l) && <p className="text-lg font-semibold text-brand-100 leading-tight drop-shadow">{variantLabel(l)}</p>}
                      </div>
                    ))}
                  </div>
                </button>
                <div className="p-3 flex items-center gap-2">
                  <button onClick={() => onMove(e, -1)} disabled={i === 0} aria-label="Adelantar en la fila" title="Adelantar" className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 disabled:opacity-30"><ArrowLeft size={16} /></button>
                  <button onClick={() => onMove(e, 1)} disabled={i === line.length - 1} aria-label="Atrasar en la fila" title="Atrasar" className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 disabled:opacity-30"><ArrowRight size={16} /></button>
                  {next && <button onClick={() => onAdvance(e)} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600">{STATUS_META[e.status].action} <Go size={16} /></button>}
                  <button onClick={() => onRemove(e)} aria-label="Quitar de la fila" title="Quitar de la fila" className="p-2.5 rounded-xl bg-stone-100 hover:bg-rose-100 hover:text-rose-700 ml-auto"><X size={16} /></button>
                </div>
              </motion.article>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}
