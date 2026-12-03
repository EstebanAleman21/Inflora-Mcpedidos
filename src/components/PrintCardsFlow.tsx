import { useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronRight, Minus, Plus, Printer, RotateCcw, SkipForward } from 'lucide-react'
import type { LineItem, Order } from '../types/order'
import { CARD_TEMPLATES, CARD_WIDTH_MM, getCardMessage, getTemplate, guessTemplate, type CardKey } from '../lib/cards'
import { getDeliveryInfo } from '../lib/delivery'
import { getRoute, routeColor, routeLabel } from '../lib/routes'
import { dateLabel, dateTimeLabel } from '../lib/format'
import { CardSheet, printCard, type CardData } from './CardSheet'
import { Modal } from './Modal'

/** One card to print. Only ids are kept: the order itself is always read live by id. */
export interface CardJob { orderId: string; itemId?: string }

export const jobKey = (j: CardJob) => `${j.orderId}::${j.itemId ?? ''}`

type Result = 'printed' | 'skipped'

/**
 * Goes through the cards one at a time: edit → Imprimir → "¿Salió bien?" → next.
 * Each card is its own print job and an order is only marked printed after the user confirms.
 */
export function PrintCardsFlow({ jobs, orders, onPrinted, onClose }: {
  jobs: CardJob[]; orders: Order[]; onPrinted: (order: Order) => void; onClose: () => void
}) {
  // Freeze the list when the flow opens, so a refresh can't reorder or change it mid-way.
  const [queue] = useState(jobs)
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Record<string, Result>>({})
  const single = queue.length === 1
  const done = index >= queue.length

  const finish = (r: Result) => {
    setResults((cur) => ({ ...cur, [jobKey(queue[index])]: r }))
    if (single && r === 'printed') onClose()
    else setIndex((i) => i + 1)
  }

  if (done) {
    const printed = queue.filter((j) => results[jobKey(j)] === 'printed')
    const skipped = queue.filter((j) => results[jobKey(j)] !== 'printed')
    const name = (j: CardJob) => orders.find((o) => o.id === j.orderId)?.name ?? '¿?'
    return (
      <Modal title="Tarjetas terminadas" onClose={onClose}>
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-lg font-semibold text-emerald-700"><CheckCircle2 size={22} /> {printed.length} de {queue.length} impresas</p>
          {skipped.length > 0 && (
            <div className="rounded-xl bg-amber-50 p-3 text-amber-900">
              <p className="font-semibold">Saltadas (siguen sin imprimir):</p>
              <p>{skipped.map(name).join(', ')}</p>
            </div>
          )}
          <button onClick={onClose} className="w-full py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600">Cerrar</button>
        </div>
      </Modal>
    )
  }

  const job = queue[index]
  const order = orders.find((o) => o.id === job.orderId)
  const item = order?.line_items.find((l) => l.id === job.itemId)
  const title = single ? 'Imprimir tarjeta' : `Tarjeta ${index + 1} de ${queue.length}`

  return (
    <Modal title={title} onClose={onClose}>
      {!single && (
        <div className="h-1.5 rounded-full bg-stone-100 mb-4 overflow-hidden">
          <div className="h-full bg-brand-600 transition-all" style={{ width: `${(index / queue.length) * 100}%` }} />
        </div>
      )}
      {order ? (
        // key = this job: the editor is rebuilt from scratch for every card, so nothing typed
        // for one order (message, size, template) can carry over to the next one.
        <CardStep key={jobKey(job)} order={order} item={item} last={index === queue.length - 1} single={single}
          onPrinted={() => { onPrinted(order); finish('printed') }} onSkip={() => finish('skipped')} />
      ) : (
        <div className="space-y-3">
          <p className="text-rose-700">Este pedido ya no está en la lista.</p>
          <button onClick={() => finish('skipped')} className="w-full py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium">Continuar</button>
        </div>
      )}
    </Modal>
  )
}

