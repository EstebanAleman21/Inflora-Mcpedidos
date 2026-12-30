// Shaped like the Shopify Admin REST Order resource (subset), so the Python
// backend can pass Shopify data through almost as-is.

export type BoardStatus =
  | 'nuevo'
  | 'preparando'
  | 'listo'
  | 'en_camino'
  | 'entregado'
  | 'cancelado'

export interface Customer {
  first_name: string
  last_name: string
  email: string
  phone: string
}

export interface Address {
  name: string
  address1: string
  address2?: string
  city: string
  province: string
  phone: string
}

export interface LineItem {
  id: string
  title: string
  variant_title?: string
  quantity: number
  price: number
  sku?: string
  image_url: string
  /** Shopify product tags, e.g. "tarjeta cuidado: orquidea" */
  product_tags?: string[]
}

export interface NoteAttribute {
  name: string
  value: string
}

/** Progress of one product inside a multi-item order (keyed by line item id in BoardState.items). */
export interface ItemState {
  status: BoardStatus
  /** Position of THIS item in the Fila. Unset or negative = not in line. */
  line_pos?: number
}

/** App-only state. Shopify has no field for it; the backend will persist it. */
export interface BoardState {
  status: BoardStatus
  dismissed: boolean
  internal_notes: string
  updated_at: string
  /** Position in the "Fila" (next-up line). Unset or negative = not in line. Lower = sooner. */
  line_pos?: number
  /** Per-item status / Fila. Missing item = follows the order status. Order status = least advanced item. */
  items?: Record<string, ItemState>
  /** ISO timestamp of each status change, for the timeline */
  history: { status: BoardStatus; at: string; by?: string | null }[]
  /** Username of whoever last changed the board state. */
  updated_by?: string | null
  /** ISO time the gift card was confirmed printed. Unset/null/"" = not printed. */
  card_printed_at?: string | null
}

export interface Order {
  id: string
  name: string // "#1042"
  created_at: string
  financial_status: 'paid' | 'pending' | 'refunded'
  total_price: number
  currency: string
  note?: string
  tags: string[]
  customer: Customer
  shipping_address: Address
  line_items: LineItem[]
  note_attributes: NoteAttribute[]
  board: BoardState
}

export type OrderPatch = Partial<
  Pick<Order, 'shipping_address' | 'note_attributes' | 'note' | 'tags'>
> & { board?: Partial<Omit<BoardState, 'items'>> & { items?: Record<string, { status?: BoardStatus; line_pos?: number }> } }
