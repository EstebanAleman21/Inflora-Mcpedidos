export function CardSkeleton() {
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm animate-pulse">
      <div className="h-40 bg-stone-200" />
      <div className="p-4 space-y-3">
        <div className="h-4 w-2/3 bg-stone-200 rounded" />
        <div className="h-3 w-1/2 bg-stone-200 rounded" />
        <div className="h-10 bg-stone-200 rounded-xl" />
      </div>
    </div>
  )
}
