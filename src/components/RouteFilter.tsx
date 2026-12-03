import { Route as RouteIcon } from 'lucide-react'
import { routeColor, routeLabel, type Route } from '../lib/routes'

export type RouteFilterValue = 'todas' | 'sin' | Route

export function RouteFilter({ value, routes, counts, noneCount, onChange }: {
  value: RouteFilterValue; routes: Route[]; counts: Record<string, number>; noneCount: number; onChange: (v: RouteFilterValue) => void
}) {
  const base = 'shrink-0 px-3 py-1.5 rounded-full text-sm font-medium'
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
      <RouteIcon size={16} className="shrink-0 text-stone-500" />
      <button onClick={() => onChange('todas')} className={`${base} ${value === 'todas' ? 'bg-stone-900 text-white' : 'bg-white hover:bg-stone-200'}`}>Todas las rutas</button>
      {routes.map((n) => (
        <button key={n} onClick={() => onChange(n)} className={`${base} ${value === n ? routeColor(n).chip + ' ring-2 ring-stone-900/30' : routeColor(n).soft}`}>{routeLabel(n)} · {counts[n] ?? 0}</button>
      ))}
      <button onClick={() => onChange('sin')} className={`${base} ${value === 'sin' ? 'bg-stone-900 text-white' : 'bg-white hover:bg-stone-200'}`}>Sin ruta · {noneCount}</button>
    </div>
  )
}
