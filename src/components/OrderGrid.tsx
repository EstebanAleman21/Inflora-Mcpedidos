import { AnimatePresence } from 'framer-motion'
import type { LineItem, Order } from '../types/order'
import { OrderCard } from './OrderCard'
import { CardSkeleton } from './CardSkeleton'
import { EmptyState } from './EmptyState'

export function OrderGrid({ orders, loading, now, emptyTitle, linePos, handlers }: {
  orders: Order[]; linePos: Record<string, number>; loading: boolean; now: number; emptyTitle: string
  handlers: { open: (o: Order) => void; edit: (o: Order) => void; route: (o: Order) => void; line: (o: Order, li?: LineItem) => void; advance: (o: Order, li?: LineItem) => void; dismiss: (o: Order) => void; restore: (o: Order) => void }
}) {
  return (
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {loading && Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
      {!loading && orders.length === 0 && <EmptyState title={emptyTitle} hint="Prueba con otro filtro o fecha de entrega." />}
      <AnimatePresence mode="popLayout">
        {!loading && orders.map((o) => (
          <OrderCard key={o.id} order={o} now={now}
            onOpen={() => handlers.open(o)} onEdit={() => handlers.edit(o)} onRoute={() => handlers.route(o)} onLine={(li) => handlers.line(o, li)} linePos={linePos} onAdvance={(li) => handlers.advance(o, li)}
            onDismiss={() => handlers.dismiss(o)} onRestore={() => handlers.restore(o)} />
        ))}
      </AnimatePresence>
    </div>
  )
}
