'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plug } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import {
  adminListIntegrations,
  adminSetIntegrationEnabled,
  type Integration,
} from '@/lib/admin-api'

// Friendly headings per category; unknown categories fall back to the raw key.
const CATEGORY_LABELS: Record<string, string> = {
  payment: 'Payment methods',
}

function Toggle({
  checked,
  busy,
  onChange,
  label,
}: {
  checked: boolean
  busy: boolean
  onChange: () => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={busy}
      onClick={onChange}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50',
        checked ? 'bg-foreground' : 'bg-muted-foreground/30'
      )}
    >
      <span
        className={cn(
          'inline-block h-5 w-5 rounded-full bg-background transition-transform',
          checked ? 'translate-x-5' : 'translate-x-0.5'
        )}
      />
    </button>
  )
}

function IntegrationRow({
  integration,
  onChanged,
}: {
  integration: Integration
  onChanged: (next: Integration) => void
}) {
  const [busy, setBusy] = useState(false)

  async function toggle() {
    setBusy(true)
    try {
      onChanged(await adminSetIntegrationEnabled(integration.id, !integration.enabled))
    } catch {
      // Leave the toggle as-is on failure.
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <p className="font-medium">{integration.name}</p>
        {integration.description && (
          <p className="text-xs text-muted-foreground">{integration.description}</p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            'w-16 text-right text-xs',
            integration.enabled ? 'text-foreground' : 'text-muted-foreground'
          )}
        >
          {integration.enabled ? 'Enabled' : 'Disabled'}
        </span>
        <Toggle
          checked={integration.enabled}
          busy={busy}
          onChange={toggle}
          label={`${integration.enabled ? 'Disable' : 'Enable'} ${integration.name}`}
        />
      </div>
    </div>
  )
}

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<Integration[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    adminListIntegrations()
      .then((rows) => {
        if (!cancelled) setIntegrations(rows)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load integrations')
      })
    return () => {
      cancelled = true
    }
  }, [])

  function applyChange(next: Integration) {
    setIntegrations((prev) => prev?.map((x) => (x.id === next.id ? next : x)) ?? null)
  }

  // Group by category so each integration type renders under its own heading.
  const groups = useMemo(() => {
    if (!integrations) return null
    const map = new Map<string, Integration[]>()
    for (const i of integrations) {
      const list = map.get(i.category) ?? []
      list.push(i)
      map.set(i.category, list)
    }
    return Array.from(map.entries())
  }, [integrations])

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Plug className="h-5 w-5" />
          Integrations
        </h2>
        <p className="text-sm text-muted-foreground">
          Switch optional features on or off. Changes take effect immediately across the store.
        </p>
      </div>

      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

      {!groups ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No integrations available.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {groups.map(([category, items]) => (
            <section key={category}>
              <h3 className="mb-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">
                {CATEGORY_LABELS[category] ?? category}
              </h3>
              <div className="rounded-xl border bg-card divide-y">
                {items.map((i) => (
                  <IntegrationRow key={i.id} integration={i} onChanged={applyChange} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
