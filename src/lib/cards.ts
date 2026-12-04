import type { LineItem, Order } from '../types/order'
import { ATTR, attr, getDeliveryInfo } from './delivery'
import { getRoute } from './routes'

// Printable gift/care cards. Mirrors the .docx files in public/templates:
// 10 cm wide, Baskerville, care-instructions image on top, then the customer's message
// (centered) and the order number (bottom right). Only those two fields change per order.
export type CardKey = 'orquidea' | 'arreglo' | 'kokedama' | 'plantas' | 'na'

export interface CardTemplate {
  key: CardKey
  label: string
  heightMm: number
  image?: { src: string; topMm: number; widthMm: number; heightMm: number; leftMm?: number }  // leftMm defaults to the page margin
  messageTopMm: number   // where the message block starts
  messagePt: number
  numberPt: number
}

export const CARD_WIDTH_MM = 100
export const CARD_MARGIN_MM = 6.35

export const CARD_TEMPLATES: CardTemplate[] = [
  { key: 'arreglo', label: 'Arreglo', heightMm: 160, image: { src: '/templates/arreglo.png', topMm: 10.3, widthMm: 82.8, heightMm: 62.7 }, messageTopMm: 80, messagePt: 13, numberPt: 9 },
  { key: 'orquidea', label: 'Orquídea', heightMm: 160, image: { src: '/templates/orquidea.png', leftMm: 6.1, topMm: 19, widthMm: 87.3, heightMm: 54.4 }, messageTopMm: 81, messagePt: 13, numberPt: 9 },
  { key: 'kokedama', label: 'Kokedama', heightMm: 155, image: { src: '/templates/kokedama.png', topMm: 6.3, widthMm: 88.1, heightMm: 67 }, messageTopMm: 80, messagePt: 13, numberPt: 8 },
  { key: 'plantas', label: 'Plantas', heightMm: 155, image: { src: '/templates/plantas.png', leftMm: 6, topMm: 1.4, widthMm: 87.3, heightMm: 69.9 }, messageTopMm: 66, messagePt: 13, numberPt: 9 },
  { key: 'na', label: 'Sin instrucciones (NA)', heightMm: 155, messageTopMm: 70, messagePt: 13, numberPt: 9 },
]

export const getTemplate = (k: CardKey) => CARD_TEMPLATES.find((t) => t.key === k)!

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// Product tag "tarjeta cuidado: <value>" -> template. Globo shares the N/A card.
const TAG_TO_CARD: Record<string, CardKey> = {
  bouquet: 'arreglo', kokedama: 'kokedama', orquidea: 'orquidea', planta: 'plantas', globo: 'na', 'n/a': 'na',
}
const CARE_TAG = /^tarjeta cuidado:\s*(.+)$/

/** Template from the products' "tarjeta cuidado" tags: first real care card wins, else N/A. */
export function templateFromTags(order: Order, only?: LineItem): CardKey | null {
  const found: CardKey[] = []
  for (const li of only ? [only] : order.line_items)
    for (const t of li.product_tags ?? []) {
      const m = norm(t.trim()).match(CARE_TAG)
      const key = m && TAG_TO_CARD[m[1].trim()]
      if (key) found.push(key)
    }
  return found.find((k) => k !== 'na') ?? found[0] ?? null
}

/** Default template: product tag first, then a guess from the product titles. The user can change it in the modal. */
export function guessTemplate(order: Order, only?: LineItem): CardKey {
  const fromTag = templateFromTags(order, only)
  if (fromTag) return fromTag
  const titles = norm((only ? [only] : order.line_items).map((l) => l.title).join(' | '))
  if (titles.includes('orquidea')) return 'orquidea'
  if (titles.includes('kokedama')) return 'kokedama'
  if (/planta|suculenta|cactus|bonsai/.test(titles)) return 'plantas'
  return 'arreglo'
}

/** The card message: the "Mensaje de tarjeta" attribute, falling back to the order note. */
export function getCardMessage(order: Order): string {
  return (attr(order, ATTR.message) || order.note || '').trim()
}

/** True once someone confirmed this order's card came out of the printer. */
export const isCardPrinted = (o: Order) => !!o.board.card_printed_at

/** Print order: route 1..8, then Pickup, then no route; inside each, delivery slot, then order number. */
export function sortForPrinting(list: Order[]): Order[] {
  const rank = (o: Order) => { const r = getRoute(o); return r == null ? 1000 : r === 'pickup' ? 999 : r }
  return [...list].sort((a, b) =>
    rank(a) - rank(b) ||
    getDeliveryInfo(a).slot.localeCompare(getDeliveryInfo(b).slot) ||
    a.name.localeCompare(b.name, undefined, { numeric: true }))
}
