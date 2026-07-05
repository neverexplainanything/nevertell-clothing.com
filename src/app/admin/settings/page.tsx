'use client'

import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { SlidersHorizontal, Save } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  adminGetStoreSettings,
  adminUpdateStoreSettings,
  type AdminStoreSettings,
} from '@/lib/admin-api'

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  )
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<AdminStoreSettings | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)

  useEffect(() => {
    let cancelled = false
    adminGetStoreSettings()
      .then((s) => {
        if (!cancelled) setSettings(s)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load settings')
      })
    return () => {
      cancelled = true
    }
  }, [])

  function set<K extends keyof AdminStoreSettings>(key: K, value: AdminStoreSettings[K]) {
    setSettings((s) => (s ? { ...s, [key]: value } : s))
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!settings) return
    setSaving(true)
    setError('')
    try {
      const { id, ...input } = settings
      await adminUpdateStoreSettings(id, input)
      setSavedFlash(true)
      setTimeout(() => setSavedFlash(false), 1800)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5" />
          Settings
        </h2>
        <p className="text-sm text-muted-foreground">
          Store-wide configuration. Shipping and tax apply to every checkout.
        </p>
      </div>

      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

      {!settings ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-40 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <form onSubmit={save} className="space-y-6 max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Store details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Store name">
                <Input
                  value={settings.storeName}
                  onChange={(e) => set('storeName', e.target.value)}
                />
              </Field>
              <Field
                label="Customer care email"
                hint="Shown on the Contact page for order questions"
              >
                <Input
                  type="email"
                  value={settings.supportEmail}
                  onChange={(e) => set('supportEmail', e.target.value)}
                  placeholder="hello@example.com"
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Contact channels</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="WhatsApp number" hint="Shown as a contact channel on the Contact page">
                <Input
                  value={settings.whatsappNumber}
                  onChange={(e) => set('whatsappNumber', e.target.value)}
                  placeholder="+31 20 000 0000"
                />
              </Field>
              <Field
                label="Wholesale & press email"
                hint="Press kits, lookbooks and stockist enquiries"
              >
                <Input
                  type="email"
                  value={settings.pressContactEmail}
                  onChange={(e) => set('pressContactEmail', e.target.value)}
                  placeholder="press@example.com"
                />
              </Field>
              <Field label="Press contact name">
                <Input
                  value={settings.pressContactName}
                  onChange={(e) => set('pressContactName', e.target.value)}
                />
              </Field>
              <Field label="Press contact role">
                <Input
                  value={settings.pressContactRole}
                  onChange={(e) => set('pressContactRole', e.target.value)}
                  placeholder="Head of Communications"
                />
              </Field>
              <Field label="Press contact phone">
                <Input
                  value={settings.pressContactPhone}
                  onChange={(e) => set('pressContactPhone', e.target.value)}
                  placeholder="+31 20 000 0000"
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Shipping &amp; tax</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Flat shipping rate"
                hint="Charged on every order unless free shipping applies"
              >
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={settings.shippingFlatRate}
                  onChange={(e) => set('shippingFlatRate', Number(e.target.value))}
                />
              </Field>
              <Field
                label="Free shipping threshold"
                hint="Subtotal at/above which shipping is free. 0 disables free shipping."
              >
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={settings.freeShippingThreshold}
                  onChange={(e) => set('freeShippingThreshold', Number(e.target.value))}
                />
              </Field>
              <Field label="Tax rate (%)" hint="Applied to the goods total after discount">
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={settings.taxRatePercent}
                  onChange={(e) => set('taxRatePercent', Number(e.target.value))}
                />
              </Field>
              <Field
                label="Checkout note"
                hint="Optional short message shown in the checkout summary"
              >
                <Input
                  value={settings.checkoutNote}
                  onChange={(e) => set('checkoutNote', e.target.value)}
                  maxLength={300}
                />
              </Field>
            </CardContent>
          </Card>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={saving}>
              <Save /> {saving ? 'Saving…' : 'Save settings'}
            </Button>
            {savedFlash && <span className="text-sm text-muted-foreground">Saved.</span>}
          </div>
        </form>
      )}
    </div>
  )
}
