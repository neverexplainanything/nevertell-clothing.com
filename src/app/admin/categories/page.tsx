'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, Save, X, Pencil, FolderTree } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  adminListCategories,
  adminCreateCategory,
  adminUpdateCategory,
  adminDeleteCategory,
  type Category,
  type CategoryInput,
} from '@/lib/admin-api'

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function emptyDraft(): CategoryInput {
  return { name: '', slug: '', description: '', sortOrder: 0 }
}

function CategoryRow({
  category,
  onSaved,
  onDeleted,
}: {
  category: Category
  onSaved: (next: Category) => void
  onDeleted: () => void
}) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<CategoryInput>(category)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    if (!draft.name.trim() || !draft.slug.trim()) {
      setError('Name and slug are required')
      return
    }
    setBusy(true)
    setError('')
    try {
      const next = await adminUpdateCategory(category.id, draft)
      onSaved(next)
      // Refetch server components (incl. the layout's Header nav) so the
      // storefront category list reflects the change without a hard reload.
      router.refresh()
      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setBusy(false)
    }
  }

  async function destroy() {
    if (
      !confirm(
        `Delete category "${category.name}"? Products in this category keep their slug but it will no longer appear in the picker.`
      )
    ) {
      return
    }
    setBusy(true)
    try {
      await adminDeleteCategory(category.id)
      onDeleted()
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete')
      setBusy(false)
    }
  }

  if (!editing) {
    return (
      <tr className="border-t">
        <td className="px-3 py-2.5 font-medium">{category.name}</td>
        <td className="px-3 py-2.5">
          <span className="font-mono text-xs text-muted-foreground">{category.slug}</span>
        </td>
        <td className="px-3 py-2.5 text-sm text-muted-foreground hidden md:table-cell">
          {category.description || '—'}
        </td>
        <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
          {category.sortOrder}
        </td>
        <td className="px-3 py-2.5 text-right">
          <div className="inline-flex gap-1">
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => {
                setDraft(category)
                setEditing(true)
              }}
              aria-label={`Edit ${category.name}`}
            >
              <Pencil />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={destroy}
              disabled={busy}
              aria-label={`Delete ${category.name}`}
            >
              <Trash2 />
            </Button>
          </div>
          {error && <p className="text-xs text-destructive mt-1">{error}</p>}
        </td>
      </tr>
    )
  }

  return (
    <tr className="border-t bg-muted/30">
      <td className="px-3 py-2">
        <Input
          value={draft.name}
          onChange={(e) => {
            const name = e.target.value
            setDraft((d) => ({
              ...d,
              name,
              slug: d.slug === slugify(d.name) ? slugify(name) : d.slug,
            }))
          }}
        />
      </td>
      <td className="px-3 py-2">
        <Input
          value={draft.slug}
          onChange={(e) => setDraft({ ...draft, slug: slugify(e.target.value) })}
          className="font-mono"
        />
      </td>
      <td className="px-3 py-2 hidden md:table-cell">
        <Input
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        />
      </td>
      <td className="px-3 py-2 text-right">
        <Input
          type="number"
          value={draft.sortOrder}
          onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })}
          className="text-right"
        />
      </td>
      <td className="px-3 py-2 text-right">
        <div className="inline-flex gap-1">
          <Button size="icon-sm" variant="ghost" onClick={() => setEditing(false)} disabled={busy}>
            <X />
          </Button>
          <Button size="icon-sm" onClick={save} disabled={busy}>
            <Save />
          </Button>
        </div>
        {error && <p className="text-xs text-destructive mt-1">{error}</p>}
      </td>
    </tr>
  )
}

export default function CategoriesPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState<CategoryInput>(emptyDraft())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    adminListCategories()
      .then((rows) => {
        if (!cancelled) setCategories(rows)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load categories')
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function create(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!draft.name.trim() || !draft.slug.trim()) {
      setError('Name and slug are required')
      return
    }
    setBusy(true)
    try {
      const created = await adminCreateCategory(draft)
      setCategories((prev) => (prev ? [...prev, created] : [created]))
      setDraft(emptyDraft())
      setCreating(false)
      // Refetch server components so the new category appears in the
      // storefront nav and product filters without a hard reload.
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <FolderTree className="h-5 w-5" />
            Categories
          </h2>
          <p className="text-sm text-muted-foreground">
            {categories ? `${categories.length} total` : 'Loading…'} — used by the product editor
          </p>
        </div>
        {!creating && (
          <Button onClick={() => setCreating(true)}>
            <Plus /> New category
          </Button>
        )}
      </div>

      {creating && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-base">New category</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={create} className="grid gap-3 md:grid-cols-4">
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Name</span>
                <Input
                  placeholder="Footwear"
                  value={draft.name}
                  onChange={(e) => {
                    const name = e.target.value
                    setDraft((d) => ({
                      ...d,
                      name,
                      slug: d.slug === slugify(d.name) ? slugify(name) : d.slug,
                    }))
                  }}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Slug</span>
                <Input
                  placeholder="footwear"
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: slugify(e.target.value) })}
                  className="font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Description (optional)</span>
                <Input
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Sort order</span>
                <Input
                  type="number"
                  value={draft.sortOrder}
                  onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })}
                />
              </label>
              <div className="md:col-span-4 flex justify-end gap-2 mt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setCreating(false)
                    setDraft(emptyDraft())
                    setError('')
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  <Save /> {busy ? 'Saving…' : 'Create'}
                </Button>
              </div>
              {error && <p className="md:col-span-4 text-sm text-destructive">{error}</p>}
            </form>
          </CardContent>
        </Card>
      )}

      {error && !creating && <p className="text-sm text-destructive mb-4">{error}</p>}

      {!categories ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No categories yet.
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-medium">Name</th>
                <th className="text-left px-3 py-2 font-medium">Slug</th>
                <th className="text-left px-3 py-2 font-medium hidden md:table-cell">
                  Description
                </th>
                <th className="text-right px-3 py-2 font-medium">Order</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <CategoryRow
                  key={c.id}
                  category={c}
                  onSaved={(next) =>
                    setCategories((prev) => prev?.map((x) => (x.id === next.id ? next : x)) ?? null)
                  }
                  onDeleted={() =>
                    setCategories((prev) => prev?.filter((x) => x.id !== c.id) ?? null)
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
