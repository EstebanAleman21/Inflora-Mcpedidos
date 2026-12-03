// Routes are stored as a Shopify tag: "Ruta: 1", "Ruta: 2"... or "Ruta: Pickup"
// (customer collects the order instead of a driver delivering it).
// (ScrollEngine has no public API, so the team assigns routes manually here.)
const ROUTE_TAG = /^ruta:\s*(\d+|pickup)$/i

export type Route = number | 'pickup'

// Never more than 4 active routes; Pickup gets its own button below them.
export const ROUTE_CHOICES = [1, 2, 3, 4]

export const routeLabel = (r: Route) => (r === 'pickup' ? 'Pickup' : `Ruta ${r}`)

export function getRoute(order: { tags: string[] }): Route | null {
  for (const t of order.tags) {
    const m = t.trim().match(ROUTE_TAG)
    if (m) return m[1].toLowerCase() === 'pickup' ? 'pickup' : parseInt(m[1], 10)
  }
  return null
}

export function withRouteTag(tags: string[], route: Route | null): string[] {
  const rest = tags.filter((t) => !ROUTE_TAG.test(t.trim()))
  return route == null ? rest : [...rest, `Ruta: ${route === 'pickup' ? 'Pickup' : route}`]
}

// One color per route so they are recognizable at a glance.
const COLORS = [
  { chip: 'bg-blue-600 text-white', soft: 'bg-blue-100 text-blue-800' },
  { chip: 'bg-orange-500 text-white', soft: 'bg-orange-100 text-orange-800' },
  { chip: 'bg-teal-600 text-white', soft: 'bg-teal-100 text-teal-800' },
  { chip: 'bg-fuchsia-600 text-white', soft: 'bg-fuchsia-100 text-fuchsia-800' },
  { chip: 'bg-yellow-500 text-stone-900', soft: 'bg-yellow-100 text-yellow-800' },
  { chip: 'bg-cyan-600 text-white', soft: 'bg-cyan-100 text-cyan-800' },
  { chip: 'bg-red-600 text-white', soft: 'bg-red-100 text-red-800' },
  { chip: 'bg-indigo-600 text-white', soft: 'bg-indigo-100 text-indigo-800' },
]
const PICKUP_COLOR = { chip: 'bg-emerald-600 text-white', soft: 'bg-emerald-100 text-emerald-800' }
export const routeColor = (n: Route) => (n === 'pickup' ? PICKUP_COLOR : COLORS[(n - 1) % COLORS.length])
