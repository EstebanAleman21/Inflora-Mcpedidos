import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { FileDown, RefreshCw } from 'lucide-react'
import { dashboardApi } from '../api/dashboardApi'
import { hoursMinutes, toInput } from '../lib/attendance'
import { dateLabel, money } from '../lib/format'
import type { Dashboard, DashboardFilter, Funnel, Ranked } from '../types/dashboard'

const daysAgo = (n: number) => toInput(new Date(Date.now() - n * 864e5).toISOString()).slice(0, 10)
const field = 'rounded-xl bg-white border border-stone-200 px-3 py-2 text-sm'
const STAGE: Record<string, string> = { nuevo: 'Nuevo', preparando: 'Preparando', listo: 'Listo', en_camino: 'En camino', entregado: 'Entregado' }
const MAX_SYNC_ROUNDS = 20

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-2xl bg-white shadow-sm p-5 space-y-3 min-w-0"><h3 className="text-sm font-semibold">{title}</h3>{children}</section>
}

const Empty = ({ text = 'Sin datos en estas fechas.' }) => <p className="text-sm text-stone-500">{text}</p>

function Bars({ rows, format = String }: { rows: Ranked[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (!rows.length) return <Empty />
  return (
    <ul className="space-y-2 text-sm">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] items-center gap-2">
          <span className="truncate" title={r.label}>{r.label}</span>
          <span className="h-2.5 rounded bg-stone-100"><span className="block h-2.5 rounded bg-brand-700" style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="text-stone-600 tabular-nums">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  )
}

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="divide-y divide-stone-100 text-sm">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-2"><dt>{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}</dl>
}

function Kpi({ label, value, now, before, note }: { label: string; value: string; now?: number; before?: number; note?: string }) {
  const change = before ? Math.round((((now ?? 0) - before) / before) * 100) : null
  return (
    <div className="rounded-2xl bg-white shadow-sm p-4">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className={`text-xs ${change != null && change < 0 ? 'text-rose-800' : 'text-lime-800'}`}>{change != null ? `${change > 0 ? '+' : ''}${change}% vs. periodo anterior` : note ?? ''}</p>
    </div>
  )
}

/** Bars with the day's figures shown on hover, tap or keyboard focus. */
function DailyChart({ days }: { days: Dashboard['by_day'] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(1, ...days.map((d) => d.revenue))
  const day = active == null ? undefined : days[active]
  const count = (n?: number) => (n == null ? '' : `${n} ${n === 1 ? 'pedido' : 'pedidos'}`)
  return (
    <>
      <div aria-live="polite" className="min-h-16">
        {day ? (
          <>
            <p className="text-xs text-stone-500">{dateLabel(day.day)}</p>
            <p className="text-lg font-bold leading-6 tabular-nums">{money(day.revenue)}</p>
            {day.orders != null && <p className="text-sm text-stone-600 tabular-nums">{count(day.orders)}</p>}
          </>
        ) : <p className="text-sm text-stone-400">Pasa el cursor o toca una barra</p>}
      </div>
      <div className="flex items-stretch gap-px sm:gap-1 h-40" onMouseLeave={() => setActive(null)}>
        {/* The whole column is the target, so short and empty days can be picked too. */}
        {days.map((d, i) => (
          <button key={d.day} type="button" aria-label={`${dateLabel(d.day)}: ${money(d.revenue)}, ${count(d.orders)}`}
            onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
            className={`flex-1 min-w-0 flex items-end rounded-t ${active === i ? 'bg-stone-100' : ''}`}>
            <span className={`block w-full rounded-t ${active === i ? 'bg-amber-500' : 'bg-brand-500'}`} style={{ height: `${(d.revenue / max) * 100}%` }} />
          </button>
        ))}
      </div>
      <div className="flex justify-between text-xs text-stone-500"><span>{days[0]?.day}</span><span>{days.at(-1)?.day}</span></div>
    </>
  )
}

const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '—')

