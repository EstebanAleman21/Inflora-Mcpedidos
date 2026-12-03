import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Modal } from './Modal'

export function SettingsModal({ onClose, onBackfill }: { onClose: () => void; onBackfill: () => Promise<number> }) {
  const [state, setState] = useState<{ kind: 'idle' } | { kind: 'busy' } | { kind: 'ok'; n: number } | { kind: 'err' }>({ kind: 'idle' })
  const run = async () => {
    setState({ kind: 'busy' })
    try { setState({ kind: 'ok', n: await onBackfill() }) } catch { setState({ kind: 'err' }) }
  }
  return (
    <Modal title="Ajustes" onClose={onClose}>
      <div className="space-y-3">
        <div>
          <p className="font-semibold">Sincronización completa con Shopify</p>
          <p className="text-sm text-stone-500">Vuelve a leer todos los pedidos de los últimos días y actualiza sus datos (notas, mensajes, productos). Úsalo si algo no se actualiza con «Actualizar».</p>
        </div>
        <button onClick={run} disabled={state.kind === 'busy'} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-700 text-white font-medium hover:bg-brand-600 disabled:opacity-60">
          <RefreshCw size={16} className={state.kind === 'busy' ? 'animate-spin' : ''} /> {state.kind === 'busy' ? 'Sincronizando… (puede tardar)' : 'Sincronizar todo'}
        </button>
        {state.kind === 'ok' && <p className="text-sm text-emerald-700">✓ Listo: {state.n} {state.n === 1 ? 'pedido actualizado' : 'pedidos actualizados'}.</p>}
        {state.kind === 'err' && <p className="text-sm text-rose-700">No se pudo sincronizar. Inténtalo de nuevo en un momento.</p>}
      </div>
    </Modal>
  )
}
