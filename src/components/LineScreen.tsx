import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react'
import type { LineEntry } from '../lib/items'
import { entryItems, entryTag } from '../lib/items'
import type { LineSettings } from '../lib/line'
import { getRoute, routeColor, routeLabel } from '../lib/routes'
import { dateLabel, variantLabel } from '../lib/format'
import { getDeliveryInfo } from '../lib/delivery'
import { ProductImage } from './ProductImage'

// Title size by how many cards share the screen.
const TITLE = { 1: 'text-6xl', 2: 'text-5xl', 3: 'text-4xl' } as const
const VARIANT = { 1: 'text-4xl', 2: 'text-3xl', 3: 'text-2xl' } as const

export function LineScreen({ line, settings, onSettings, onClose }: {
  line: LineEntry[]; settings: LineSettings; onSettings: (p: Partial<LineSettings>) => void; onClose: () => void
}) {
  const per = settings.perScreen
  const pages = Math.max(1, Math.ceil(line.length / per))
  const [page, setPage] = useState(0)
  const [dir, setDir] = useState(1)
  const cur = Math.min(page, pages - 1)

  const go = (d: 1 | -1) => { setDir(d); setPage((p) => (Math.min(p, pages - 1) + d + pages) % pages) }
  const goRef = useRef(go)
  goRef.current = go

  // Auto-advance.
  useEffect(() => {
    if (!settings.auto || pages < 2) return
    const t = setInterval(() => goRef.current(1), Math.max(2, settings.seconds) * 1000)
    return () => clearInterval(t)
  }, [settings.auto, settings.seconds, pages, cur])

  // Real browser full screen. Runs ONCE on mount: the callbacks live in refs so re-renders
  // (clock tick, data refresh) never run this cleanup, which would exit full screen.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    let entered = !!document.fullscreenElement
    if (!entered) document.documentElement.requestFullscreen?.().then(() => { entered = true }).catch(() => {})
    const onChange = () => { if (entered && !document.fullscreenElement) onCloseRef.current() }
    document.addEventListener('fullscreenchange', onChange)
    return () => {
      document.removeEventListener('fullscreenchange', onChange)
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    }
  }, [])

  const autoRef = useRef(settings.auto)
  autoRef.current = settings.auto
  const onSettingsRef = useRef(onSettings)
  onSettingsRef.current = onSettings
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
      else if (e.key === 'ArrowRight') goRef.current(1)
      else if (e.key === 'ArrowLeft') goRef.current(-1)
      else if (e.key === ' ') { e.preventDefault(); onSettingsRef.current({ auto: !autoRef.current }) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const slice = line.slice(cur * per, cur * per + per)

  return (
    <div className="fixed inset-0 z-50 bg-stone-950 text-white flex flex-col" role="dialog" aria-modal="true" aria-label="Fila en pantalla completa">
      <div className="flex items-center gap-3 px-6 py-3">
        <span className="font-bold tracking-wide text-brand-100">INFLORA</span>
        <span className="text-stone-400">Fila · {line.length}</span>
        <div className="flex gap-1.5 ml-4">{Array.from({ length: pages }).map((_, i) => <span key={i} className={`h-2 rounded-full transition-all ${i === cur ? 'w-6 bg-white' : 'w-2 bg-stone-600'}`} />)}</div>
        <div className="ml-auto flex items-center gap-1">
          <button onClick={() => go(-1)} aria-label="Anterior" className="p-2 rounded-lg hover:bg-white/10"><ChevronLeft /></button>
          <button onClick={() => onSettings({ auto: !settings.auto })} aria-label={settings.auto ? 'Pausar' : 'Reanudar'} className="p-2 rounded-lg hover:bg-white/10">{settings.auto ? <Pause /> : <Play />}</button>
          <button onClick={() => go(1)} aria-label="Siguiente" className="p-2 rounded-lg hover:bg-white/10"><ChevronRight /></button>
          <button onClick={onClose} aria-label="Cerrar" className="p-2 rounded-lg hover:bg-white/10 ml-2"><X /></button>
        </div>
      </div>

      <div className="flex-1 min-h-0 px-6 pb-6">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div key={cur} custom={dir} className="h-full grid gap-5" style={{ gridTemplateColumns: `repeat(${per}, minmax(0, 1fr))` }}
            initial={{ opacity: 0, x: dir * 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -60 }} transition={{ duration: 0.35 }}>
            {line.length === 0 && <p className="col-span-full self-center text-center text-3xl text-stone-500">No hay pedidos en la fila</p>}
            {slice.map((e, i) => {
              const o = e.order
              const shown = entryItems(e)
              const n = cur * per + i + 1
              const route = getRoute(o)
              const d = getDeliveryInfo(o)
              return (
                <article key={e.key} className="relative rounded-3xl overflow-hidden bg-stone-800 min-h-0">
                  <ProductImage src={shown[0]?.image_url ?? ''} alt={shown[0]?.title ?? 'Pedido'} className="absolute inset-0 w-full h-full" />
                  <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />
                  <span className="absolute top-5 left-5 min-w-20 h-20 px-4 rounded-full bg-white text-stone-900 text-5xl font-extrabold flex items-center justify-center shadow-xl">{n}</span>
                  {route != null && <span className={`absolute top-5 right-5 text-2xl font-bold px-5 py-2 rounded-full shadow-xl ${routeColor(route).chip}`}>{routeLabel(route)}</span>}
                  <div className="absolute bottom-6 left-7 right-7">
                    <p className="text-xl opacity-80 mb-2">{o.name}{entryTag(e)}{d.date && ` · ${dateLabel(d.date)}`}{d.slot && ` · ${d.slot}`}</p>
                    {shown.map((l) => (
                      <div key={l.id}>
                        <h2 className={`${TITLE[per]} font-extrabold leading-tight drop-shadow-lg`}>{l.quantity > 1 && <span className="text-brand-100">{l.quantity}× </span>}{l.title}</h2>
                        {variantLabel(l) && <p className={`${VARIANT[per]} font-semibold text-brand-100 leading-tight drop-shadow-lg`}>{variantLabel(l)}</p>}
                      </div>
                    ))}
                  </div>
                </article>
              )
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