function CardStep({ order, item, last, single, onPrinted, onSkip }: {
  order: Order; item?: LineItem; last: boolean; single: boolean; onPrinted: () => void; onSkip: () => void
}) {
  const [templateKey, setTemplateKey] = useState<CardKey>(guessTemplate(order, item))
  const [message, setMessage] = useState(getCardMessage(order))
  const [sizeAdj, setSizeAdj] = useState<{ key: CardKey; pt: number } | null>(null)
  const [phase, setPhase] = useState<'edit' | 'printing' | 'confirm'>('edit')
  const t = getTemplate(templateKey)
  const pt = sizeAdj && sizeAdj.key === templateKey ? sizeAdj.pt : t.messagePt
  const step = (d: number) => setSizeAdj({ key: templateKey, pt: Math.min(30, Math.max(6, Math.round((pt + d) * 2) / 2)) })
  const scale = 0.85

  // The one object that is both previewed and printed: number and message always belong together.
  const card: CardData = { orderId: order.id, number: order.name, message, templateKey, messagePt: pt }

  const doPrint = async () => {
    setPhase('printing')
    try { await printCard(card) } finally { setPhase('confirm') }
  }

  const d = getDeliveryInfo(order)
  const route = getRoute(order)
  const printedAt = order.board.card_printed_at

  return (
    <div className="space-y-4">
      {/* Which order this is, big, so it can be checked against the arrangement in hand. */}
      <div className="rounded-xl border-2 border-stone-900 p-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-3xl font-extrabold tabular-nums">{order.name}</span>
          {route != null && <span className={`text-sm font-bold px-2.5 py-1 rounded-full ${routeColor(route).chip}`}>{routeLabel(route)}</span>}
          {d.slot && <span className="text-sm text-stone-600">{d.date ? `${dateLabel(d.date)} · ` : ''}{d.slot}</span>}
        </div>
        <p className="text-stone-700 mt-1">Para: <b>{order.shipping_address.name || '—'}</b></p>
        <p className="text-sm text-stone-500">{(item ? [item] : order.line_items).map((l) => `${l.quantity > 1 ? `${l.quantity}× ` : ''}${l.title}`).join(' · ')}</p>
      </div>

      {printedAt && phase === 'edit' && (
        <p className="flex items-center gap-2 text-sm rounded-lg bg-amber-50 text-amber-900 px-3 py-2"><AlertTriangle size={16} /> Esta tarjeta ya se imprimió ({dateTimeLabel(printedAt)}).</p>
      )}

      {phase === 'confirm' ? (
        <div className="space-y-3">
          <p className="text-lg font-semibold text-center">¿La tarjeta <span className="tabular-nums">{order.name}</span> salió bien?</p>
          <div className="flex gap-2">
            <button onClick={doPrint} className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium flex items-center gap-2"><RotateCcw size={16} /> Reimprimir</button>
            <button onClick={() => setPhase('edit')} className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium">Editar</button>
            <button onClick={onPrinted} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600">
              Sí{single ? ', listo' : last ? ', terminar' : ', siguiente'} <ChevronRight size={18} />
            </button>
          </div>
        </div>
      ) : (
        <>
          <label className="block">
            <span className="text-sm font-medium text-stone-700">Plantilla</span>
            <select className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2" value={templateKey} onChange={(e) => setTemplateKey(e.target.value as CardKey)}>
              {CARD_TEMPLATES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="flex items-center justify-between text-sm font-medium text-stone-700">
              Mensaje (texto que se imprimirá)
              <span className="flex items-center gap-1.5" onClick={(e) => e.preventDefault()}>
                <button type="button" onClick={() => step(-0.5)} aria-label="Reducir texto" className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200"><Minus size={14} /></button>
                <span className="w-12 text-center tabular-nums text-stone-600">{pt} pt</span>
                <button type="button" onClick={() => step(0.5)} aria-label="Aumentar texto" className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200"><Plus size={14} /></button>
              </span>
            </span>
            <textarea rows={4} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Este pedido no tiene mensaje" />
          </label>
          <div className="flex justify-center bg-stone-100 rounded-xl p-3 overflow-hidden">
            <div style={{ width: `calc(${CARD_WIDTH_MM}mm * ${scale})`, height: `calc(${t.heightMm}mm * ${scale})` }}>
              <div className="shadow-md" style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
                <CardSheet card={card} />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {!single && <button onClick={onSkip} className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium flex items-center gap-2"><SkipForward size={16} /> Saltar</button>}
            <button onClick={doPrint} disabled={phase === 'printing'} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600 disabled:opacity-60">
              <Printer size={18} /> {phase === 'printing' ? 'Abriendo impresión…' : `Imprimir ${order.name}`}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
