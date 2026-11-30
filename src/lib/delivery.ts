import type { Order } from '../types/order'

// Names of the Shopify "note_attributes" our delivery app writes.
export const ATTR = {
  date: 'DATE',
  slot: 'SLOT',
  message: 'Mensaje de tarjeta',
} as const

export function attr(order: Order, name: string) {
  return order.note_attributes.find((a) => a.name === name)?.value ?? ''
}

const DELIVERY_TAG = /^entrega:\s*(\d{4}-\d{2}-\d{2})$/i

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Delivery date, in priority order:
 *  1. note_attribute "DATE" (YYYY-MM-DD)
 *  2. tag "Entrega: YYYY-MM-DD"
 * Returns "" when neither exists (no fallback to created_at).
 */
export function getDeliveryDate(order: Order): string {
  const fromAttr = attr(order, ATTR.date).trim()
  if (ISO_DATE.test(fromAttr)) return fromAttr
  for (const t of order.tags) {
    const m = t.trim().match(DELIVERY_TAG)
    if (m) return m[1]
  }
  return ''
}

export function withDeliveryTag(tags: string[], date: string): string[] {
  return [...tags.filter((t) => !DELIVERY_TAG.test(t.trim())), `Entrega: ${date}`]
}

export function getDeliveryInfo(order: Order) {
  const slot = attr(order, ATTR.slot) // "14:00-16:00"
  return {
    date: getDeliveryDate(order), // YYYY-MM-DD
    slot,
    message: attr(order, ATTR.message),
  }
}

/** Deadline = end of the delivery slot on the delivery date (falls back to 18:00). */
export function deadline(order: Order): Date | null {
  const { date, slot } = getDeliveryInfo(order)
  if (!date) return null
  const end = slot.match(/(\d{1,2}:\d{2})\s*$/)?.[1]?.padStart(5, '0') || '18:00'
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
