'use client'

import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { LayoutTemplate, Save } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { adminGetHero, adminUpdateHero, type AdminHero } from '@/lib/admin-api'

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  )
}

export default function AdminHeroPage() {
  const [hero, setHero] = useState<AdminHero | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)

  useEffect(() => {
    let cancelled = false
    adminGetHero()
      .then((h) => {
        if (!cancelled) setHero(h)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load hero')
      })
    return () => {
      cancelled = true
    }
  }, [])

  function set<K extends keyof AdminHero>(key: K, value: AdminHero[K]) {
    setHero((h) => (h ? { ...h, [key]: value } : h))
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!hero) return
    setSaving(true)
    setError('')
    try {
      const { id, ...input } = hero
      await adminUpdateHero(id, input)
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
          <LayoutTemplate className="h-5 w-5" />
          Homepage hero
        </h2>
        <p className="text-sm text-muted-foreground">
          The full-bleed banner at the top of the storefront. Empty fields fall back to the built-in
          defaults.
        </p>
      </div>

      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

      {!hero ? (
        <div className="space-y-3">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-muted" />
          <div className="h-32 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : (
        <form onSubmit={save} className="space-y-6 max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Copy</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <Field label="Eyebrow" hint="Small label above the headline (e.g. season name)">
                <Input
                  value={hero.eyebrow}
                  onChange={(e) => set('eyebrow', e.target.value)}
                  maxLength={80}
                  placeholder="Spring 2026"
                />
              </Field>
              <Field label="Headline" hint="The large headline on the hero">
                <Input
                  value={hero.heading}
                  onChange={(e) => set('heading', e.target.value)}
                  maxLength={200}
                  placeholder="Never Explain Anything."
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Call to action</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Button label">
                <Input
                  value={hero.ctaLabel}
                  onChange={(e) => set('ctaLabel', e.target.value)}
                  maxLength={40}
                  placeholder="Shop Now"
                />
              </Field>
              <Field label="Button link" hint="Relative path (e.g. /products) or full URL">
                <Input
                  value={hero.ctaHref}
                  onChange={(e) => set('ctaHref', e.target.value)}
                  placeholder="/products"
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Background image</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <Field
                label="Image URL"
                hint="Upload via the Media library and paste the URL here. A dark overlay is applied automatically."
              >
                <Input
                  value={hero.image}
                  onChange={(e) => set('image', e.target.value)}
                  placeholder="https://…"
                />
              </Field>
              {hero.image && (
                <div className="overflow-hidden rounded-lg border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={hero.image}
                    alt="Hero preview"
                    className="aspect-[16/9] w-full object-cover"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={saving}>
              <Save /> {saving ? 'Saving…' : 'Save hero'}
            </Button>
            {savedFlash && <span className="text-sm text-muted-foreground">Saved.</span>}
          </div>
        </form>
      )}
    </div>
  )
}
