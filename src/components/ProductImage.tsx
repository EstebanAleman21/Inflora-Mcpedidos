import { useState } from 'react'
import { Flower2 } from 'lucide-react'

export function ProductImage({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (failed || !src)
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-brand-100 to-brand-50 text-brand-500 ${className}`}>
        <Flower2 size={40} />
      </div>
    )
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />
}
