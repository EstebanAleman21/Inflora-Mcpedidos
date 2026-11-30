import type { BoardStatus } from '../types/order'
import { STATUS_META } from '../lib/status'

export type TabKey = 'todos' | 'fila' | BoardStatus | 'descartados'
const TABS: { key: TabKey; label: string; dot?: string }[] = [
  { key: 'todos', label: 'Todos' },
  { key: 'fila', label: 'Fila' },
  ...(['nuevo', 'preparando', 'listo', 'en_camino', 'entregado'] as BoardStatus[]).map((s) => ({ key: s as TabKey, label: STATUS_META[s].tab, dot: STATUS_META[s].dot })),
  { key: 'descartados', label: 'Descartados' },
]

export function StatusTabs({ active, counts, onChange }: { active: TabKey; counts: Record<TabKey, number>; onChange: (k: TabKey) => void }) {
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
            className={`shrink-0 flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${on ? 'bg-stone-900 text-white shadow' : 'bg-white text-stone-700 hover:bg-stone-200'}`}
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
