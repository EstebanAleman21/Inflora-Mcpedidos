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
      {t.image && <img src={new URL(t.image.src, window.location.href).href} alt="" style={{ position: 'absolute', left: `${t.image.leftMm ?? CARD_MARGIN_MM}mm`, top: `${t.image.topMm}mm`, width: `${t.image.widthMm}mm`, height: `${t.image.heightMm}mm` }} />}
      <div style={{ position: 'absolute', left: `${CARD_MARGIN_MM}mm`, right: `${CARD_MARGIN_MM}mm`, top: `${t.messageTopMm}mm`, textAlign: 'center', fontSize: `${card.messagePt}pt`, lineHeight: 1.25, whiteSpace: 'pre-wrap' }}>{card.message}</div>
      <div style={{ position: 'absolute', right: `${CARD_MARGIN_MM}mm`, bottom: '8mm', textAlign: 'right', fontSize: `${t.numberPt}pt` }}>{card.number}</div>
    </div>
  )
}

/**
 * Prints one or many cards as ONE document, one card per page, in the given order.
 * Every page is 100 mm x (tallest card in the batch) with no margins, so the whole job uses a
 * single paper size; shorter cards just keep their blank bottom. Each page is built from its own
 * CardData, so a page's number and message can never come from different orders.
 * Resolves once the print dialog has been opened.
 */
export function printCards(cards: CardData[]): Promise<void> {
  const pageH = Math.max(...cards.map((c) => getTemplate(c.templateKey).heightMm))
  const pages = cards
    .map((c, i) => `<section class="page${i === cards.length - 1 ? ' last' : ''}">${renderToStaticMarkup(<CardSheet card={c} />)}</section>`)
    .join('')
  const title = (cards.length === 1 ? `Tarjeta ${cards[0].number}` : `Tarjetas (${cards.length})`).replace(/[<&]/g, '')
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
  @page { size: ${CARD_WIDTH_MM}mm ${pageH}mm; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .page { width: ${CARD_WIDTH_MM}mm; height: ${pageH}mm; overflow: hidden; break-after: page; page-break-after: always; }
  .page.last { break-after: auto; page-break-after: auto; }
</style></head><body>${pages}</body></html>`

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
    setTimeout(() => frame.remove(), 120_000)
  })
}

export const printCard = (card: CardData) => printCards([card])
