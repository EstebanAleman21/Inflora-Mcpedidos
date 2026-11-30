import type { Order } from '../types/order'

// Names of the Shopify "note_attributes" our delivery app writes.
export const ATTR = {
  date: 'Fecha de entrega',
  slot: 'Franja horaria',
  message: 'Mensaje de tarjeta',
} as const

export function attr(order: Order, name: string) {
  return order.note_attributes.find((a) => a.name === name)?.value ?? ''
}

export function getDeliveryInfo(order: Order) {
  const slot = attr(order, ATTR.slot) // "14:00-16:00"
  return {
    date: attr(order, ATTR.date), // YYYY-MM-DD
    slot,
    message: attr(order, ATTR.message),
  }
}

/** Deadline = end of the delivery slot on the delivery date (falls back to 18:00). */
export function deadline(order: Order): Date | null {
  const { date, slot } = getDeliveryInfo(order)
  if (!date) return null
  const end = slot.split('-')[1]?.trim() || '18:00'
  return new Date(`${date}T${end}:00`)
}

export function setAttr(attrs: Order['note_attributes'], name: string, value: string) {
  const rest = attrs.filter((a) => a.name !== name)
  return [...rest, { name, value }]
}

export type Urgency = 'ok' | 'soon' | 'late'

/** Kitchen-timer style: time left until the slot ends. */
export function urgency(order: Order, now: number): { level: Urgency; label: string } | null {
  const d = deadline(order)
  if (!d) return null
  const mins = Math.round((d.getTime() - now) / 60000)
  const abs = Math.abs(mins)
  const h = Math.floor(abs / 60)
  const text = h >= 24 ? `${Math.floor(h / 24)}d` : h >= 1 ? `${h}h ${abs % 60}m` : `${abs}m`
  if (mins < 0) return { level: 'late', label: `Atrasado ${text}` }
  if (mins <= 120) return { level: 'soon', label: `Faltan ${text}` }
  return { level: 'ok', label: `Faltan ${text}` }
}
