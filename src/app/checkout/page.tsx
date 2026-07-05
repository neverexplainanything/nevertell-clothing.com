'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CreditCard, Lock, Mail, UserCircle2 } from 'lucide-react'
import type { AuthUser } from '@/lib/auth-context'
import { useAuth } from '@/lib/auth-context'
import { useCart } from '@/lib/cart-context'
import { useLocale } from '@/lib/i18n/client'
import {
  createOrder,
  getStoreSettings,
  getEnabledPaymentMethods,
  DEFAULT_STORE_SETTINGS,
  type OrderItem,
  type StoreSettings,
} from '@/lib/api'
import { computeOrderCharges } from '@/lib/order-pricing'
import { listMyAddresses, createMyAddress, touchAddress, type SavedAddress } from '@/lib/addresses'
import { COUNTRIES } from '@/lib/countries'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { DiscountCodeForm } from '@/components/discount-code-form'
import { AddressAutocomplete } from '@/components/address-autocomplete'
import { AuthDialog } from '@/components/auth-dialog'
import { StateProvinceField } from '@/components/state-province-field'
import { cn } from '@/lib/utils'
import { getPaymentProvider, PAYMENT_METHODS, type PaymentMethod } from '@/lib/payment'

function extractMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = (err as { message: unknown }).message
    if (typeof msg === 'string' && msg) return msg
  }
  return fallback
}

function userField(user: Record<string, unknown>, key: string): string {
  return typeof user[key] === 'string' ? (user[key] as string) : ''
}

// Strips spaces/dashes from card-shaped input so digit-count checks are reliable.
function digitsOnly(s: string): string {
  return s.replace(/\D/g, '')
}

export default function CheckoutPage() {
  const { user, isLoading: authLoading } = useAuth()
  const { items } = useCart()
  const router = useRouter()

  // Only redirect on empty cart — guests are welcome.
  useEffect(() => {
    if (authLoading) return
    if (items.length === 0) {
      router.replace('/cart')
    }
  }, [authLoading, items.length, router])

  if (authLoading || items.length === 0) {
    return (
      <div className="container mx-auto px-4 sm:px-6 py-10 max-w-5xl">
        <div className="animate-pulse h-8 w-48 rounded-lg bg-muted mb-8" />
        <div className="animate-pulse h-64 rounded-xl bg-muted" />
      </div>
    )
  }

  // Keyed by user id (or "guest") so the form remounts and re-reads defaults
  // when the auth state changes mid-session.
  return <CheckoutForm key={user?.id ?? 'guest'} user={user} />
}

