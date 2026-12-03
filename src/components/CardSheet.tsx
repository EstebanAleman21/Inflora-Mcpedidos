import { renderToStaticMarkup } from 'react-dom/server'
import { CARD_MARGIN_MM, CARD_WIDTH_MM, getTemplate, type CardKey } from '../lib/cards'

const FONT = `Baskerville, 'Baskerville Old Face', 'Libre Baskerville', Georgia, serif`

/**
 * Everything printed on ONE card. Built in one place from one order and printed as a single
 * object, so a card's number and message can never come from two different orders.
 */
export interface CardData {
  orderId: string
  number: string   // order name, e.g. "#23408"
  message: string
  templateKey: CardKey
  messagePt: number
}

export function CardSheet({ card }: { card: CardData }) {
  const t = getTemplate(card.templateKey)
  return (
    <div style={{ position: 'relative', width: `${CARD_WIDTH_MM}mm`, height: `${t.heightMm}mm`, background: '#fff', color: '#101010', fontFamily: FONT, overflow: 'hidden' }}>
      {t.image && <img src={new URL(t.image.src, window.location.href).href} alt="" style={{ position: 'absolute', left: `${CARD_MARGIN_MM}mm`, top: `${t.image.topMm}mm`, width: `${t.image.widthMm}mm`, height: `${t.image.heightMm}mm` }} />}
      <div style={{ position: 'absolute', left: `${CARD_MARGIN_MM}mm`, right: `${CARD_MARGIN_MM}mm`, top: `${t.messageTopMm}mm`, textAlign: 'center', fontSize: `${card.messagePt}pt`, lineHeight: 1.25, whiteSpace: 'pre-wrap' }}>{card.message}</div>
      <div style={{ position: 'absolute', right: `${CARD_MARGIN_MM}mm`, bottom: '8mm', textAlign: 'right', fontSize: `${t.numberPt}pt` }}>{card.number}</div>
    </div>
  )
}

/**
 * Prints ONE card from its own hidden iframe whose document is exactly the card: the page is
 * declared as 100 mm x template height with no margins, so the print dialog gets a card-sized
 * page (like the .docx templates). Resolves once the print dialog has been opened.
 */
export function printCard(card: CardData): Promise<void> {
  const t = getTemplate(card.templateKey)
  const body = renderToStaticMarkup(<CardSheet card={card} />)
  const title = `Tarjeta ${card.number}`.replace(/[<&]/g, '')
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
  @page { size: ${CARD_WIDTH_MM}mm ${t.heightMm}mm; margin: 0; }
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
  return Promise.race([Promise.all(Array.from(doc.images).map(settle)), timeout]).then(() => {
    frame.contentWindow!.focus()
    frame.contentWindow!.print()
    setTimeout(() => frame.remove(), 60_000)
  })
}
