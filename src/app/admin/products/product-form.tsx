'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useEffect, useId, useState, type FormEvent } from 'react'
import { Trash2, Save, ArrowLeft, X, Plus, Upload, ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
  adminUploadMedia,
  adminListCategories,
  type ProductInput,
  type Category,
} from '@/lib/admin-api'
import type { Product, ProductStatus } from '@/lib/products'

type Mode = { kind: 'create' } | { kind: 'edit'; product: Product }

const STATUSES: Array<{ value: '' | ProductStatus; label: string }> = [
  { value: '', label: 'Available (default)' },
  { value: 'available', label: 'Available' },
  { value: 'preorder', label: 'Pre-order' },
  { value: 'coming-soon', label: 'Coming soon' },
]

function emptyDraft(): ProductInput {
  return {
    slug: '',
    name: '',
    price: 0,
    originalPrice: undefined,
    category: 'men',
    subcategory: '',
    image: '',
    images: [],
    description: '',
    details: [],
    sizes: [],
    colors: [],
    stockBySize: {},
    featured: false,
    isNew: false,
    onSale: false,
    status: undefined,
    releaseDate: undefined,
  }
}

function fromProduct(p: Product): ProductInput {
  return {
    slug: p.slug,
    name: p.name,
    price: p.price,
    originalPrice: p.originalPrice,
    category: p.category,
    subcategory: p.subcategory,
    image: p.image,
    images: p.images ?? [],
    description: p.description,
    details: p.details ?? [],
    sizes: p.sizes ?? [],
    colors: p.colors ?? [],
    stockBySize: p.stockBySize ?? {},
    featured: !!p.featured,
    isNew: !!p.isNew,
    onSale: !!p.onSale,
    status: p.status,
    releaseDate: p.releaseDate,
  }
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function Field({
  label,
  children,
  hint,
}: {
  label: string
  children: React.ReactNode
  hint?: string
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  )
}

function TagList({
  values,
  onChange,
  placeholder,
}: {
  values: string[]
  onChange: (next: string[]) => void
  placeholder: string
}) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const v = draft.trim()
    if (!v) return
    if (values.includes(v)) {
      setDraft('')
      return
    }
    onChange([...values, v])
    setDraft('')
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {values.map((v) => (
          <span
            key={v}
            className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs"
          >
            {v}
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => onChange(values.filter((x) => x !== v))}
              aria-label={`Remove ${v}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
          placeholder={placeholder}
        />
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus /> Add
        </Button>
      </div>
    </div>
  )
}

function GalleryUrlInput({ onAdd }: { onAdd: (url: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <Input
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          const v = value.trim()
          if (v) {
            onAdd(v)
            setValue('')
          }
        }
      }}
      placeholder="…or paste a URL and press Enter"
      className="w-72"
    />
  )
}

function ImageThumb({
  url,
  onRemove,
  size = 'md',
}: {
  url: string
  onRemove?: () => void
  size?: 'sm' | 'md'
}) {
  const cls = size === 'sm' ? 'h-12 w-12' : 'h-20 w-20'
  return (
    <div className={`${cls} relative rounded-lg overflow-hidden border bg-muted group/thumb`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="h-full w-full object-cover" />
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute top-0.5 right-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover/thumb:opacity-100 hover:bg-black/80"
          aria-label="Remove image"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  )
}

function ImageUploader({
  onUploaded,
  multiple = false,
  children,
}: {
  onUploaded: (urls: string[]) => void
  multiple?: boolean
  children: React.ReactNode
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputId = useId()

  async function handle(files: FileList | null) {
    if (!files || files.length === 0) return
    setBusy(true)
    setError('')
    try {
      const list = Array.from(files)
      const results = await Promise.all(list.map((f) => adminUploadMedia(f)))
      onUploaded(results.map((r) => r.url))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="inline-flex h-7 items-center gap-1.5 cursor-pointer rounded-lg border border-border bg-background px-2.5 text-[0.8rem] font-medium hover:bg-muted transition-colors"
      >
        {busy ? (
          <span className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
        ) : (
          <Upload className="h-3.5 w-3.5" />
        )}
        {busy ? 'Uploading…' : children}
      </label>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          handle(e.target.files)
          e.target.value = ''
        }}
        disabled={busy}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

export function ProductForm({ mode }: { mode: Mode }) {
  const router = useRouter()
  const [draft, setDraft] = useState<ProductInput>(
    mode.kind === 'edit' ? fromProduct(mode.product) : emptyDraft()
  )
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [categories, setCategories] = useState<Category[]>([])

  useEffect(() => {
    let cancelled = false
    adminListCategories()
      .then((rows) => {
        if (!cancelled) setCategories(rows)
      })
      .catch(() => {
        // Non-fatal: the category <select> falls back to the product's current
        // value so the form still saves.
      })
    return () => {
      cancelled = true
    }
  }, [])

  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  function setStockFor(size: string, value: string) {
    const n = value === '' ? 0 : Math.max(0, Math.floor(Number(value)))
    const next = { ...(draft.stockBySize ?? {}) }
    next[size] = Number.isFinite(n) ? n : 0
    set('stockBySize', next)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!draft.slug.trim()) {
      setError('Slug is required.')
      return
    }
    if (!draft.name.trim()) {
      setError('Name is required.')
      return
    }
    if (draft.price < 0) {
      setError('Price must be ≥ 0.')
      return
    }
    setSaving(true)
    try {
      if (mode.kind === 'create') {
        await adminCreateProduct(draft)
      } else {
        await adminUpdateProduct(mode.product.id, draft)
      }
      router.push('/admin/products')
      router.refresh()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save'
      setError(msg)
      setSaving(false)
    }
  }

  async function destroy() {
    if (mode.kind !== 'edit') return
    if (!confirm(`Delete "${mode.product.name}"? This cannot be undone.`)) return
    setDeleting(true)
    try {
      await adminDeleteProduct(mode.product.id)
      router.push('/admin/products')
      router.refresh()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete'
      setError(msg)
      setDeleting(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3 w-3" /> All products
          </Link>
          <h2 className="text-xl font-semibold mt-1">
            {mode.kind === 'create' ? 'New product' : mode.product.name}
          </h2>
        </div>
        <div className="flex gap-2">
          {mode.kind === 'edit' && (
            <Button
              type="button"
              variant="destructive"
              onClick={destroy}
              disabled={saving || deleting}
            >
              <Trash2 /> {deleting ? 'Deleting…' : 'Delete'}
            </Button>
          )}
          <Button type="submit" disabled={saving || deleting}>
            <Save /> {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>

      {error && (
        <p className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Basics</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Name">
            <Input
              value={draft.name}
              onChange={(e) => {
                const name = e.target.value
                set('name', name)
                if (mode.kind === 'create' && (!draft.slug || draft.slug === slugify(draft.name))) {
                  set('slug', slugify(name))
                }
              }}
            />
          </Field>
          <Field label="Slug" hint="URL-friendly identifier — used in /products/<slug>">
            <Input value={draft.slug} onChange={(e) => set('slug', slugify(e.target.value))} />
          </Field>
          <Field label="Category" hint="Managed under Admin → Categories">
            <select
              value={draft.category}
              onChange={(e) => set('category', e.target.value)}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm dark:bg-input/30"
            >
              {/* Keep the product's existing value selectable even if its
                  category was since renamed or removed. */}
              {draft.category && !categories.some((c) => c.slug === draft.category) && (
                <option value={draft.category}>{draft.category}</option>
              )}
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Subcategory" hint='e.g. "tops", "outerwear"'>
            <Input value={draft.subcategory} onChange={(e) => set('subcategory', e.target.value)} />
          </Field>
          <Field label="Price">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={draft.price}
              onChange={(e) => set('price', Number(e.target.value))}
            />
          </Field>
          <Field label="Original price" hint="Show a strikethrough when set; leave empty otherwise">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={draft.originalPrice ?? ''}
              onChange={(e) =>
                set('originalPrice', e.target.value === '' ? undefined : Number(e.target.value))
              }
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="Description">
              <textarea
                value={draft.description}
                onChange={(e) => set('description', e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm dark:bg-input/30"
              />
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Images</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <Field label="Primary image" hint="Shown in product cards and as the default PDP image">
            <div className="flex items-start gap-3">
              {draft.image ? (
                <ImageThumb url={draft.image} onRemove={() => set('image', '')} />
              ) : (
                <div className="h-20 w-20 rounded-lg border border-dashed bg-muted/40 flex items-center justify-center text-muted-foreground">
                  <ImageIcon className="h-5 w-5" />
                </div>
              )}
              <div className="flex-1 space-y-2">
                <Input
                  value={draft.image}
                  onChange={(e) => set('image', e.target.value)}
                  placeholder="Paste image URL or upload below"
                />
                <ImageUploader onUploaded={(urls) => set('image', urls[0])} multiple={false}>
                  Upload primary image
                </ImageUploader>
              </div>
            </div>
          </Field>

          <Field
            label="Gallery"
            hint="Additional images shown on the PDP. Upload multiple at once or paste URLs."
          >
            <div className="space-y-3">
              {draft.images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {draft.images.map((url, i) => (
                    <ImageThumb
                      key={`${url}-${i}`}
                      url={url}
                      onRemove={() =>
                        set(
                          'images',
                          draft.images.filter((_, idx) => idx !== i)
                        )
                      }
                    />
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-end gap-2">
                <ImageUploader
                  onUploaded={(urls) => set('images', [...draft.images, ...urls])}
                  multiple
                >
                  Upload images
                </ImageUploader>
                <GalleryUrlInput
                  onAdd={(url) => {
                    if (!draft.images.includes(url)) set('images', [...draft.images, url])
                  }}
                />
              </div>
            </div>
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Variants & inventory</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="Sizes">
            <TagList
              values={draft.sizes}
              onChange={(next) => set('sizes', next)}
              placeholder="e.g. S, M, L, XL"
            />
          </Field>
          <Field label="Colours">
            <TagList
              values={draft.colors}
              onChange={(next) => set('colors', next)}
              placeholder="e.g. Black, White"
            />
          </Field>

          {draft.sizes.length > 0 && (
            <Field label="Stock per size">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {draft.sizes.map((size) => (
                  <label key={size} className="flex items-center gap-2 text-sm">
                    <span className="w-12 shrink-0 text-muted-foreground">{size}</span>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={draft.stockBySize?.[size] ?? 0}
                      onChange={(e) => setStockFor(size, e.target.value)}
                    />
                  </label>
                ))}
              </div>
            </Field>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details & flags</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="Product details (bullets)">
            <TagList
              values={draft.details}
              onChange={(next) => set('details', next)}
              placeholder="e.g. 100% organic cotton"
            />
          </Field>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!draft.featured}
                onChange={(e) => set('featured', e.target.checked)}
              />
              Featured
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!draft.isNew}
                onChange={(e) => set('isNew', e.target.checked)}
              />
              Mark as new
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!draft.onSale}
                onChange={(e) => set('onSale', e.target.checked)}
              />
              On sale
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!draft.earlyAccess}
                onChange={(e) => set('earlyAccess', e.target.checked)}
              />
              Early access
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Release status">
              <select
                value={draft.status ?? ''}
                onChange={(e) =>
                  set('status', (e.target.value || undefined) as ProductStatus | undefined)
                }
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm dark:bg-input/30"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Release date" hint="Used for pre-order / coming-soon countdown">
              <Input
                type="datetime-local"
                value={draft.releaseDate ? draft.releaseDate.slice(0, 16) : ''}
                onChange={(e) =>
                  set(
                    'releaseDate',
                    e.target.value ? new Date(e.target.value).toISOString() : undefined
                  )
                }
              />
            </Field>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
