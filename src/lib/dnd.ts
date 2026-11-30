export const DRAG_TYPE = 'application/x-inflora-order'

/**
 * Manual position (higher = nearer the top). Orders nobody has positioned yet have no key and
 * count as Infinity, so brand-new orders land at the top while keeping the order the backend sent.
 */
export const sortKey = (o: { board: { sort_key?: number } }) => o.board.sort_key ?? Infinity

export const byManualOrder = (a: { board: { sort_key?: number } }, b: { board: { sort_key?: number } }) => {
  const ka = sortKey(a), kb = sortKey(b)
  return ka === kb ? 0 : kb > ka ? 1 : -1 // stable: ties keep backend order
}

/** New sort_keys needed after moving `dragId` to `index` in the visible list (only the changed ones). */
export function computeReorder<T extends { id: string; board: { sort_key?: number } }>(
  visible: T[], dragId: string, targetId: string, before: boolean,
): Record<string, number> {
  const STEP = 1000
  const ids = visible.map((o) => o.id).filter((id) => id !== dragId)
  const i = ids.indexOf(targetId)
  if (i < 0 || !visible.some((o) => o.id === dragId)) return {}
  ids.splice(before ? i : i + 1, 0, dragId)
  const byId = new Map(visible.map((o) => [o.id, o]))
  const j = ids.indexOf(dragId)
  const kA = j > 0 ? sortKey(byId.get(ids[j - 1])!) : undefined // neighbour above (larger key)
  const kB = j < ids.length - 1 ? sortKey(byId.get(ids[j + 1])!) : undefined // neighbour below

  let key: number | null = null
  if (kB === undefined) { if (kA !== undefined && kA !== Infinity) key = kA - STEP }
  else if (kB !== Infinity) {
    if (kA === undefined || kA === Infinity) key = kB + STEP
    else if (kA - kB > 1e-6) key = (kA + kB) / 2
  }
  if (key !== null) return { [dragId]: key }

  // Fallback: renumber the whole visible list so the new order is explicit.
  const base = Date.now()
  const out: Record<string, number> = {}
  ids.forEach((id, idx) => {
    const k = base - idx * STEP
    if (byId.get(id)!.board.sort_key !== k) out[id] = k
  })
  return out
}
