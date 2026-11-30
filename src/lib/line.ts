import type { Order } from '../types/order'

/** An order is "in line" when it has a line_pos >= 0 and is still active. */
export const inLine = (o: Order) =>
  (o.board.line_pos ?? -1) >= 0 && !o.board.dismissed && o.board.status !== 'entregado' && o.board.status !== 'cancelado'

/** The line, next-up first. */
export const lineOf = (orders: Order[]) =>
  orders.filter(inLine).sort((a, b) => a.board.line_pos! - b.board.line_pos!)

export interface LineSettings {
  perScreen: 1 | 2 | 3 // cards shown at once in full screen
  seconds: number // seconds per slide
  auto: boolean // auto-advance the slideshow
}
export const DEFAULT_LINE_SETTINGS: LineSettings = { perScreen: 3, seconds: 10, auto: true }
