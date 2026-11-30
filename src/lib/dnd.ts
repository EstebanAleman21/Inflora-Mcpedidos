export const DRAG_TYPE = 'application/x-inflora-order'

/** Manual position. Defaults to creation time; list is sorted by this, descending. */
export const sortKey = (o: { created_at: string; board: { sort_key?: number } }) =>
  o.board.sort_key ?? Date.parse(o.created_at)
