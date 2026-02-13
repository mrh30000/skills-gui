import { useState } from 'react'
import { User } from 'lucide-react'
import { cn } from '../lib/utils'

interface AvatarProps {
  src: string
  alt: string
  size?: number
  className?: string
}

export default function Avatar({ src, alt, size = 40, className }: AvatarProps) {
  const [hasError, setHasError] = useState(false)

  if (hasError || !src) {
    return (
      <div
        className={cn(
          'bg-primary/10 rounded-full flex items-center justify-center shrink-0',
          className,
        )}
        style={{ width: size, height: size }}
        title={alt}
      >
        <User size={size * 0.5} className="text-primary" />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className={cn('rounded-full shrink-0', className)}
      style={{ width: size, height: size }}
      onError={() => setHasError(true)}
      loading="lazy"
    />
  )
}
