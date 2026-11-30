import type { Order } from '../types/order'
import { getDeliveryInfo } from './delivery'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * Opens the browser print dialog with a clean sheet: one block per order, each product with
 * its image + name/variant. The user picks "Guardar como PDF" as destination.
 */
export function exportOrdersPdf(orders: Order[], subtitle: string) {
  const sorted = [...orders].sort((a, b) => {
    const sa = getDeliveryInfo(a).slot, sb = getDeliveryInfo(b).slot
    return sa.localeCompare(sb) || a.name.localeCompare(b.name, undefined, { numeric: true })
  })

  const blocks = sorted
    .map((o) => {
      const { slot } = getDeliveryInfo(o)
      const items = o.line_items
        .map(
          (li) => `
        <div class="item">
          ${li.image_url ? `<img src="${esc(li.image_url)}" alt="">` : '<div class="noimg"></div>'}
          <div class="txt">
            <div class="title">${esc(li.title)}</div>
            ${li.variant_title ? `<div class="variant">${esc(li.variant_title)}</div>` : ''}
            <div class="qty">× ${li.quantity}</div>
          </div>
        </div>`,
        )
        .join('')
      return `
      <section class="order">
        <div class="head"><b>${esc(o.name)}</b><span>${esc(o.shipping_address.name)}${slot ? ` · ${esc(slot)}` : ''}</span></div>
        <div class="items">${items}</div>
      </section>`
    })
    .join('')

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Pedidos INFLORA</title>
<style>
  @page { margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #1c1917; margin: 0; }
  h1 { font-size: 18px; margin: 0 0 2px; }
  .sub { color: #78716c; font-size: 12px; margin-bottom: 12px; }
  .order { border: 1px solid #d6d3d1; border-radius: 8px; margin-bottom: 10px; break-inside: avoid; }
  .head { display: flex; justify-content: space-between; background: #f5f5f4; padding: 6px 10px; font-size: 13px; border-radius: 8px 8px 0 0; }
  .items { display: flex; flex-wrap: wrap; gap: 10px; padding: 10px; }
  .item { display: flex; gap: 8px; width: calc(50% - 5px); align-items: center; }
  .item img, .noimg { width: 70px; height: 70px; object-fit: cover; border-radius: 6px; background: #f5f5f4; flex: none; }
  .title { font-weight: 600; font-size: 13px; }
  .variant { font-size: 12px; color: #57534e; }
  .qty { font-size: 12px; color: #78716c; }
</style></head><body>
<h1>INFLORA · Pedidos</h1>
<div class="sub">${esc(subtitle)} · ${sorted.length} pedido${sorted.length === 1 ? '' : 's'}</div>
${blocks || '<p>Sin pedidos.</p>'}
</body></html>`

  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(frame)
  const doc = frame.contentDocument!
  doc.open()
  doc.write(html)
  doc.close()

  const imgs = Array.from(doc.images)
  const settle = (img: HTMLImageElement) =>
    img.complete ? Promise.resolve() : new Promise<void>((r) => { img.onload = img.onerror = () => r() })
  const timeout = new Promise<void>((r) => setTimeout(r, 8000))
  Promise.race([Promise.all(imgs.map(settle)), timeout]).then(() => {
    frame.contentWindow!.focus()
    frame.contentWindow!.print()
    setTimeout(() => frame.remove(), 60_000)
  })
}
