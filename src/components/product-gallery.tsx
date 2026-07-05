'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLocale } from '@/lib/i18n/client'

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0)
  const { t } = useLocale()
  const count = images.length
  const hasMultiple = count > 1

  // Wrap around so the chevrons always advance the gallery.
  const go = (delta: number) => setActive((i) => (i + delta + count) % count)

  // Single image keeps the original full-bleed layout — no controls needed.
  if (!hasMultiple) {
    return (
      <div className="relative overflow-hidden rounded-xl bg-muted aspect-[3/4]">
        <Image
          src={images[0]}
          alt={`${name} - ${t.product.imageXOfY.replace('{n}', '1').replace('{total}', '1')}`}
          fill
          className="object-cover"
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
        />
      </div>
    )
  }

  return (
    <div
      className="flex flex-col gap-3"
      role="group"
      aria-roledescription="carousel"
      aria-label={t.product.imageGalleryLabel}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          go(-1)
        } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          go(1)
        }
      }}
    >
      {/* Main image */}
      <div className="relative overflow-hidden rounded-xl bg-muted aspect-[3/4] group">
        {images.map((src, i) => (
          <Image
            key={i}
            src={src}
            alt={`${name} - ${t.product.imageXOfY
              .replace('{n}', String(i + 1))
              .replace('{total}', String(count))}`}
            fill
            className={cn(
              'object-cover transition-opacity duration-300',
              i === active ? 'opacity-100' : 'opacity-0'
            )}
            priority={i === 0}
            aria-hidden={i !== active}
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        ))}

        <button
          type="button"
          onClick={() => go(-1)}
          aria-label={t.product.previousImage}
          className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-background/80 text-foreground shadow-sm backdrop-blur transition-opacity hover:bg-background focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label={t.product.nextImage}
          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-background/80 text-foreground shadow-sm backdrop-blur transition-opacity hover:bg-background focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div
          aria-live="polite"
          className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur"
        >
          {t.product.imageXOfY.replace('{n}', String(active + 1)).replace('{total}', String(count))}
        </div>
      </div>

      {/* Thumbnails */}
      <div className="grid grid-cols-5 gap-2">
        {images.map((src, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setActive(i)}
            aria-label={t.product.viewImageX.replace('{n}', String(i + 1))}
            aria-current={i === active}
            className={cn(
              'relative overflow-hidden rounded-md bg-muted aspect-square transition-all',
              i === active
                ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
                : 'opacity-60 hover:opacity-100'
            )}
          >
            <Image
              src={src}
              alt=""
              fill
              className="object-cover"
              sizes="(max-width: 768px) 20vw, 10vw"
            />
          </button>
        ))}
      </div>
    </div>
  )
}
