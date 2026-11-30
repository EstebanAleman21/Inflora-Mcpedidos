import { useState } from 'react'
import type { BoardStatus } from '../types/order'
import { STATUS_META } from '../lib/status'

export type TabKey = 'todos' | BoardStatus | 'descartados'
const TABS: { key: TabKey; label: string; dot?: string }[] = [
  { key: 'todos', label: 'Todos' },
  ...(['nuevo', 'preparando', 'listo', 'en_camino', 'entregado'] as BoardStatus[]).map((s) => ({ key: s as TabKey, label: STATUS_META[s].tab, dot: STATUS_META[s].dot })),
  { key: 'descartados', label: 'Descartados' },
]

export const DRAG_TYPE = 'application/x-inflora-order'

export function StatusTabs({ active, counts, onChange, onDropOrder }: { active: TabKey; counts: Record<TabKey, number>; onChange: (k: TabKey) => void; onDropOrder: (k: TabKey, orderId: string) => void }) {
  const [over, setOver] = useState<TabKey | null>(null)
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0" role="tablist">
      {TABS.map((t) => {
        const on = t.key === active
        return (
          <button
            key={t.key}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.key)}
            onDragOver={(e) => { if (t.key !== 'todos' && e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); setOver(t.key) } }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData(DRAG_TYPE); if (id) onDropOrder(t.key, id) }}
            className={`shrink-0 flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${over === t.key ? 'ring-4 ring-brand-500 scale-105 ' : ''}${on ? 'bg-stone-900 text-white shadow' : 'bg-white text-stone-700 hover:bg-stone-200'}`}
          >
            {t.dot && <span className={`w-2 h-2 rounded-full ${t.dot}`} />}
            {t.label}
            <span className={`text-xs rounded-full px-2 py-0.5 ${on ? 'bg-white/20' : 'bg-stone-100 text-stone-600'}`}>{counts[t.key] ?? 0}</span>
          </button>
        )
      })}
    </div>
  )
}
