import { useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Minus, Plus, Printer } from 'lucide-react'
import type { LineItem, Order } from '../types/order'
import { CARD_MARGIN_MM, CARD_TEMPLATES, CARD_WIDTH_MM, getCardMessage, getTemplate, guessTemplate, type CardKey } from '../lib/cards'
import { Modal } from './Modal'

const FONT = `Baskerville, 'Baskerville Old Face', 'Libre Baskerville', Georgia, serif`

function CardSheet({ templateKey, message, number, messagePt }: { templateKey: CardKey; message: string; number: string; messagePt?: number }) {
  const t = getTemplate(templateKey)
  return (
    <div style={{ position: 'relative', width: `${CARD_WIDTH_MM}mm`, height: `${t.heightMm}mm`, background: '#fff', color: '#101010', fontFamily: FONT, overflow: 'hidden' }}>
      {t.image && <img src={new URL(t.image.src, window.location.href).href} alt="" style={{ position: 'absolute', left: `${CARD_MARGIN_MM}mm`, top: `${t.image.topMm}mm`, width: `${t.image.widthMm}mm`, height: `${t.image.heightMm}mm` }} />}
      <div style={{ position: 'absolute', left: `${CARD_MARGIN_MM}mm`, right: `${CARD_MARGIN_MM}mm`, top: `${t.messageTopMm}mm`, textAlign: 'center', fontSize: `${messagePt ?? t.messagePt}pt`, lineHeight: 1.25, whiteSpace: 'pre-wrap' }}>{message}</div>
      <div style={{ position: 'absolute', right: `${CARD_MARGIN_MM}mm`, bottom: '8mm', textAlign: 'right', fontSize: `${t.numberPt}pt` }}>{number}</div>
    </div>
  )
}

/**
 * Prints the card from its own hidden iframe whose document is exactly the card: the page is
 * declared as 100 mm x template height with no margins, so the print dialog gets a card-sized
 * page (like the .docx templates) instead of a Letter/A4 page with the card in a corner.
 */
function printCard(templateKey: CardKey, message: string, number: string, messagePt: number) {
  const t = getTemplate(templateKey)
  const size = `${CARD_WIDTH_MM}mm ${t.heightMm}mm`
  const body = renderToStaticMarkup(<CardSheet templateKey={templateKey} message={message} number={number} messagePt={messagePt} />)
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Tarjeta ${number}</title>
<style>
  @page { size: ${size}; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; width: ${CARD_WIDTH_MM}mm; height: ${t.heightMm}mm; overflow: hidden; background: #fff; }
</style></head><body>${body}</body></html>`

  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(frame)
  const doc = frame.contentDocument!
  doc.open()
  doc.write(html)
  doc.close()

  const settle = (img: HTMLImageElement) =>
    img.complete ? Promise.resolve() : new Promise<void>((r) => { img.onload = img.onerror = () => r() })
  const timeout = new Promise<void>((r) => setTimeout(r, 8000))
  Promise.race([Promise.all(Array.from(doc.images).map(settle)), timeout]).then(() => {
    frame.contentWindow!.focus()
    frame.contentWindow!.print()
    setTimeout(() => frame.remove(), 60_000)
  })
}

export function PrintCardModal({ order, item, onClose }: { order: Order; item?: LineItem; onClose: () => void }) {
  const [templateKey, setTemplateKey] = useState<CardKey>(guessTemplate(order, item))
  const [message, setMessage] = useState(getCardMessage(order))
  const t = getTemplate(templateKey)
  // Message-only font size; null = the template's own size. Resets when the template changes.
  const [sizeAdj, setSizeAdj] = useState<{ key: CardKey; pt: number } | null>(null)
  const pt = sizeAdj && sizeAdj.key === templateKey ? sizeAdj.pt : t.messagePt
  const step = (d: number) => setSizeAdj({ key: templateKey, pt: Math.min(30, Math.max(6, Math.round((pt + d) * 2) / 2)) })
  const scale = 0.85

  return (
    <Modal title={`Imprimir tarjeta · ${order.name}${item ? ` · ${item.title}` : ''}`} onClose={onClose}>
      <div className="space-y-4">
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
              <CardSheet templateKey={templateKey} message={message} number={order.name} messagePt={pt} />
            </div>
          </div>
        </div>
        <button onClick={() => printCard(templateKey, message, order.name, pt)} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600"><Printer size={18} /> Imprimir</button>
      </div>
    </Modal>
  )
}
