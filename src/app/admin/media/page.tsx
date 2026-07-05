'use client'

import { useEffect, useRef, useState } from 'react'
import { Image as ImageIcon, Upload, Trash2, Copy, Check } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { adminListMedia, adminUploadMedia, adminDeleteMedia, type MediaItem } from '@/lib/admin-api'
import { useLocale } from '@/lib/i18n/client'

function MediaCard({ item, onDeleted }: { item: MediaItem; onDeleted: () => void }) {
  const { formatDate } = useLocale()
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(item.url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard unavailable — no-op
    }
  }

  async function destroy() {
    if (!confirm('Delete this media file? Products still hot-linking it will break.')) return
    setBusy(true)
    try {
      await adminDeleteMedia(item.id)
      onDeleted()
    } catch {
      setBusy(false)
    }
  }

  return (
    <div className="group relative rounded-xl border bg-card overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.url} alt={item.alt} className="aspect-square w-full object-cover" />
      <div className="p-2 flex items-center justify-between gap-2">
        <span className="text-[10px] text-muted-foreground truncate">
          {formatDate(item.created)}
        </span>
        <div className="flex gap-1">
          <Button size="icon-sm" variant="ghost" onClick={copyUrl} aria-label="Copy URL">
            {copied ? <Check className="text-emerald-500" /> : <Copy />}
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={destroy}
            disabled={busy}
            aria-label="Delete media"
          >
            <Trash2 />
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function MediaPage() {
  const [items, setItems] = useState<MediaItem[] | null>(null)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    adminListMedia()
      .then((rows) => {
        if (!cancelled) setItems(rows)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load media')
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setUploading(true)
    setError('')
    try {
      for (const file of Array.from(files)) {
        await adminUploadMedia(file)
      }
      const rows = await adminListMedia()
      setItems(rows)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <ImageIcon className="h-5 w-5" />
            Media library
          </h2>
          <p className="text-sm text-muted-foreground">
            {items ? `${items.length} file${items.length === 1 ? '' : 's'}` : 'Loading…'}
          </p>
        </div>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <Button onClick={() => inputRef.current?.click()} disabled={uploading}>
            <Upload /> {uploading ? 'Uploading…' : 'Upload'}
          </Button>
        </div>
      </div>

      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

      {!items ? (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No media uploaded yet. Upload images here, then paste their URLs into product fields.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <MediaCard
              key={item.id}
              item={item}
              onDeleted={() => setItems((prev) => prev?.filter((x) => x.id !== item.id) ?? null)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
