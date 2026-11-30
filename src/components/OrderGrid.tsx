import { AnimatePresence } from 'framer-motion'
import type { Order } from '../types/order'
import { OrderCard } from './OrderCard'
import { CardSkeleton } from './CardSkeleton'
import { EmptyState } from './EmptyState'

export function OrderGrid({ orders, loading, now, emptyTitle, handlers }: {
  orders: Order[]; loading: boolean; now: number; emptyTitle: string
  handlers: { open: (o: Order) => void; edit: (o: Order) => void; route: (o: Order) => void; advance: (o: Order) => void; dismiss: (o: Order) => void; restore: (o: Order) => void; reorder: (dragId: string, targetId: string, before: boolean) => void }
}) {
  return (
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {loading && Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
      {!loading && orders.length === 0 && <EmptyState title={emptyTitle} hint="Prueba con otro filtro o fecha de entrega." />}
      <AnimatePresence mode="popLayout">
        {!loading && orders.map((o) => (
          <OrderCard key={o.id} order={o} now={now}
            onOpen={() => handlers.open(o)} onEdit={() => handlers.edit(o)} onRoute={() => handlers.route(o)} onAdvance={() => handlers.advance(o)}
            onDismiss={() => handlers.dismiss(o)} onRestore={() => handlers.restore(o)} onReorder={(dragId, before) => handlers.reorder(dragId, o.id, before)} />
        ))}
      </AnimatePresence>
    </div>
  )
}
