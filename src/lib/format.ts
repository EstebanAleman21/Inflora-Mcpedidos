// Change these two constants to switch locale/currency everywhere.
export const LOCALE = 'es-MX'
export const DEFAULT_CURRENCY = 'MXN'

export function money(n: number, currency = DEFAULT_CURRENCY) {
  return new Intl.NumberFormat(LOCALE, { style: 'currency', currency, maximumFractionDigits: 0 }).format(n)
}

export function dateLabel(isoDate: string) {
  const d = new Date(isoDate + 'T12:00:00')
  return new Intl.DateTimeFormat(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' }).format(d)
}

export function timeLabel(iso: string) {
  return new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

/** "3 dic, 14:26" from an ISO timestamp, in local time. */
export function dateTimeLabel(iso: string) {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

export function toISODate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function waLink(phone: string) {
  return `https://wa.me/${phone.replace(/\D/g, '')}`
}

/** Variant name (e.g. "Grande · Rojo"). Shopify uses "Default Title" for products without variants. */
export function variantLabel(l: { variant_title?: string | null }) {
  const v = (l.variant_title ?? '').trim()
  return v && v.toLowerCase() !== 'default title' ? v : ''
}
