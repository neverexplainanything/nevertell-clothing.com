'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Pencil, Trash2, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AddressAutocomplete } from '@/components/address-autocomplete'
import { StateProvinceField } from '@/components/state-province-field'
import {
  listMyAddresses,
  createMyAddress,
  updateMyAddress,
  deleteMyAddress,
  type AddressInput,
  type SavedAddress,
} from '@/lib/addresses'
import { COUNTRIES, countryName } from '@/lib/countries'
import { useLocale } from '@/lib/i18n/client'

type EditState = { mode: 'list' } | { mode: 'new' } | { mode: 'edit'; id: string }

function emptyDraft(): AddressInput {
  return {
    label: '',
    name: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
  }
}

function toDraft(a: SavedAddress): AddressInput {
  return {
    label: a.label,
    name: a.name,
    line1: a.line1,
    line2: a.line2,
    city: a.city,
    state: a.state,
    postalCode: a.postalCode,
    country: a.country,
  }
}

function formatAddressLines(a: SavedAddress): string[] {
  const cityLine = [a.city, a.state, a.postalCode].filter(Boolean).join(', ')
  return [a.line1, a.line2, cityLine, countryName(a.country)].filter(Boolean)
}

export function AddressBookPanel() {
  const { t, formatDate } = useLocale()
  const [addresses, setAddresses] = useState<SavedAddress[] | null>(null)
  const [state, setState] = useState<EditState>({ mode: 'list' })
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    listMyAddresses().then((rows) => {
      if (!cancelled) setAddresses(rows)
    })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleDelete(id: string) {
    if (!confirm(t.profile.confirmDeleteAddress)) return
    try {
      await deleteMyAddress(id)
      setAddresses((prev) => prev?.filter((a) => a.id !== id) ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : t.profile.somethingWentWrong)
    }
  }

  function startEdit(id: string) {
    setState({ mode: 'edit', id })
  }

  function backToList() {
    setState({ mode: 'list' })
    setError('')
  }

  return (
    <Card>
      <CardHeader className="border-b flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>{t.profile.addressBookTitle}</CardTitle>
          <p className="text-xs text-muted-foreground mt-1">{t.profile.addressBookDesc}</p>
        </div>
        {state.mode === 'list' && (
          <Button size="sm" onClick={() => setState({ mode: 'new' })}>
            <Plus /> {t.profile.addAddress}
          </Button>
        )}
      </CardHeader>

      <CardContent className="pt-5">
        {error && <p className="text-sm text-destructive mb-3">{error}</p>}

        {state.mode === 'list' ? (
          !addresses ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : addresses.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-muted/30 p-8 text-center text-sm text-muted-foreground">
              <MapPin className="h-6 w-6 mx-auto mb-2 opacity-60" />
              {t.profile.noAddressesYet}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {addresses.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border bg-card p-4 text-sm flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {a.label && (
                        <Badge variant="secondary" className="mb-1.5">
                          {a.label}
                        </Badge>
                      )}
                      {a.name && <p className="font-medium truncate">{a.name}</p>}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => startEdit(a.id)}
                        aria-label={t.profile.editAddress}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => handleDelete(a.id)}
                        aria-label={t.profile.deleteAddress}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                  <div className="text-muted-foreground space-y-0.5">
                    {formatAddressLines(a).map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground/70 mt-1">
                    {t.profile.lastUsed}:{' '}
                    {a.lastUsedAt ? formatDate(a.lastUsedAt) : t.profile.never}
                  </p>
                </div>
              ))}
            </div>
          )
        ) : (
          <AddressForm
            initial={
              state.mode === 'edit'
                ? addresses?.find((a) => a.id === state.id)
                  ? toDraft(addresses.find((a) => a.id === state.id)!)
                  : emptyDraft()
                : emptyDraft()
            }
            mode={state.mode}
            onCancel={backToList}
            onSaved={(saved) => {
              setAddresses((prev) => {
                if (!prev) return [saved]
                if (state.mode === 'edit') {
                  return prev.map((a) => (a.id === saved.id ? saved : a))
                }
                return [saved, ...prev]
              })
              backToList()
            }}
            onError={setError}
            editId={state.mode === 'edit' ? state.id : undefined}
          />
        )}
      </CardContent>
    </Card>
  )
}

function AddressForm({
  initial,
  mode,
  onCancel,
  onSaved,
  onError,
  editId,
}: {
  initial: AddressInput
  mode: 'new' | 'edit'
  onCancel: () => void
  onSaved: (next: SavedAddress) => void
  onError: (msg: string) => void
  editId?: string
}) {
  const { t } = useLocale()
  const [draft, setDraft] = useState<AddressInput>(initial)
  const [saving, setSaving] = useState(false)

  const set = <K extends keyof AddressInput>(key: K, value: AddressInput[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!draft.line1.trim()) {
      onError('Address line 1 is required.')
      return
    }
    setSaving(true)
    try {
      const saved =
        mode === 'edit' && editId
          ? await updateMyAddress(editId, draft)
          : await createMyAddress(draft)
      onSaved(saved)
    } catch (err) {
      onError(err instanceof Error ? err.message : t.profile.somethingWentWrong)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            {t.profile.labelField}
          </label>
          <Input
            value={draft.label}
            onChange={(e) => set('label', e.target.value)}
            placeholder={t.profile.labelPlaceholder}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">{t.profile.fullName}</label>
          <Input
            value={draft.name}
            onChange={(e) => set('name', e.target.value)}
            autoComplete="name"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          {t.profile.addressLine1}
        </label>
        <AddressAutocomplete
          value={draft.line1}
          onChange={(v) => set('line1', v)}
          onSelect={(s) => {
            setDraft((d) => ({
              ...d,
              city: s.city,
              state: s.state,
              postalCode: s.postalCode,
              country: s.country,
            }))
          }}
          placeholder={t.profile.addressLine1Placeholder}
          autoComplete="address-line1"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          {t.profile.addressLine2}{' '}
          <span className="font-normal opacity-60">{t.profile.optional}</span>
        </label>
        <Input
          value={draft.line2}
          onChange={(e) => set('line2', e.target.value)}
          placeholder={t.profile.addressLine2Placeholder}
          autoComplete="address-line2"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">{t.profile.city}</label>
          <Input
            value={draft.city}
            onChange={(e) => set('city', e.target.value)}
            placeholder={t.profile.cityPlaceholder}
            autoComplete="address-level2"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            {t.profile.stateProvince}
          </label>
          <StateProvinceField
            value={draft.state}
            country={draft.country}
            onValueChange={(v) => set('state', v)}
            placeholder={t.profile.stateProvincePlaceholder}
            autoComplete="address-level1"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            {t.profile.postalCode}
          </label>
          <Input
            value={draft.postalCode}
            onChange={(e) => set('postalCode', e.target.value)}
            placeholder={t.profile.postalCodePlaceholder}
            autoComplete="postal-code"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">{t.profile.country}</label>
          <select
            value={draft.country}
            onChange={(e) => set('country', e.target.value)}
            autoComplete="country"
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">{t.profile.selectCountry}</option>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <CardFooter className="-mx-6 -mb-6 mt-2 justify-end gap-2 px-6">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? t.profile.saving : t.profile.saveAddressBtn}
        </Button>
      </CardFooter>
    </form>
  )
}
