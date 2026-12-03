import type { BoardState, BoardStatus, ItemState, LineItem, Order } from '../types/order'
import { STATUS_FLOW } from './status'

/** Orders with 2+ products track each product separately. */
export const isMulti = (o: Order) => o.line_items.length > 1

export const itemStatus = (o: Order, li: LineItem): BoardStatus => o.board.items?.[li.id]?.status ?? o.board.status
export const itemLinePos = (o: Order, li: LineItem): number | undefined => o.board.items?.[li.id]?.line_pos

/** Least advanced status among the items (what the order as a whole is waiting on). */
export function deriveStatus(o: Order, items: Record<string, ItemState>): BoardStatus {
  if (o.board.status === 'cancelado') return 'cancelado'
  const idx = o.line_items.map((li) => STATUS_FLOW.indexOf(items[li.id]?.status ?? o.board.status)).filter((i) => i >= 0)
  return idx.length ? STATUS_FLOW[Math.min(...idx)] : o.board.status
}

export interface ItemPatch { status?: BoardStatus; line_pos?: number }
export type BoardPatch = Partial<Omit<BoardState, 'items'>> & { items?: Record<string, ItemPatch> }

/** Same merge rules as the backend PATCH, used for optimistic UI and the mock adapter. */
export function applyBoardPatch(o: Order, bp: BoardPatch = {}): BoardState {
  const { items: itemPatch, ...rest } = bp
  const board: BoardState = { ...o.board, ...rest }
  if (itemPatch) {
    const items: Record<string, ItemState> = { ...(o.board.items ?? {}) }
    for (const li of o.line_items) items[li.id] ??= { status: o.board.status }
    for (const [id, p] of Object.entries(itemPatch)) {
      if (!items[id]) continue
      items[id] = { ...items[id], ...(p.status ? { status: p.status } : {}), ...(p.line_pos !== undefined ? { line_pos: p.line_pos } : {}) }
    }
    board.items = items
    if (!rest.status) board.status = deriveStatus(o, items)
  } else if (rest.status && o.board.items && Object.keys(o.board.items).length) {
    board.items = Object.fromEntries(Object.entries(o.board.items).map(([k, v]) => [k, { ...v, status: rest.status! }]))
  }
  return board
}

// --- Fila: one entry per order, or per item for multi-item orders -----------------------------

/** The products an entry shows (just the one item for multi-item orders) and its "2/3" tag. */
export const entryItems = (e: { order: Order; item: LineItem | null }) => (e.item ? [e.item] : e.order.line_items)
export const entryTag = (e: { order: Order; item: LineItem | null }) =>
  e.item ? ` · ${e.order.line_items.findIndex((l) => l.id === e.item!.id) + 1}/${e.order.line_items.length}` : ''

export interface LineEntry {
  key: string
  order: Order
  item: LineItem | null   // null = whole (single-product) order
  status: BoardStatus
  pos: number
}

export const lineKey = (o: Order, li?: LineItem | null) => (li && isMulti(o) ? `${o.id}:${li.id}` : o.id)

const live = (s: BoardStatus) => s !== 'entregado' && s !== 'cancelado'

export function lineEntries(orders: Order[]): LineEntry[] {
  const out: LineEntry[] = []
  for (const o of orders) {
    if (o.board.dismissed) continue
    if (isMulti(o)) {
      for (const li of o.line_items) {
        const pos = itemLinePos(o, li) ?? -1
        const st = itemStatus(o, li)
        if (pos >= 0 && live(st)) out.push({ key: lineKey(o, li), order: o, item: li, status: st, pos })
      }
    } else if ((o.board.line_pos ?? -1) >= 0 && live(o.board.status)) {
      out.push({ key: o.id, order: o, item: null, status: o.board.status, pos: o.board.line_pos! })
    }
  }
  return out.sort((a, b) => a.pos - b.pos)
}

/** Patch that sets the Fila position of an entry (negative = remove). */
export const linePosPatch = (o: Order, li: LineItem | null, pos: number) =>
  li && isMulti(o) ? { board: { items: { [li.id]: { line_pos: pos } } } } : { board: { line_pos: pos } }
