import type { BoardStatus } from '../types/order'

export const STATUS_FLOW: BoardStatus[] = ['nuevo', 'preparando', 'listo', 'en_camino', 'entregado']

export const STATUS_META: Record<
  BoardStatus,
  { label: string; tab: string; badge: string; dot: string; action?: string }
> = {
  nuevo: { label: 'Nuevo', tab: 'Nuevos', badge: 'bg-sky-100 text-sky-800', dot: 'bg-sky-500', action: 'Empezar a preparar' },
  preparando: { label: 'Preparando', tab: 'Preparando', badge: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500', action: 'Marcar listo' },
  listo: { label: 'Listo', tab: 'Listos', badge: 'bg-emerald-100 text-emerald-800', dot: 'bg-emerald-500', action: 'Enviar' },
  en_camino: { label: 'En camino', tab: 'En camino', badge: 'bg-violet-100 text-violet-800', dot: 'bg-violet-500', action: 'Marcar entregado' },
  entregado: { label: 'Entregado', tab: 'Entregados', badge: 'bg-stone-200 text-stone-700', dot: 'bg-stone-500' },
  cancelado: { label: 'Cancelado', tab: 'Cancelados', badge: 'bg-rose-100 text-rose-800', dot: 'bg-rose-500' },
}

export function nextStatus(s: BoardStatus): BoardStatus | null {
  const i = STATUS_FLOW.indexOf(s)
  return i >= 0 && i < STATUS_FLOW.length - 1 ? STATUS_FLOW[i + 1] : null
}
