// Payment provider seam.
//
// The storefront checkout talks only to a `PaymentProvider`; the concrete
// provider is chosen by `getPaymentProvider()`. Today that's the built-in
// mock — no account, no network, no real money, simulated approvals. A real
// gateway (e.g. Stripe) becomes a second implementation behind this same
// interface, so the checkout flow does not change when one is added; only
// `getPaymentProvider()` and the new adapter do.

export type PaymentMethod = 'card' | 'ideal' | 'klarna' | 'revolut_pay'

export type CardDetails = {
  name: string
  number: string
  expiry: string
  cvc: string
}

export type PaymentRequest = {
  // Amount to charge, in the store's major currency unit (e.g. euros).
  amount: number
  method: PaymentMethod
  // Present only for the `card` method.
  card?: CardDetails
}

export type PaymentResult =
  { ok: true; ref: string; method: PaymentMethod } | { ok: false; reason: string }

export interface PaymentProvider {
  readonly id: string
  processPayment(req: PaymentRequest): Promise<PaymentResult>
}

// Selectable methods, in display order — a deliberately lean set for a
// Netherlands-based store. Brand names are intentionally left untranslated.
// The mock simulates all of them; a real gateway would render only those
// eligible for the shopper's country/currency/device.
export const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'card', label: 'Card' },
  { id: 'ideal', label: 'iDEAL' },
  { id: 'klarna', label: 'Klarna' },
  { id: 'revolut_pay', label: 'Revolut Pay' },
]

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function makeRef(): string {
  return `mock_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

// Stripe-compatible decline test cards, so the same numbers keep behaving the
// same way if a real Stripe integration replaces the mock later.
const DECLINE_CARDS = new Set(['4000000000000002', '4000000000009995'])

// The built-in mock provider: simulates gateway latency and approves every
// payment except the well-known decline test cards. No real money is moved.
export const mockPaymentProvider: PaymentProvider = {
  id: 'mock',
  async processPayment(req) {
    await delay(req.method === 'card' ? 1100 : 900)

    if (req.method === 'card') {
      const number = (req.card?.number ?? '').replace(/\D/g, '')
      if (number.length < 12) {
        return { ok: false, reason: 'Enter a valid card number.' }
      }
      if (DECLINE_CARDS.has(number)) {
        return { ok: false, reason: 'Your card was declined. Try a different card.' }
      }
    }

    return { ok: true, ref: makeRef(), method: req.method }
  },
}

// Returns the active payment provider. Only the mock exists today; a real
// gateway would be selected here once its API keys are configured.
export function getPaymentProvider(): PaymentProvider {
  return mockPaymentProvider
}