function CheckoutForm({ user }: { user: AuthUser | null }) {
  const u = (user ?? null) as unknown as Record<string, unknown> | null
  const { items, totalPrice, discount, discountAmount, clearCart } = useCart()
  const { requestVerification } = useAuth()
  const { t, formatPrice } = useLocale()
  const router = useRouter()
  const [authOpen, setAuthOpen] = useState(false)
  const requiresVerification = !!user && user.verified === false

  // Shipping and tax are derived from the store settings; defaults keep the
  // summary priced even before the settings request resolves.
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS)
  useEffect(() => {
    getStoreSettings().then(setSettings)
  }, [])
  const charges = computeOrderCharges(totalPrice, discountAmount, settings)

  // Form fields pre-filled from profile when signed in, blank for guests.
  // Lazy init avoids copying props into state via an effect.
  const [email, setEmail] = useState(() => (u ? userField(u, 'email') : ''))
  const [fullName, setFullName] = useState(() => (u ? userField(u, 'name') : ''))
  const [line1, setLine1] = useState(() => (u ? userField(u, 'addressLine1') : ''))
  const [line2, setLine2] = useState(() => (u ? userField(u, 'addressLine2') : ''))
  const [city, setCity] = useState(() => (u ? userField(u, 'city') : ''))
  const [stateProv, setStateProv] = useState(() => (u ? userField(u, 'state') : ''))
  const [postal, setPostal] = useState(() => (u ? userField(u, 'postalCode') : ''))
  const [country, setCountry] = useState(() => (u ? userField(u, 'country') : ''))

  // Billing block. The "same as shipping" checkbox defaults on; only when it
  // is unchecked do the billing fields render and get submitted. If a signed-
  // in user has any billing details on file we pre-fill those AND uncheck the
  // box so the form shows them rather than silently overriding with the
  // shipping address.
  const hasSavedBilling = !!u && !!userField(u ?? {}, 'billingAddressLine1')
  const [billingSame, setBillingSame] = useState(() => !hasSavedBilling)
  const [bName, setBName] = useState(() => (u ? userField(u, 'billingName') : ''))
  const [bLine1, setBLine1] = useState(() => (u ? userField(u, 'billingAddressLine1') : ''))
  const [bLine2, setBLine2] = useState(() => (u ? userField(u, 'billingAddressLine2') : ''))
  const [bCity, setBCity] = useState(() => (u ? userField(u, 'billingCity') : ''))
  const [bState, setBState] = useState(() => (u ? userField(u, 'billingState') : ''))
  const [bPostal, setBPostal] = useState(() => (u ? userField(u, 'billingPostalCode') : ''))
  const [bCountry, setBCountry] = useState(() => (u ? userField(u, 'billingCountry') : ''))

  // "Save this address to my account" toggles — only visible for signed-in
  // users in manual-entry mode. Default on so the address the user typed
  // becomes a new entry in their address book without needing a manual tick.
  const [saveShipping, setSaveShipping] = useState(true)
  const [saveBilling, setSaveBilling] = useState(true)

  // Address book selectors. Empty string = "new address" (manual entry);
  // any other value is the id of a saved address. We default to the most
  // recently used entry (first in the sorted list) once it's loaded.
  const [addressBook, setAddressBook] = useState<SavedAddress[]>([])
  const [shippingAddrId, setShippingAddrId] = useState('')
  const [billingAddrId, setBillingAddrId] = useState('')

  useEffect(() => {
    if (!user) return
    let cancelled = false
    listMyAddresses().then((rows) => {
      if (cancelled) return
      setAddressBook(rows)
      const mostRecent = rows[0]
      if (!mostRecent) return
      // Pre-select most-recent for both shipping and (by default) billing.
      setShippingAddrId(mostRecent.id)
      setBillingAddrId(mostRecent.id)
      applyAddressToShipping(mostRecent)
    })
    return () => {
      cancelled = true
    }
  }, [user])

  function applyAddressToShipping(a: SavedAddress) {
    setFullName(a.name)
    setLine1(a.line1)
    setLine2(a.line2)
    setCity(a.city)
    setStateProv(a.state)
    setPostal(a.postalCode)
    setCountry(a.country)
  }

  function applyAddressToBilling(a: SavedAddress) {
    setBName(a.name)
    setBLine1(a.line1)
    setBLine2(a.line2)
    setBCity(a.city)
    setBState(a.state)
    setBPostal(a.postalCode)
    setBCountry(a.country)
  }

  function handleShippingSelect(id: string) {
    setShippingAddrId(id)
    if (!id) {
      // "New address" — clear the form so the user starts fresh.
      setFullName(u ? userField(u, 'name') : '')
      setLine1('')
      setLine2('')
      setCity('')
      setStateProv('')
      setPostal('')
      setCountry('')
      return
    }
    const a = addressBook.find((x) => x.id === id)
    if (a) applyAddressToShipping(a)
  }

  function handleBillingSelect(id: string) {
    setBillingAddrId(id)
    if (!id) {
      setBName('')
      setBLine1('')
      setBLine2('')
      setBCity('')
      setBState('')
      setBPostal('')
      setBCountry('')
      return
    }
    const a = addressBook.find((x) => x.id === id)
    if (a) applyAddressToBilling(a)
  }

  // Mock payment fields — never sent to the backend.
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card')
  const [cardName, setCardName] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Which payment methods the admin has enabled (admin → Integrations). Starts
  // as the full set so the tiles render instantly, then narrows once loaded.
  const [enabledMethods, setEnabledMethods] = useState<PaymentMethod[]>(() =>
    PAYMENT_METHODS.map((m) => m.id)
  )
  useEffect(() => {
    getEnabledPaymentMethods().then(setEnabledMethods)
  }, [])
  const availableMethods = PAYMENT_METHODS.filter((m) => enabledMethods.includes(m.id))
  // The effective method: the picked one, or — if it has since been disabled —
  // the first still-available method. Derived during render so there's no
  // state to fall out of sync.
  const selectedMethod: PaymentMethod = availableMethods.some((m) => m.id === paymentMethod)
    ? paymentMethod
    : (availableMethods[0]?.id ?? paymentMethod)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (requiresVerification) {
      setError(t.verify.checkoutBlockTitle)
      return
    }

    if (items.length === 0) {
      setError(t.checkout.bagEmpty)
      return
    }
    if (selectedMethod === 'card') {
      if (digitsOnly(cardNumber).length < 12) {
        setError(t.checkout.invalidCardNumber)
        return
      }
      if (digitsOnly(cardCvc).length < 3) {
        setError(t.checkout.invalidCvc)
        return
      }
    }

    const orderItems: OrderItem[] = items.map((i) => ({
      productId: i.product.id,
      productSlug: i.product.slug,
      productName: i.product.name,
      productImage: i.product.image,
      size: i.size,
      quantity: i.quantity,
      price: i.product.price,
    }))

    setSubmitting(true)

    // 1. Take payment through the active provider (the mock for now). The
    //    order is created only once payment clears.
    const payment = await getPaymentProvider().processPayment({
      amount: charges.total,
      method: selectedMethod,
      card:
        selectedMethod === 'card'
          ? { name: cardName, number: cardNumber, expiry: cardExpiry, cvc: cardCvc }
          : undefined,
    })
    if (!payment.ok) {
      setError(payment.reason)
      setSubmitting(false)
      return
    }

    // 2. Payment cleared — persist the order.
    try {
      const order = await createOrder({
        email,
        items: orderItems,
        subtotal: totalPrice,
        discountCode: discount?.code,
        discountAmount: discount ? discountAmount : undefined,
        shippingCost: charges.shipping,
        taxAmount: charges.tax,
        paymentStatus: 'paid',
        paymentMethod: payment.method,
        paymentRef: payment.ref,
        shippingName: fullName,
        shippingAddress: {
          line1,
          line2: line2 || undefined,
          city,
          state: stateProv,
          postalCode: postal,
          country,
        },
        // When billing matches shipping we send no billing block; the order
        // record stores empty values and the renderers fall back to the
        // shipping address.
        billingName: billingSame ? undefined : bName || fullName,
        billingAddress: billingSame
          ? undefined
          : {
              line1: bLine1,
              line2: bLine2 || undefined,
              city: bCity,
              state: bState,
              postalCode: bPostal,
              country: bCountry,
            },
      })

      // Address-book bookkeeping — fire-and-forget so a slow PB write never
      // blocks the post-checkout redirect. Two cases per address slot:
      //   - reusing a saved entry → bump its lastUsedAt so it stays the
      //     default for next time
      //   - new address + save toggle → create a fresh entry in the book
      if (user) {
        if (shippingAddrId) {
          touchAddress(shippingAddrId)
        } else if (saveShipping) {
          createMyAddress({
            label: '',
            name: fullName,
            line1,
            line2,
            city,
            state: stateProv,
            postalCode: postal,
            country,
          }).catch(() => {})
        }
        if (!billingSame) {
          if (billingAddrId) {
            touchAddress(billingAddrId)
          } else if (saveBilling) {
            createMyAddress({
              label: '',
              name: bName || fullName,
              line1: bLine1,
              line2: bLine2,
              city: bCity,
              state: bState,
              postalCode: bPostal,
              country: bCountry,
            }).catch(() => {})
          }
        }
      }

      clearCart()
      router.replace(`/orders/${order.id}?placed=1`)
    } catch (err) {
      setError(extractMessage(err, t.checkout.submitError))
      setSubmitting(false)
    }
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 max-w-5xl">
      <div className="flex items-center gap-3 mb-8">
        <Button variant="ghost" size="sm" render={<Link href="/cart" />}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          {t.checkout.backToBag}
        </Button>
      </div>

      <h1 className="text-3xl font-semibold mb-2">{t.checkout.title}</h1>
      <p className="text-muted-foreground text-sm mb-8">{t.checkout.subtitle}</p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Forms */}
        <form id="checkout-form" onSubmit={handleSubmit} className="lg:col-span-2 space-y-6">
          {requiresVerification && (
            <VerifyBlock
              email={typeof u?.email === 'string' ? u.email : ''}
              onResend={requestVerification}
            />
          )}
          {!user && (
            <div className="flex flex-col gap-3 rounded-xl border border-dashed bg-muted/40 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <UserCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="font-medium">{t.checkout.guestBannerTitle}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {t.checkout.guestBannerBody}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                onClick={() => setAuthOpen(true)}
              >
                {t.checkout.signInToAutofill}
              </Button>
            </div>
          )}

          <Card>
            <CardHeader className="border-b">
              <CardTitle>{t.checkout.contact}</CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="c-email" className="text-xs font-medium text-muted-foreground">
                  {t.checkout.email}
                </label>
                <Input
                  id="c-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle>{t.checkout.shippingAddress}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5 pt-5">
              {user && addressBook.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="c-saved-addr"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    {t.checkout.chooseSavedAddress}
                  </label>
                  <select
                    id="c-saved-addr"
                    value={shippingAddrId}
                    onChange={(e) => handleShippingSelect(e.target.value)}
                    className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {addressBook.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label ? `${a.label} — ` : ''}
                        {[a.line1, a.city, a.country].filter(Boolean).join(', ')}
                      </option>
                    ))}
                    <option value="">+ {t.checkout.useNewAddress}</option>
                  </select>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="c-name" className="text-xs font-medium text-muted-foreground">
                  {t.profile.fullName}
                </label>
                <Input
                  id="c-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="c-line1" className="text-xs font-medium text-muted-foreground">
                  {t.profile.addressLine1}
                </label>
                <AddressAutocomplete
                  id="c-line1"
                  value={line1}
                  onChange={setLine1}
                  onSelect={(s) => {
                    setCity(s.city)
                    setStateProv(s.state)
                    setPostal(s.postalCode)
                    setCountry(s.country)
                  }}
                  autoComplete="address-line1"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="c-line2" className="text-xs font-medium text-muted-foreground">
                  {t.profile.addressLine2}{' '}
                  <span className="font-normal opacity-60">{t.profile.optional}</span>
                </label>
                <Input
                  id="c-line2"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  autoComplete="address-line2"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="c-city" className="text-xs font-medium text-muted-foreground">
                    {t.profile.city}
                  </label>
                  <Input
                    id="c-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    autoComplete="address-level2"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="c-state" className="text-xs font-medium text-muted-foreground">
                    {t.profile.stateProvince}
                  </label>
                  <StateProvinceField
                    id="c-state"
                    value={stateProv}
                    country={country}
                    onValueChange={setStateProv}
                    autoComplete="address-level1"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="c-postal" className="text-xs font-medium text-muted-foreground">
                    {t.profile.postalCode}
                  </label>
                  <Input
                    id="c-postal"
                    value={postal}
                    onChange={(e) => setPostal(e.target.value)}
                    autoComplete="postal-code"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="c-country" className="text-xs font-medium text-muted-foreground">
                    {t.profile.country}
                  </label>
                  <select
                    id="c-country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    autoComplete="country"
                    required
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

              {user && !shippingAddrId && (
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={saveShipping}
                    onChange={(e) => setSaveShipping(e.target.checked)}
                  />
                  {t.checkout.saveShippingToAccount}
                </label>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle>{t.checkout.billingAddress}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5 pt-5">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={billingSame}
                  onChange={(e) => setBillingSame(e.target.checked)}
                />
                {t.checkout.billingSameAsShipping}
              </label>

              {!billingSame && (
                <div className="flex flex-col gap-5 pt-1">
                  {user && addressBook.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="cb-saved-addr"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {t.checkout.chooseSavedAddress}
                      </label>
                      <select
                        id="cb-saved-addr"
                        value={billingAddrId}
                        onChange={(e) => handleBillingSelect(e.target.value)}
                        className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {addressBook.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label ? `${a.label} — ` : ''}
                            {[a.line1, a.city, a.country].filter(Boolean).join(', ')}
                          </option>
                        ))}
                        <option value="">+ {t.checkout.useNewAddress}</option>
                      </select>
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="cb-name" className="text-xs font-medium text-muted-foreground">
                      {t.checkout.nameOnInvoice}
                    </label>
                    <Input
                      id="cb-name"
                      value={bName}
                      onChange={(e) => setBName(e.target.value)}
                      autoComplete="billing name"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="cb-line1" className="text-xs font-medium text-muted-foreground">
                      {t.profile.addressLine1}
                    </label>
                    <AddressAutocomplete
                      id="cb-line1"
                      value={bLine1}
                      onChange={setBLine1}
                      onSelect={(s) => {
                        setBCity(s.city)
                        setBState(s.state)
                        setBPostal(s.postalCode)
                        setBCountry(s.country)
                      }}
                      autoComplete="billing address-line1"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="cb-line2" className="text-xs font-medium text-muted-foreground">
                      {t.profile.addressLine2}{' '}
                      <span className="font-normal opacity-60">{t.profile.optional}</span>
                    </label>
                    <Input
                      id="cb-line2"
                      value={bLine2}
                      onChange={(e) => setBLine2(e.target.value)}
                      autoComplete="billing address-line2"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="cb-city"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {t.profile.city}
                      </label>
                      <Input
                        id="cb-city"
                        value={bCity}
                        onChange={(e) => setBCity(e.target.value)}
                        autoComplete="billing address-level2"
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="cb-state"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {t.profile.stateProvince}
                      </label>
                      <StateProvinceField
                        id="cb-state"
                        value={bState}
                        country={bCountry}
                        onValueChange={setBState}
                        autoComplete="billing address-level1"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="cb-postal"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {t.profile.postalCode}
                      </label>
                      <Input
                        id="cb-postal"
                        value={bPostal}
                        onChange={(e) => setBPostal(e.target.value)}
                        autoComplete="billing postal-code"
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="cb-country"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {t.profile.country}
                      </label>
                      <select
                        id="cb-country"
                        value={bCountry}
                        onChange={(e) => setBCountry(e.target.value)}
                        autoComplete="billing country"
                        required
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

                  {user && !billingAddrId && (
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={saveBilling}
                        onChange={(e) => setSaveBilling(e.target.checked)}
                      />
                      {t.checkout.saveBillingToAccount}
                    </label>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                {t.checkout.payment}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5 pt-5">
              <div className="rounded-lg border border-dashed bg-muted/40 p-3 text-xs text-muted-foreground">
                {t.checkout.demoNotice}
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  {t.checkout.paymentMethod}
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PAYMENT_METHODS.map((m) => {
                    // Disabled methods (admin → Integrations) stay visible but
                    // can't be picked — shown dimmed with an "unavailable" note
                    // so a shopper isn't left wondering where a method went.
                    const available = enabledMethods.includes(m.id)
                    const active = available && selectedMethod === m.id
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => available && setPaymentMethod(m.id)}
                        disabled={!available}
                        aria-pressed={active}
                        className={cn(
                          'flex flex-col items-center justify-center gap-0.5 rounded-lg border px-3 py-2 text-sm transition-colors',
                          active && 'border-foreground bg-muted font-medium',
                          !active &&
                            available &&
                            'border-input text-muted-foreground hover:bg-muted/50',
                          !available &&
                            'cursor-not-allowed border-dashed border-input text-muted-foreground/50'
                        )}
                      >
                        <span className="flex items-center gap-1.5">
                          {m.id === 'card' && <CreditCard className="h-4 w-4" />}
                          {m.label}
                        </span>
                        {!available && (
                          <span className="text-[10px] font-normal uppercase tracking-wide">
                            {t.checkout.methodUnavailable}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {selectedMethod === 'card' ? (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="c-card-name"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      {t.checkout.nameOnCard}
                    </label>
                    <Input
                      id="c-card-name"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      autoComplete="cc-name"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="c-card-num"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      {t.checkout.cardNumber}
                    </label>
                    <Input
                      id="c-card-num"
                      inputMode="numeric"
                      placeholder="4242 4242 4242 4242"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      autoComplete="cc-number"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="c-card-exp"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {t.checkout.expiry}
                      </label>
                      <Input
                        id="c-card-exp"
                        inputMode="numeric"
                        placeholder="MM/YY"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        autoComplete="cc-exp"
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="c-card-cvc"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {t.checkout.cvc}
                      </label>
                      <Input
                        id="c-card-cvc"
                        inputMode="numeric"
                        placeholder="123"
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        autoComplete="cc-csc"
                        required
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
                  {t.checkout.redirectNotice.replace(
                    '{method}',
                    PAYMENT_METHODS.find((m) => m.id === selectedMethod)?.label ?? ''
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </form>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="rounded-xl border bg-card p-6 space-y-4 sticky top-24">
            <h2 className="text-lg font-semibold">{t.checkout.orderSummary}</h2>
            <Separator />
            <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={`${item.product.id}-${item.size}`} className="flex gap-3 text-sm">
                  <div className="relative h-16 w-12 flex-shrink-0 overflow-hidden rounded bg-muted">
                    <Image
                      src={item.product.image}
                      alt={item.product.name}
                      fill
                      className="object-cover"
                      sizes="48px"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{item.product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.size} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="font-medium whitespace-nowrap">
                    {formatPrice(item.product.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
            <Separator />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.cart.subtotal}</span>
                <span>{formatPrice(totalPrice)}</span>
              </div>
              {discount && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {t.cart.discount} ({discount.code} · {discount.discountPercent}%)
                  </span>
                  <span>−{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.cart.shipping}</span>
                <span>
                  {charges.shipping === 0 ? t.checkout.shippingFree : formatPrice(charges.shipping)}
                </span>
              </div>
            </div>
            <Separator />
            <DiscountCodeForm />
            <Separator />
            <div className="flex justify-between font-medium text-base">
              <span>{t.cart.total}</span>
              <span>{formatPrice(charges.total)}</span>
            </div>
            {charges.tax > 0 && (
              <p className="text-right text-xs text-muted-foreground">
                {t.cart.vatIncluded.replace('{amount}', formatPrice(charges.tax))}
              </p>
            )}
            {settings.checkoutNote && (
              <p className="text-xs text-muted-foreground">{settings.checkoutNote}</p>
            )}
            {error && <p className="text-xs text-destructive">{error}</p>}
            <Button
              type="submit"
              form="checkout-form"
              size="lg"
              className="w-full"
              disabled={submitting || requiresVerification}
            >
              {submitting
                ? t.checkout.placingOrder
                : `${t.checkout.placeOrder} — ${formatPrice(charges.total)}`}
            </Button>
            <p className="text-xs text-muted-foreground text-center">{t.checkout.legalNotice}</p>
          </div>
        </div>
      </div>

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} />
    </div>
  )
}

function VerifyBlock({
  email,
  onResend,
}: {
  email: string
  onResend: (email: string) => Promise<void>
}) {
  const { t } = useLocale()
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(id)
  }, [cooldown])

  async function resend() {
    if (cooldown > 0 || state === 'sending' || !email) return
    setState('sending')
    try {
      await onResend(email)
      setState('sent')
      setCooldown(60)
    } catch {
      setState('error')
    }
  }

  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
      <div className="flex items-start gap-3">
        <Mail className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="flex-1 min-w-0 space-y-2">
          <p className="font-medium">{t.verify.checkoutBlockTitle}</p>
          <p className="text-sm text-amber-800/90 break-words">
            {email
              ? t.verify.checkoutBlockBody.replace('{email}', email)
              : t.verify.checkoutBlockBodyNoEmail}
          </p>
          <div className="flex items-center gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resend}
              disabled={cooldown > 0 || state === 'sending'}
            >
              {state === 'sending'
                ? t.verify.resending
                : cooldown > 0
                  ? t.verify.cooldown.replace('{seconds}', String(cooldown))
                  : t.verify.resend}
            </Button>
            {state === 'sent' && (
              <span className="text-xs text-emerald-700">{t.verify.resent}</span>
            )}
            {state === 'error' && (
              <span className="text-xs text-destructive">{t.verify.resendError}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
