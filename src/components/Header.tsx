import { Search, Flower2, Sparkles, RefreshCw, FileDown, Settings, Printer } from 'lucide-react'
import { toISODate } from '../lib/format'
import { UserMenu } from './UserMenu'

export type DateFilter = 'todas' | 'hoy' | 'manana' | string // string = YYYY-MM-DD

export function Header({ now, query, onQuery, date, onDate, onSimulate, canSimulate, onRefresh, refreshing, onExportPdf, exportCount, onSettings, onPrintCards, pendingCards }: {
  now: number; query: string; onQuery: (q: string) => void; date: DateFilter; onDate: (d: DateFilter) => void; onSimulate: () => void; canSimulate: boolean; onRefresh: () => void; refreshing: boolean; onExportPdf: () => void; exportCount: number; onSettings: () => void; onPrintCards: () => void; pendingCards: number
}) {
  const chip = (key: DateFilter, label: string) => (
    <button key={key} onClick={() => onDate(key)} className={`px-3 py-1.5 rounded-full text-sm font-medium ${date === key ? 'bg-brand-700 text-white' : 'bg-white text-stone-700 hover:bg-stone-200'}`}>{label}</button>
  )
  const custom = date !== 'todas' && date !== 'hoy' && date !== 'manana'
  return (
    <header className="space-y-3">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-brand-700">
          <Flower2 size={28} />
          <span className="text-xl font-bold tracking-wide">INFLORA</span>
          <span className="hidden sm:inline text-stone-500 font-normal text-sm">Pedidos</span>
        </div>
        <div className="ml-auto flex items-center gap-3 flex-wrap justify-end">
          {canSimulate && (
            <button onClick={onSimulate} className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 hover:bg-amber-200" title="Simula un pedido nuevo entrando desde Shopify">
              <Sparkles size={14} /> Pedido demo
            </button>
          )}
          <button onClick={onRefresh} disabled={refreshing} title="Traer pedidos nuevos de Shopify" className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full bg-white text-stone-700 hover:bg-stone-200 disabled:opacity-60 shadow-sm">
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> {refreshing ? 'Actualizando…' : 'Actualizar'}
          </button>
          <button onClick={onPrintCards} title="Imprimir tarjetas del día, de una ruta o seleccionadas" className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full bg-white text-stone-700 hover:bg-stone-200 shadow-sm">
            <Printer size={14} /> Tarjetas{pendingCards > 0 && <span className="ml-0.5 text-xs font-bold px-1.5 rounded-full bg-amber-100 text-amber-800">{pendingCards}</span>}
          </button>
          <button onClick={onExportPdf} disabled={exportCount === 0} title="Exportar los pedidos que se ven a PDF" className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full bg-white text-stone-700 hover:bg-stone-200 disabled:opacity-60 shadow-sm">
            <FileDown size={14} /> PDF ({exportCount})
          </button>
          <time className="tabular-nums font-semibold text-stone-700 text-lg">
            {new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit' }).format(now)}
          </time>
          <button onClick={onSettings} aria-label="Ajustes" title="Ajustes" className="p-2 -ml-1 rounded-full text-stone-500 hover:bg-stone-200"><Settings size={18} /></button>
          <UserMenu />
        </div>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <label className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Buscar por # pedido, cliente o destinatario…" className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-white border border-stone-200 focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </label>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-stone-500">Entrega:</span>
          {chip('hoy', 'Hoy')}{chip('manana', 'Mañana')}{chip('todas', 'Todas')}
          <input type="date" value={custom ? date : ''} onChange={(e) => onDate(e.target.value || 'todas')} max={toISODate(new Date(now + 365 * 864e5))} className={`px-2 py-1.5 rounded-full text-sm border ${custom ? 'border-brand-700 bg-brand-50' : 'border-stone-200 bg-white'}`} aria-label="Fecha de entrega" />
        </div>
      </div>
    </header>
  )
}
