'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Trash2, Save, X, Pencil, Download } from 'lucide-react'
import { buildCSV, downloadCSV } from '@/lib/csv'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  adminListDiscountCodes,
  adminCreateDiscountCode,
  adminUpdateDiscountCode,
  adminDeleteDiscountCode,
  type AdminDiscountCode,
  type DiscountCodeInput,
} from '@/lib/admin-api'

function emptyDraft(): DiscountCodeInput {
  return {
    code: '',
    discountPercent: 10,
    minSubtotal: 0,
    expiresAt: '',
    active: true,
    oncePerCustomer: false,
  }
}

function CodeRow({
  code,
  onSaved,
  onDeleted,
}: {
  code: AdminDiscountCode
  onSaved: (next: AdminDiscountCode) => void
  onDeleted: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<DiscountCodeInput>(code)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    setBusy(true)
    setError('')
    try {
      const next = await adminUpdateDiscountCode(code.id, draft)
      onSaved(next)
      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setBusy(false)
    }
  }

  async function destroy() {
    if (!confirm(`Delete code "${code.code}"?`)) return
    setBusy(true)
    try {
      await adminDeleteDiscountCode(code.id)
      onDeleted()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete')
      setBusy(false)
    }
  }

  const expired = code.expiresAt && new Date(code.expiresAt) < new Date()

  if (!editing) {
    return (
      <tr className="border-t">
        <td className="px-3 py-2.5">
          <span className="font-mono font-medium">{code.code}</span>
        </td>
        <td className="px-3 py-2.5 text-right tabular-nums">{code.discountPercent}%</td>
        <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
          {code.minSubtotal > 0 ? code.minSubtotal : '—'}
        </td>
        <td className="px-3 py-2.5 text-sm text-muted-foreground hidden md:table-cell">
          {code.expiresAt ? new Date(code.expiresAt).toLocaleDateString() : '—'}
        </td>
        <td className="px-3 py-2.5">
          <div className="flex flex-wrap gap-1">
            {!code.active && <Badge variant="outline">Inactive</Badge>}
            {expired && <Badge variant="destructive">Expired</Badge>}
            {code.active && !expired && <Badge variant="secondary">Active</Badge>}
            {code.oncePerCustomer && <Badge variant="outline">1× / customer</Badge>}
          </div>
        </td>
        <td className="px-3 py-2.5 text-right">
          <div className="inline-flex gap-1">
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => {
                setDraft(code)
                setEditing(true)
              }}
              aria-label={`Edit ${code.code}`}
            >
              <Pencil />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={destroy}
              disabled={busy}
              aria-label={`Delete ${code.code}`}
            >
              <Trash2 />
            </Button>
          </div>
        </td>
      </tr>
    )
  }

  return (
    <tr className="border-t bg-muted/30">
      <td className="px-3 py-2">
        <Input
          value={draft.code}
          onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
          className="font-mono"
        />
      </td>
      <td className="px-3 py-2 text-right">
        <Input
          type="number"
          min="0"
          max="100"
          value={draft.discountPercent}
          onChange={(e) => setDraft({ ...draft, discountPercent: Number(e.target.value) })}
          className="text-right"
        />
      </td>
      <td className="px-3 py-2 text-right">
        <Input
          type="number"
          min="0"
          value={draft.minSubtotal}
          onChange={(e) => setDraft({ ...draft, minSubtotal: Number(e.target.value) })}
          className="text-right"
        />
      </td>
      <td className="px-3 py-2 hidden md:table-cell">
        <Input
          type="date"
          value={draft.expiresAt ? draft.expiresAt.slice(0, 10) : ''}
          onChange={(e) =>
            setDraft({
              ...draft,
              expiresAt: e.target.value ? new Date(e.target.value).toISOString() : '',
            })
          }
        />
      </td>
      <td className="px-3 py-2">
        <div className="flex flex-col gap-1">
          <label className="flex items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
            />
            Active
          </label>
          <label className="flex items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              checked={draft.oncePerCustomer}
              onChange={(e) => setDraft({ ...draft, oncePerCustomer: e.target.checked })}
            />
            One-time per customer
          </label>
        </div>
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

export default function DiscountCodesPage() {
  const [codes, setCodes] = useState<AdminDiscountCode[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState<DiscountCodeInput>(emptyDraft())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    adminListDiscountCodes()
      .then((rows) => {
        if (!cancelled) setCodes(rows)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load codes')
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function create(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!draft.code.trim()) {
      setError('Code is required')
      return
    }
    setBusy(true)
    try {
      const created = await adminCreateDiscountCode(draft)
      setCodes((prev) => (prev ? [created, ...prev] : [created]))
      setDraft(emptyDraft())
      setCreating(false)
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
          <h2 className="text-xl font-semibold">Discount codes</h2>
          <p className="text-sm text-muted-foreground">
            {codes ? `${codes.length} total` : 'Loading…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!codes || codes.length === 0}
            onClick={() => {
              if (!codes) return
              const csv = buildCSV(codes, [
                { header: 'code', get: (c) => c.code },
                { header: 'discount_percent', get: (c) => c.discountPercent },
                { header: 'min_subtotal', get: (c) => c.minSubtotal },
                { header: 'expires_at', get: (c) => c.expiresAt },
                { header: 'active', get: (c) => (c.active ? 'yes' : '') },
                { header: 'created', get: (c) => c.created },
              ])
              downloadCSV(`discount-codes-${new Date().toISOString().slice(0, 10)}.csv`, csv)
            }}
          >
            <Download /> Export CSV
          </Button>
          {!creating && (
            <Button onClick={() => setCreating(true)}>
              <Plus /> New code
            </Button>
          )}
        </div>
      </div>

      {creating && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-base">New discount code</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={create} className="grid gap-3 md:grid-cols-5">
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Code</span>
                <Input
                  placeholder="WELCOME10"
                  value={draft.code}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                  className="font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">% off</span>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={draft.discountPercent}
                  onChange={(e) => setDraft({ ...draft, discountPercent: Number(e.target.value) })}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Min subtotal</span>
                <Input
                  type="number"
                  min="0"
                  value={draft.minSubtotal}
                  onChange={(e) => setDraft({ ...draft, minSubtotal: Number(e.target.value) })}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Expires (optional)</span>
                <Input
                  type="date"
                  value={draft.expiresAt ? draft.expiresAt.slice(0, 10) : ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      expiresAt: e.target.value ? new Date(e.target.value).toISOString() : '',
                    })
                  }
                />
              </label>
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">&nbsp;</span>
                <div className="flex h-8 items-center gap-3">
                  <label className="flex items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={draft.active}
                      onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                    />
                    Active
                  </label>
                  <label className="flex items-center gap-1.5 text-sm whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={draft.oncePerCustomer}
                      onChange={(e) => setDraft({ ...draft, oncePerCustomer: e.target.checked })}
                    />
                    One-time per customer
                  </label>
                </div>
              </div>
              <div className="md:col-span-5 flex justify-end gap-2 mt-2">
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
              {error && <p className="md:col-span-5 text-sm text-destructive">{error}</p>}
            </form>
          </CardContent>
        </Card>
      )}

      {error && !creating && <p className="text-sm text-destructive mb-4">{error}</p>}

      {!codes ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : codes.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No discount codes yet.
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-medium">Code</th>
                <th className="text-right px-3 py-2 font-medium">% off</th>
                <th className="text-right px-3 py-2 font-medium">Min subtotal</th>
                <th className="text-left px-3 py-2 font-medium hidden md:table-cell">Expires</th>
                <th className="text-left px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {codes.map((c) => (
                <CodeRow
                  key={c.id}
                  code={c}
                  onSaved={(next) =>
                    setCodes((prev) => prev?.map((x) => (x.id === next.id ? next : x)) ?? null)
                  }
                  onDeleted={() => setCodes((prev) => prev?.filter((x) => x.id !== c.id) ?? null)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
