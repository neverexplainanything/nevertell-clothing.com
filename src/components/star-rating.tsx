'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

type Size = 'sm' | 'md' | 'lg'

const SIZE_CLASS: Record<Size, string> = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-7 w-7',
}

type Props = {
  value: number
  // When provided the stars become an interactive 1–5 picker.
  onChange?: (value: number) => void
  size?: Size
  className?: string
  // Accessible label for the read-only (display) variant.
  label?: string
}

// Dual-purpose: a read-only rating display, or — when `onChange` is passed —
// an interactive 1–5 picker for the review form.
export function StarRating({ value, onChange, size = 'md', className, label }: Props) {
  const [hover, setHover] = useState(0)
  const sizeClass = SIZE_CLASS[size]

  if (!onChange) {
    return (
      <span
        role="img"
        aria-label={label ?? `${value} out of 5 stars`}
        className={cn('inline-flex items-center gap-0.5', className)}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            aria-hidden="true"
            className={cn(
              sizeClass,
              i <= Math.round(value) ? 'fill-current text-foreground' : 'text-muted-foreground/30'
            )}
          />
        ))}
      </span>
    )
  }

  const shown = hover || value

  return (
    <span
      className={cn('inline-flex items-center gap-1', className)}
      onMouseLeave={() => setHover(0)}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          aria-label={`${i} star${i > 1 ? 's' : ''}`}
          aria-pressed={i === value}
          onMouseEnter={() => setHover(i)}
          onFocus={() => setHover(i)}
          onBlur={() => setHover(0)}
          onClick={() => onChange(i)}
          className="rounded-sm p-0.5 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Star
            aria-hidden="true"
            className={cn(
              sizeClass,
              i <= shown ? 'fill-current text-foreground' : 'text-muted-foreground/30'
            )}
          />
        </button>
      ))}
    </span>
  )
}