/** Admin only: sales, WhatsApp promo, operation and team. */
export function DashboardView() {
  const [filter, setFilter] = useState<DashboardFilter>({ from: daysAgo(13), to: daysAgo(0), occasion: '', zone: '', payment: '' })
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncFailed, setSyncFailed] = useState(false)
  const [round, setRound] = useState(0)

  // Bring in new data first; the numbers below reload when it finishes.
  const sync = useCallback(async () => {
    setSyncing(true); setSyncFailed(false)
    try {
      for (let i = 0; i < MAX_SYNC_ROUNDS; i++) {
        const result = await dashboardApi.sync()
        setSyncFailed(result.errors.length > 0)
        if (result.complete) break
      }
    } catch { setSyncFailed(true) }
    setSyncing(false)
    setRound((n) => n + 1)
  }, [])
  useEffect(() => { sync() }, [sync])

  useEffect(() => {
    let stale = false
    setError('')
    dashboardApi.get(filter)
      .then((d) => { if (!stale) setData(d) })
      .catch(() => { if (!stale) { setData(null); setError('No se pudo cargar el panel. Revisa las fechas.') } })
    return () => { stale = true }
  }, [filter, round])

  const download = async () => {
    try {
      const url = URL.createObjectURL(await dashboardApi.exportCsv(filter))
      Object.assign(document.createElement('a'), { href: url, download: `pedidos_${filter.from}_${filter.to}.csv` }).click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch { setError('No se pudo descargar') }
  }

  const set = (change: Partial<DashboardFilter>) => setFilter((f) => ({ ...f, ...change }))
  const select = (label: string, value: string, key: 'occasion' | 'zone', options: string[]) => (
    <label className="text-xs text-stone-500">{label}
      <select value={value} onChange={(e) => set({ [key]: e.target.value })} className={`block ${field}`}>
        <option value="">Todas</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  )
  const funnel = (f: Funnel): Ranked[] => [{ label: 'Enviados', value: f.sent }, { label: 'Entregados', value: f.delivered }, { label: 'Leídos', value: f.read }, { label: 'Compraron (7 días)', value: f.orders }]
  const { totals, previous, operation, promo, audience, team } = data ?? {}

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        {([7, 14, 30] as const).map((n) => {
          const on = filter.from === daysAgo(n - 1) && filter.to === daysAgo(0)
          return <button key={n} aria-pressed={on} onClick={() => set({ from: daysAgo(n - 1), to: daysAgo(0) })} className={on ? 'rounded-xl border border-brand-700 bg-brand-700 text-white font-semibold px-3 py-2 text-sm' : field}>{n} días</button>
        })}
        <label className="text-xs text-stone-500">Desde<input type="date" value={filter.from} max={filter.to} onChange={(e) => e.target.value && set({ from: e.target.value })} className={`block ${field}`} /></label>
        <label className="text-xs text-stone-500">Hasta<input type="date" value={filter.to} min={filter.from} onChange={(e) => e.target.value && set({ to: e.target.value })} className={`block ${field}`} /></label>
        {select('Ocasión', filter.occasion, 'occasion', data?.options.occasions ?? [])}
        {select('Zona', filter.zone, 'zone', data?.options.zones ?? [])}
        <label className="text-xs text-stone-500">Pago
          <select value={filter.payment} onChange={(e) => set({ payment: e.target.value as DashboardFilter['payment'] })} className={`block ${field}`}>
            <option value="">Todos</option><option value="paid">Pagado</option><option value="pending">Pendiente</option><option value="refunded">Reembolsado</option>
          </select>
        </label>
        <button onClick={sync} disabled={syncing} className={`${field} flex items-center gap-1.5 disabled:opacity-60`}><RefreshCw size={14} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Actualizando…' : 'Actualizar'}</button>
        <button onClick={download} disabled={!data} className={`${field} flex items-center gap-1.5 disabled:opacity-60`}><FileDown size={14} /> CSV</button>
      </div>
      {syncFailed && <p role="alert" className="rounded-xl bg-amber-100 text-amber-900 text-sm p-3">No se pudieron traer datos nuevos. Ves lo último que se guardó.</p>}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {!data && !error && <p className="text-stone-500">Cargando…</p>}

      {data && totals && (
        <>
          {!!data.errors.length && <p className="rounded-xl bg-amber-100 text-amber-900 text-sm p-3">Algunas secciones no cargaron.</p>}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            <Kpi label="Ventas cobradas" value={money(totals.revenue)} now={totals.revenue} before={previous?.revenue} note={previous ? '' : 'Sin historia para comparar'} />
            <Kpi label="Pedidos" value={String(totals.orders)} now={totals.orders} before={previous?.orders} note={totals.cancelled ? `${totals.cancelled} cancelados` : ''} />
            <Kpi label="Ticket promedio" value={money(totals.average)} now={totals.average} before={previous?.average} />
            <Kpi label="Entregas a tiempo" value={operation ? percent(operation.on_time, operation.delivered) : '—'} note={operation ? `${operation.on_time} de ${operation.delivered} entregadas` : ''} />
            <Kpi label="Ventas por promo" value={promo ? money(promo.revenue) : '—'} note={promo ? `${promo.orders} pedidos` : ''} />
          </div>

          <div className="grid lg:grid-cols-[2fr_1fr] gap-4">
            <Card title="Ventas por día">
              <DailyChart days={data.by_day} />
            </Card>
            <Card title="Requiere atención">
              {operation ? <Rows rows={[['Pedidos con pago pendiente', operation.pending_payment], ['Entregas de hoy sin ruta', operation.today_without_route], ['Recordatorios fallidos', promo?.failed ?? '—'], ['Entregas en los próximos 7 días', operation.next_7_days]]} /> : <Empty text="No disponible." />}
            </Card>
          </div>
          <div className="grid lg:grid-cols-3 gap-4">
            <Card title="Ventas por ocasión"><Bars rows={data.by_occasion} format={money} /></Card>
            <Card title="Productos más vendidos"><Bars rows={data.products} /></Card>
            <Card title="Pedidos por zona"><Bars rows={data.zones} /></Card>
          </div>

          <h2 className="text-lg font-bold pt-2">Promo por WhatsApp</h2>
          <div className="grid lg:grid-cols-2 gap-4">
            <Card title="Embudo de recordatorios">{promo?.sent ? <Bars rows={funnel(promo)} /> : <Empty text={promo ? 'No se enviaron recordatorios en estas fechas.' : 'No disponible.'} />}</Card>
            <Card title="Plantillas">
              {promo?.templates.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="text-left text-stone-500">{['Plantilla', 'Enviados', 'Leídos', 'Compras', 'Ventas'].map((h) => <th key={h} className="py-1 pr-3 font-medium">{h}</th>)}</tr></thead>
                    <tbody>{promo.templates.map((t) => <tr key={t.template} className="border-t border-stone-100"><td className="py-2 pr-3">{t.template}</td><td className="pr-3">{t.sent}</td><td className="pr-3">{percent(t.read, t.sent)}</td><td className="pr-3">{t.orders}</td><td>{money(t.revenue)}</td></tr>)}</tbody>
                  </table>
                </div>
              ) : <Empty />}
            </Card>
            <Card title="Audiencia">{audience ? <Rows rows={[['Con alta registrada', audience.opted_in], ['Dados de baja', audience.opted_out]]} /> : <Empty text="No disponible." />}</Card>
            <Card title="Recordatorios programados">{audience ? <Bars rows={audience.scheduled_weeks.map((value, i) => ({ label: ['Esta semana', 'Próxima semana', 'En 2 semanas', 'En 3 semanas'][i], value }))} /> : <Empty text="No disponible." />}</Card>
          </div>
          <p className="text-xs text-stone-500">“Compraron” cuenta pedidos pagados del mismo cliente o teléfono hasta 7 días después del mensaje; algunos habrían comprado de todos modos.</p>

          <h2 className="text-lg font-bold pt-2">Clientes y operación</h2>
          <div className="grid lg:grid-cols-3 gap-4">
            <Card title="Clientes (pedidos)"><Bars rows={[{ label: 'Nuevos', value: data.customers.new }, { label: 'Recurrentes', value: data.customers.returning }]} /></Card>
            <Card title="Tiempo medio por etapa">{operation ? <Rows rows={operation.stages.map((s) => [`${STAGE[s.from]} → ${STAGE[s.to]}`, s.minutes == null ? '—' : hoursMinutes(s.minutes)])} /> : <Empty text="No disponible." />}</Card>
            <Card title="Equipo">{team ? <Rows rows={[['En turno ahora', `${team.on_shift} de ${team.people}`], ['Horas esta semana', hoursMinutes(team.week_minutes)], ['Extra (+48 h)', hoursMinutes(team.extra_minutes)]]} /> : <Empty text="No disponible." />}</Card>
          </div>
          <p className="text-xs text-stone-500">{data.history_from && `Historia guardada desde ${data.history_from}. `}{data.synced_at && `Pedidos actualizados el ${toInput(data.synced_at).replace('T', ' a las ')}.`}</p>
        </>
      )}
    </div>
  )
}
