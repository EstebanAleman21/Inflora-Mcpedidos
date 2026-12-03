import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'

export function Modal({ title, onClose, children, side = false, wide = false }: { title: string; onClose: () => void; children: ReactNode; side?: boolean; wide?: boolean }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  // Portal to <body>: inside the app root, its `space-y-*` bottom margin shrank the fixed overlay
  // and left an uncovered strip at the bottom of the screen.
  return createPortal(
    <div className="fixed inset-0 z-40 flex" role="dialog" aria-modal="true" aria-label={title}>
      <motion.div className="absolute inset-0 bg-stone-900/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        className={`relative bg-white shadow-2xl flex flex-col max-h-full ${side ? 'ml-auto w-full max-w-xl h-full' : `m-auto w-full ${wide ? 'max-w-4xl' : 'max-w-lg'} rounded-2xl max-h-[92vh]`}`}
        initial={side ? { x: 60, opacity: 0 } : { y: 20, opacity: 0 }}
        animate={{ x: 0, y: 0, opacity: 1 }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Cerrar" className="p-2 -m-2 rounded-lg hover:bg-stone-100"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto p-5 flex-1">{children}</div>
      </motion.div>
    </div>,
    document.body,
  )
}
