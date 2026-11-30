import { useState } from 'react'
import { Route as RouteIcon } from 'lucide-react'
import { routeColor } from '../lib/routes'
import { DRAG_TYPE } from './StatusTabs'

export type RouteFilterValue = 'todas' | 'sin' | number

export function RouteFilter({ value, routes, counts, noneCount, onChange, onDropOrder }: {
  value: RouteFilterValue; routes: number[]; counts: Record<number, number>; noneCount: number; onChange: (v: RouteFilterValue) => void
  onDropOrder: (route: number | null, orderId: string) => void
}) {
  const [over, setOver] = useState<RouteFilterValue | null>(null)
  const drop = (target: number | null) => ({
    onDragOver: (e: React.DragEvent) => { if (e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); setOver(target ?? 'sin') } },
    onDragLeave: () => setOver(null),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData(DRAG_TYPE); if (id) onDropOrder(target, id) },
  })
  const ring = (v: RouteFilterValue) => (over === v ? ' ring-4 ring-stone-900/40 scale-105' : '')
  const base = 'shrink-0 px-3 py-1.5 rounded-full text-sm font-medium'
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
      <RouteIcon size={16} className="shrink-0 text-stone-500" />
      <button onClick={() => onChange('todas')} className={`${base} ${value === 'todas' ? 'bg-stone-900 text-white' : 'bg-white hover:bg-stone-200'}`}>Todas las rutas</button>
      {routes.map((n) => (
        <button key={n} onClick={() => onChange(n)} {...drop(n)} className={`${base}${ring(n)} ${value === n ? routeColor(n).chip + ' ring-2 ring-stone-900/30' : routeColor(n).soft}`}>Ruta {n} · {counts[n] ?? 0}</button>
      ))}
      <button onClick={() => onChange('sin')} {...drop(null)} className={`${base}${ring('sin')} ${value === 'sin' ? 'bg-stone-900 text-white' : 'bg-white hover:bg-stone-200'}`}>Sin ruta · {noneCount}</button>
    </div>
  )
}
