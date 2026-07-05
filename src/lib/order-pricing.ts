import type { StoreSettings } from './api'

export type OrderCharges = {
  // Goods total after the discount.
  goodsTotal: number
  shipping: number
  // The VAT portion already contained in goodsTotal + shipping — shown for
  // transparency, never added on top (see computeOrderCharges).
  tax: number
  // Grand total the customer pays: goodsTotal + shipping (VAT-inclusive).
  total: number
  // True when the free-shipping threshold was met.
  freeShipping: boolean
}

// Derives shipping and the VAT breakdown for an order.
//
// Prices in this store are VAT-INCLUSIVE — the figure on a product already
// contains tax, as EU consumer law requires for B2C pricing. So tax is not
// added at checkout: the grand total is simply goods (after discount) plus
// shipping, and `tax` reports how much VAT is *already inside* that total.
// Shipping is free once the (pre-discount) subtotal reaches the configured
// threshold; a threshold of 0 disables free shipping.
export function computeOrderCharges(
  subtotal: number,
  discountAmount: number,
  settings: StoreSettings
): OrderCharges {
  const goodsTotal = Math.max(0, subtotal - discountAmount)

  const freeShipping =
    settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold
  const shipping = freeShipping ? 0 : Math.max(0, settings.shippingFlatRate)

  const total = +(goodsTotal + shipping).toFixed(2)

  // VAT already contained in the gross total: total − total / (1 + rate).
  const rate = Math.max(0, settings.taxRatePercent)
  const tax = rate > 0 ? +(total - total / (1 + rate / 100)).toFixed(2) : 0

  return { goodsTotal, shipping, tax, total, freeShipping }
}
