import type { BoardStatus, LineItem, Order } from '../types/order'
import { toISODate } from '../lib/format'

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&q=70`

export const PRODUCTS = {
  rosas: { title: 'Ramo de Rosas Rojas', variant: '12 rosas', price: 129000, sku: 'RAM-ROS-12', image_url: img('photo-1490750967868-88aa4486c946') },
  tulipanes: { title: 'Tulipanes Primavera', variant: 'Mediano', price: 98000, sku: 'TUL-MED', image_url: img('photo-1487530811176-3780de880c2d') },
  girasoles: { title: 'Girasoles del Sol', variant: '8 tallos', price: 89000, sku: 'GIR-08', image_url: img('photo-1455659817273-f96807779a8a') },
  orquidea: { title: 'Orquídea Phalaenopsis', variant: 'Blanca · Maceta', price: 159000, sku: 'ORQ-BLA', image_url: img('photo-1561181286-d3fee7d55364') },
  peonias: { title: 'Peonias Rosadas', variant: 'Premium', price: 189000, sku: 'PEO-PRE', image_url: img('photo-1508610048659-a06b669e3321') },
  mixto: { title: 'Arreglo Mixto de Temporada', variant: 'Grande', price: 175000, sku: 'ARR-MIX-L', image_url: img('photo-1526047932273-341f2a7631f9') },
  lirios: { title: 'Lirios Blancos', variant: '6 tallos', price: 105000, sku: 'LIR-06', image_url: img('photo-1519378058457-4c29a0a2efac') },
  chocolates: { title: 'Caja de Chocolates', variant: '250 g', price: 45000, sku: 'ADD-CHO', image_url: img('photo-1549007994-cb92caebd54b') },
  globo: { title: 'Globo "Feliz Cumpleaños"', variant: '', price: 22000, sku: 'ADD-GLO', image_url: img('photo-1530103862676-de8c9debad1d') },
} as const

type P = keyof typeof PRODUCTS

interface Seed {
  n: number
  minsAgo: number
  status: BoardStatus
  buyer: [string, string, string]
  recipient: [string, string, string, string] // name, address, city, phone
  items: [P, number][]
  dayOffset: number
  slot: string
  message: string
  note?: string
  paid?: boolean
  route?: number
}

const SEEDS: Seed[] = [
  { n: 1051, minsAgo: 4, status: 'nuevo', buyer: ['Laura', 'Gómez', '+52 55 111 2233'], recipient: ['María Gómez', 'Cra 7 #72-41, Apto 502', 'Ciudad de México', '+52 55 555 0101'], items: [['rosas', 1], ['chocolates', 1]], dayOffset: 0, slot: '14:00-16:00', message: 'Feliz aniversario, mi amor. Te quiero siempre.', paid: true },
  { n: 1050, minsAgo: 12, status: 'nuevo', buyer: ['Andrés', 'Pardo', '+52 55 222 3344'], recipient: ['Sofía Pardo', 'Calle 100 #15-20', 'Ciudad de México', '+52 55 555 0102'], items: [['girasoles', 1]], dayOffset: 0, slot: '16:00-18:00', message: '¡Ánimo en tu nuevo trabajo!', paid: true },
  { n: 1049, minsAgo: 25, status: 'nuevo', buyer: ['Camila', 'Torres', '+52 55 333 4455'], recipient: ['Abuela Rosa', 'Cll 53 #24-10', 'Ciudad de México', '+52 55 555 0103'], items: [['lirios', 1]], dayOffset: 1, slot: '09:00-12:00', message: 'Con todo mi cariño, abuela.', note: 'Portería: dejar con el celador.', paid: true },
  { route: 1, n: 1048, minsAgo: 40, status: 'preparando', buyer: ['Julián', 'Rojas', '+52 55 444 5566'], recipient: ['Valentina Rojas', 'Av. 19 #118-30', 'Ciudad de México', '+52 55 555 0104'], items: [['peonias', 1], ['globo', 1]], dayOffset: 0, slot: '12:00-14:00', message: '¡Feliz cumpleaños, hermanita!', paid: true },
  { route: 1, n: 1047, minsAgo: 55, status: 'preparando', buyer: ['Natalia', 'Ruiz', '+52 55 555 6677'], recipient: ['Dra. Elena Ruiz', 'Clínica del Country, Cons. 804', 'Ciudad de México', '+52 55 555 0105'], items: [['orquidea', 1]], dayOffset: 0, slot: '10:00-12:00', message: 'Gracias por todo, doctora.', paid: true },
  { n: 1046, minsAgo: 75, status: 'preparando', buyer: ['Felipe', 'Castro', '+52 55 666 7788'], recipient: ['Daniela Castro', 'Cra 11 #93-07', 'Ciudad de México', '+52 55 555 0106'], items: [['tulipanes', 2]], dayOffset: 1, slot: '14:00-16:00', message: 'Para ti, que alegras mis días.', paid: false },
  { route: 2, n: 1045, minsAgo: 95, status: 'listo', buyer: ['Mónica', 'Salazar', '+52 55 777 8899'], recipient: ['Paula Salazar', 'Cll 127 #19-50, Torre 2', 'Ciudad de México', '+52 55 555 0107'], items: [['mixto', 1]], dayOffset: 0, slot: '11:00-13:00', message: 'Bienvenida a casa, pequeña Isabela 💕', paid: true },
  { route: 2, n: 1044, minsAgo: 130, status: 'listo', buyer: ['David', 'Mejía', '+52 55 888 9900'], recipient: ['Carolina Mejía', 'Cra 15 #85-33', 'Ciudad de México', '+52 55 555 0108'], items: [['rosas', 2], ['chocolates', 1]], dayOffset: 0, slot: '13:00-15:00', message: 'Perdóname. Te amo.', paid: true },
  { route: 1, n: 1043, minsAgo: 170, status: 'en_camino', buyer: ['Isabel', 'Vargas', '+52 55 999 0011'], recipient: ['Tía Marta', 'Cll 140 #11-45', 'Ciudad de México', '+52 55 555 0109'], items: [['girasoles', 1], ['globo', 1]], dayOffset: 0, slot: '10:00-12:00', message: '¡Mejórate pronto!', paid: true },
  { route: 2, n: 1042, minsAgo: 210, status: 'en_camino', buyer: ['Sebastián', 'León', '+52 55 000 1122'], recipient: ['Oficina Grupo Delta', 'Cra 9 #99-02, Piso 7', 'Ciudad de México', '+52 55 555 0110'], items: [['mixto', 1]], dayOffset: 0, slot: '09:00-11:00', message: 'Felicitaciones por el nuevo contrato.', paid: true },
  { n: 1041, minsAgo: 1500, status: 'entregado', buyer: ['Carolina', 'Díaz', '+52 55 123 4567'], recipient: ['Marcela Díaz', 'Cra 4 #26-18', 'Ciudad de México', '+52 55 555 0111'], items: [['tulipanes', 1]], dayOffset: -1, slot: '14:00-16:00', message: 'Gracias por estar siempre.', paid: true },
  { n: 1040, minsAgo: 1700, status: 'entregado', buyer: ['Ricardo', 'Peña', '+52 55 234 5678'], recipient: ['Luisa Peña', 'Cll 63 #10-12', 'Ciudad de México', '+52 55 555 0112'], items: [['rosas', 1]], dayOffset: -1, slot: '10:00-12:00', message: 'Eres lo mejor que me ha pasado.', paid: true },
  { n: 1039, minsAgo: 2900, status: 'cancelado', buyer: ['Gabriela', 'Núñez', '+52 55 345 6789'], recipient: ['Gabriela Núñez', 'Cll 80 #20-15', 'Ciudad de México', '+52 55 555 0113'], items: [['lirios', 1]], dayOffset: -1, slot: '16:00-18:00', message: '', note: 'Cliente canceló por cambio de fecha.', paid: false },
  { n: 1052, minsAgo: 2, status: 'nuevo', buyer: ['Tomás', 'Herrera', '+52 55 456 7890'], recipient: ['Clara Herrera', 'Cra 13 #60-25', 'Ciudad de México', '+52 55 555 0114'], items: [['peonias', 1], ['chocolates', 1]], dayOffset: 2, slot: '09:00-12:00', message: 'Feliz día, mamá.', paid: true },
]

function build(s: Seed): Order {
  const created = new Date(Date.now() - s.minsAgo * 60000)
  const delivery = new Date()
  delivery.setDate(delivery.getDate() + s.dayOffset)

  const line_items: LineItem[] = s.items.map(([key, quantity], i) => {
    const p = PRODUCTS[key]
    return { id: `${s.n}-${i}`, title: p.title, variant_title: p.variant, quantity, price: p.price, sku: p.sku, image_url: p.image_url }
  })
  const total = line_items.reduce((t, l) => t + l.price * l.quantity, 0) + 12000 // + envío
  const at = created.toISOString()

  return {
    id: `gid://shopify/Order/${s.n}00000`,
    name: `#${s.n}`,
    created_at: at,
    financial_status: s.paid === false ? 'pending' : 'paid',
    total_price: total,
    currency: 'MXN',
    note: s.note,
    tags: [`Entrega: ${toISODate(delivery)}`, ...(s.route ? [`Ruta: ${s.route}`] : []), ...(s.paid === false ? ['contra-entrega'] : [])],
    customer: { first_name: s.buyer[0], last_name: s.buyer[1], email: `${s.buyer[0].toLowerCase()}@example.com`, phone: s.buyer[2] },
    shipping_address: { name: s.recipient[0], address1: s.recipient[1], city: s.recipient[2], province: 'CDMX', phone: s.recipient[3] },
    line_items,
    note_attributes: [
      { name: 'DATE', value: toISODate(delivery) },
      { name: 'SLOT', value: s.slot },
      { name: 'Mensaje de tarjeta', value: s.message },
    ],
    board: {
      status: s.status,
      dismissed: false,
      internal_notes: '',
      updated_at: at,
      history: [{ status: 'nuevo', at }],
    },
  }
}

export const seedOrders = (): Order[] => SEEDS.map(build)

const DEMO_RECIPIENTS = ['Ana Beltrán', 'Jorge Silva', 'Lucía Montoya', 'Pedro Arango', 'Sara Quintero']
const KEYS = Object.keys(PRODUCTS).filter((k) => k !== 'chocolates' && k !== 'globo') as P[]

/** Fake "just arrived from Shopify" order for demo mode. */
export function randomIncomingOrder(n: number): Order {
  const r = DEMO_RECIPIENTS[n % DEMO_RECIPIENTS.length]
  return build({
    n, minsAgo: 0, status: 'nuevo',
    buyer: ['Cliente', 'Demo', '+52 55 000 0000'],
    recipient: [r, 'Cra 7 #45-10', 'Ciudad de México', '+52 55 555 0000'],
    items: [[KEYS[n % KEYS.length], 1]],
    dayOffset: 0, slot: '16:00-18:00', message: 'Con cariño 🌷', paid: true,
  })
}
