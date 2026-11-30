import { Flower2 } from 'lucide-react'

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="col-span-full flex flex-col items-center text-center py-20 text-stone-500">
      <Flower2 size={48} className="text-brand-500/60 mb-3" />
      <p className="font-medium text-stone-700">{title}</p>
      {hint && <p className="text-sm mt-1">{hint}</p>}
    </div>
  )
}
