import { useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Minus, Pencil, Plus, Printer, RotateCcw, SkipForward } from 'lucide-react'
import type { LineItem, Order } from '../types/order'
import { CARD_TEMPLATES, CARD_WIDTH_MM, getCardMessage, getTemplate, guessTemplate, type CardKey } from '../lib/cards'
import { getDeliveryInfo } from '../lib/delivery'
import { getRoute, routeColor, routeLabel } from '../lib/routes'
import { dateLabel, dateTimeLabel } from '../lib/format'
import { CardSheet, printCards, type CardData } from './CardSheet'
import { Modal } from './Modal'

/** One card to print. Only ids are kept: the order itself is always read live by id. */
export interface CardJob { orderId: string; itemId?: string }

export const jobKey = (j: CardJob) => `${j.orderId}::${j.itemId ?? ''}`

/** What the user chose for one card (template, message, size). Message edits are NOT saved to the order. */
interface Draft { templateKey: CardKey; message: string; pt: number }

const initialDraft = (order: Order, item?: LineItem): Draft => {
  const templateKey = guessTemplate(order, item)
  return { templateKey, message: getCardMessage(order), pt: getTemplate(templateKey).messagePt }
}

/**
 * Goes through the cards: one edit screen per card ("Siguiente" / "Saltar"), then a review of the
 * whole batch and ONE print action that produces a single document with one card per page.
 * Orders are marked printed only after the user confirms which cards came out right.
 */
export function PrintCardsFlow({ jobs, orders, onPrinted, onClose }: {
  jobs: CardJob[]; orders: Order[]; onPrinted: (order: Order) => void; onClose: () => void
}) {
  // Freeze the list when the flow opens, so a refresh can't reorder or change it mid-way.
  const [queue] = useState(jobs)
  const [index, setIndex] = useState(0)
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [skipped, setSkipped] = useState<Set<string>>(new Set())
  const [stage, setStage] = useState<'edit' | 'review' | 'printing' | 'confirm' | 'done'>('edit')
  const [ok, setOk] = useState<Set<string>>(new Set())
  const [confirmed, setConfirmed] = useState(0)
  const single = queue.length === 1

  const orderOf = (j: CardJob) => orders.find((o) => o.id === j.orderId)
  const itemOf = (j: CardJob) => orderOf(j)?.line_items.find((l) => l.id === j.itemId)
  const draftOf = (j: CardJob): Draft => drafts[jobKey(j)] ?? initialDraft(orderOf(j)!, itemOf(j))
  const cardOf = (j: CardJob): CardData => {
    const d = draftOf(j)
    return { orderId: j.orderId, number: orderOf(j)!.name, message: d.message, templateKey: d.templateKey, messagePt: d.pt }
  }
  // Cards that will be printed: not skipped, and the order still exists. Same order as the queue.
  const included = queue.filter((j) => !skipped.has(jobKey(j)) && orderOf(j))

  const saveDraft = (j: CardJob, d: Draft) => setDrafts((cur) => ({ ...cur, [jobKey(j)]: d }))
  const unskip = (j: CardJob) => setSkipped((cur) => { const n = new Set(cur); n.delete(jobKey(j)); return n })
  const next = () => (index >= queue.length - 1 ? setStage('review') : setIndex(index + 1))

  const print = async () => {
    setStage('printing')
    try { await printCards(included.map(cardOf)) } finally {
      setOk(new Set(included.map(jobKey)))   // everything starts checked; uncheck what failed
      setStage('confirm')
    }
  }
  const confirm = () => {
    const good = included.filter((j) => ok.has(jobKey(j)))
    good.forEach((j) => onPrinted(orderOf(j)!))
    setConfirmed(good.length)
    if (single) onClose(); else setStage('done')
  }

  if (stage === 'done') {
    const left = queue.filter((j) => !ok.has(jobKey(j)) || skipped.has(jobKey(j)))
    return (
      <Modal title="Tarjetas terminadas" onClose={onClose}>
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-lg font-semibold text-emerald-700"><CheckCircle2 size={22} /> {confirmed} de {queue.length} marcadas como impresas</p>
          {left.length > 0 && (
            <div className="rounded-xl bg-amber-50 p-3 text-amber-900">
              <p className="font-semibold">Siguen sin imprimir:</p>
              <p>{left.map((j) => orderOf(j)?.name ?? '¿?').join(', ')}</p>
            </div>
          )}
          <button onClick={onClose} className="w-full py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600">Cerrar</button>
        </div>
      </Modal>
    )
  }

  if (stage === 'review' || stage === 'printing' || stage === 'confirm') {
    const confirming = stage === 'confirm'
    return (
      <Modal title={confirming ? '¿Salieron bien?' : 'Revisar e imprimir'} onClose={onClose}>
        <div className="space-y-4">
          <p className="text-sm text-stone-600">
            {confirming
              ? 'Desmarca las que no salieron bien; esas seguirán como pendientes.'
              : `${included.length} tarjeta${included.length === 1 ? '' : 's'}, una por hoja, en un solo documento. Revisa cada número y mensaje antes de imprimir.`}
          </p>
          <ul className="divide-y divide-stone-100 max-h-[50vh] overflow-y-auto -mx-1">
            {included.map((j, n) => {
              const o = orderOf(j)!, c = cardOf(j), r = getRoute(o)
              return (
                <li key={jobKey(j)} className="flex items-start gap-3 px-1 py-2">
                  {confirming
                    ? <input type="checkbox" className="w-5 h-5 mt-1" checked={ok.has(jobKey(j))} onChange={() => setOk((cur) => { const s = new Set(cur); if (s.has(jobKey(j))) s.delete(jobKey(j)); else s.add(jobKey(j)); return s })} />
                    : <span className="w-6 mt-1 text-center text-xs text-stone-400 tabular-nums">{n + 1}</span>}
                  <div className="flex-1 min-w-0">
                    <p className="flex items-center gap-2 flex-wrap"><b className="text-lg tabular-nums">{o.name}</b>
                      {r != null && <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${routeColor(r).chip}`}>{routeLabel(r)}</span>}
                      <span className="text-sm text-stone-500 truncate">{o.shipping_address.name}</span></p>
                    <p className="text-sm text-stone-700 line-clamp-2 whitespace-pre-line">{c.message || <i className="text-stone-400">Sin mensaje</i>}</p>
                    <p className="text-xs text-stone-400">{getTemplate(c.templateKey).label} · {c.messagePt} pt</p>
                  </div>
                  {!confirming && <button onClick={() => { setIndex(queue.indexOf(j)); setStage('edit') }} aria-label={`Editar ${o.name}`} className="p-2 rounded-lg bg-stone-100 hover:bg-stone-200"><Pencil size={14} /></button>}
                </li>
              )
            })}
          </ul>
          {!confirming && queue.length > included.length && (
            <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-semibold">No se imprimirán:</p>
              <div className="flex flex-wrap gap-2 mt-1">
                {queue.filter((j) => !included.includes(j)).map((j) => orderOf(j)
                  ? <button key={jobKey(j)} onClick={() => unskip(j)} className="px-2 py-0.5 rounded-full bg-white border border-amber-300 hover:bg-amber-100">{orderOf(j)!.name} · incluir</button>
                  : <span key={jobKey(j)}>pedido ya no está en la lista</span>)}
              </div>
            </div>
          )}
          {confirming ? (
            <div className="flex gap-2">
              <button onClick={print} className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium flex items-center gap-2"><RotateCcw size={16} /> Reimprimir todas</button>
              <button onClick={confirm} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600">Confirmar {ok.size} impresa{ok.size === 1 ? '' : 's'} <ChevronRight size={18} /></button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => { setIndex(queue.length - 1); setStage('edit') }} className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium flex items-center gap-1"><ChevronLeft size={16} /> Atrás</button>
              <button onClick={print} disabled={stage === 'printing' || included.length === 0} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600 disabled:opacity-60">
                <Printer size={18} /> {stage === 'printing' ? 'Abriendo impresión…' : `Imprimir ${included.length} tarjeta${included.length === 1 ? '' : 's'}`}
              </button>
            </div>
          )}
        </div>
      </Modal>
    )
  }

  const job = queue[index]
  const order = orderOf(job)
  return (
    <Modal wide title={single ? 'Imprimir tarjeta' : `Tarjeta ${index + 1} de ${queue.length}`} onClose={onClose}>
      {!single && (
        <div className="h-1.5 rounded-full bg-stone-100 mb-4 overflow-hidden">
          <div className="h-full bg-brand-600 transition-all" style={{ width: `${(index / queue.length) * 100}%` }} />
        </div>
      )}
      {order ? (
        // key = this job: the editor is rebuilt from scratch for every card, so nothing typed
        // for one order (message, size, template) can carry over to the next one.
        <CardStep key={jobKey(job)} order={order} item={itemOf(job)} draft={draftOf(job)} single={single} first={index === 0} last={index === queue.length - 1}
          onNext={(d) => { saveDraft(job, d); unskip(job); if (single) setStage('review'); else next() }}
          onSkip={() => { setSkipped((cur) => new Set(cur).add(jobKey(job))); next() }}
          onBack={() => setIndex(index - 1)} />
      ) : (
        <div className="space-y-3">
          <p className="text-rose-700">Este pedido ya no está en la lista.</p>
          <button onClick={next} className="w-full py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium">Continuar</button>
        </div>
      )}
    </Modal>
  )
}

function CardStep({ order, item, draft, single, first, last, onNext, onSkip, onBack }: {
  order: Order; item?: LineItem; draft: Draft; single: boolean; first: boolean; last: boolean
  onNext: (d: Draft) => void; onSkip: () => void; onBack: () => void
}) {
  const [templateKey, setTemplateKey] = useState<CardKey>(draft.templateKey)
  const [message, setMessage] = useState(draft.message)
  // Message-only font size; null = the template's own size. Resets when the template changes.
  const [sizeAdj, setSizeAdj] = useState<{ key: CardKey; pt: number } | null>(draft.pt === getTemplate(draft.templateKey).messagePt ? null : { key: draft.templateKey, pt: draft.pt })
  const t = getTemplate(templateKey)
  const pt = sizeAdj && sizeAdj.key === templateKey ? sizeAdj.pt : t.messagePt
  const step = (d: number) => setSizeAdj({ key: templateKey, pt: Math.min(30, Math.max(6, Math.round((pt + d) * 2) / 2)) })
  const scale = 0.8

  // The one object that is both previewed and printed: number and message always belong together.
  const card: CardData = { orderId: order.id, number: order.name, message, templateKey, messagePt: pt }

  const d = getDeliveryInfo(order)
  const route = getRoute(order)
  const printedAt = order.board.card_printed_at

  const preview = (
    <div className="flex justify-center bg-stone-100 rounded-xl p-3 overflow-hidden self-start">
      <div style={{ width: `calc(${CARD_WIDTH_MM}mm * ${scale})`, height: `calc(${t.heightMm}mm * ${scale})` }}>
        <div className="shadow-md" style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          <CardSheet card={card} />
        </div>
      </div>
    </div>
  )

  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto]">
      <div className="space-y-4 min-w-0">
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

        {printedAt && (
          <p className="flex items-center gap-2 text-sm rounded-lg bg-amber-50 text-amber-900 px-3 py-2"><AlertTriangle size={16} /> Esta tarjeta ya se imprimió ({dateTimeLabel(printedAt)}).</p>
        )}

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
          <textarea rows={8} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Este pedido no tiene mensaje" />
        </label>
        <div className="flex gap-2">
          {!single && !first && <button onClick={onBack} className="px-3 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium flex items-center"><ChevronLeft size={18} /></button>}
          {!single && <button onClick={onSkip} className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 font-medium flex items-center gap-2"><SkipForward size={16} /> Saltar</button>}
          <button onClick={() => onNext({ templateKey, message, pt })} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600">
            {single ? <><Printer size={18} /> Revisar e imprimir</> : <>{last ? 'Revisar e imprimir' : 'Siguiente'} <ChevronRight size={18} /></>}
          </button>
        </div>
      </div>
      {preview}
    </div>
  )
}
