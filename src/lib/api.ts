import { supabaseAnon } from './supabase/anon'
import { getSupabaseBrowserClient } from './supabase/client'
import type { Product } from './products'
import { applyProductFilters, EMPTY_FILTER_STATE, type ProductFilterState } from './product-filters'
import { PAYMENT_METHODS, type PaymentMethod } from './payment'

// ─────────────────────────────────────────────────────────────────────────────
// Supabase data layer.
//
// Every read wraps its call in try/catch and returns [] / null / a default so
// pages render even when Supabase is unreachable. Column names are snake_case in
// Postgres; the toX() mappers translate to the camelCase domain types the UI
// already expects.
// ─────────────────────────────────────────────────────────────────────────────

export type OrderItem = {
  productId: string
  productSlug?: string
  productName: string
  productImage?: string
  size: string
  quantity: number
  price: number
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'

export type PaymentStatus = 'unpaid' | 'paid' | 'failed'

export type ShippingAddress = {
  line1?: string
  line2?: string
  city?: string
  state?: string
  postalCode?: string
  country?: string
}

export type Order = {
  id: string
  created: string
  updated: string
  user: string
  email: string
  items: OrderItem[]
  subtotal: number
  discountCode: string
  discountAmount: number
  shippingCost: number
  taxAmount: number
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentMethod: string
  paymentRef: string
  shippingName: string
  shippingAddress: ShippingAddress | null
  billingName: string
  billingAddress: ShippingAddress | null
}

// ─── products ────────────────────────────────────────────────────────────────

type ProductRow = {
  id: string
  slug: string
  name: string
  price: number
  original_price: number | null
  category: string
  subcategory: string
  image: string
  images: string[] | null
  description: string
  details: string[] | null
  sizes: string[] | null
  colors: string[] | null
  stock_by_size: Record<string, number> | null
  featured: boolean
  is_new: boolean
  on_sale: boolean
  early_access: boolean
  status: '' | 'available' | 'preorder' | 'coming-soon'
  release_date: string | null
}

const PRODUCT_COLUMNS =
  'id, slug, name, price, original_price, category, subcategory, image, images, description, details, sizes, colors, stock_by_size, featured, is_new, on_sale, early_access, status, release_date, created_at'

function toProduct(r: ProductRow): Product {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    price: r.price,
    originalPrice: r.original_price || undefined,
    category: r.category,
    subcategory: r.subcategory,
    image: r.image,
    images: r.images?.length ? r.images : [r.image],
    description: r.description,
    details: r.details ?? [],
    sizes: r.sizes ?? [],
    colors: r.colors ?? [],
    stockBySize: r.stock_by_size ?? undefined,
    featured: r.featured,
    isNew: r.is_new,
    onSale: r.on_sale,
    earlyAccess: r.early_access,
    // Normalise the "unset" select value to undefined so the frontend's
    // `status ?? 'available'` default applies cleanly.
    status: r.status || undefined,
    releaseDate: r.release_date || undefined,
  }
}

export async function getProducts(options?: {
  category?: string
  sort?: string
  filters?: ProductFilterState
}): Promise<Product[]> {
  try {
    let query = supabaseAnon.from('products').select(PRODUCT_COLUMNS)

    if (options?.category && options.category !== 'all') {
      query = query.eq('category', options.category)
    }

    switch (options?.sort) {
      case 'price-asc':
        query = query.order('price', { ascending: true })
        break
      case 'price-desc':
        query = query.order('price', { ascending: false })
        break
      case 'new':
        query = query
          .order('is_new', { ascending: false })
          .order('created_at', { ascending: false })
        break
      case 'best-selling':
        query = query
          .order('total_sold', { ascending: false })
          .order('created_at', { ascending: false })
        break
      case 'name-asc':
        query = query.order('name', { ascending: true })
        break
      default:
        query = query.order('created_at', { ascending: false })
    }

    const { data, error } = await query
    if (error) throw error

    const products = (data as ProductRow[]).map(toProduct)
    return applyProductFilters(products, options?.filters ?? EMPTY_FILTER_STATE)
  } catch {
    return []
  }
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    const { data, error } = await supabaseAnon
      .from('products')
      .select(PRODUCT_COLUMNS)
      .eq('slug', slug)
      .maybeSingle()
    if (error) throw error
    return data ? toProduct(data as ProductRow) : null
  } catch {
    return null
  }
}

export async function getFeaturedProducts(): Promise<Product[]> {
  try {
    const { data, error } = await supabaseAnon
      .from('products')
      .select(PRODUCT_COLUMNS)
      .eq('featured', true)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data as ProductRow[]).map(toProduct)
  } catch {
    return []
  }
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return []
  try {
    const { data, error } = await supabaseAnon
      .from('products')
      .select(PRODUCT_COLUMNS)
      .in('id', ids)
    if (error) throw error
    const byId = new Map((data as ProductRow[]).map((r) => [r.id, toProduct(r)]))
    // Preserve caller-supplied order so the UI matches "most recently added".
    return ids.map((id) => byId.get(id)).filter((p): p is Product => !!p)
  } catch {
    return []
  }
}

export async function getRelatedProducts(category: string, excludeId: string): Promise<Product[]> {
  try {
    const { data, error } = await supabaseAnon
      .from('products')
      .select(PRODUCT_COLUMNS)
      .eq('category', category)
      .neq('id', excludeId)
      .limit(4)
    if (error) throw error
    return (data as ProductRow[]).map(toProduct)
  } catch {
    return []
  }
}

export async function getAllSlugs(): Promise<string[]> {
  try {
    const { data, error } = await supabaseAnon.from('products').select('slug')
    if (error) throw error
    return (data as { slug: string }[]).map((r) => r.slug)
  } catch {
    return []
  }
}

// ─── categories ──────────────────────────────────────────────────────────────

export type StoreCategory = { name: string; slug: string }

// Catalogue categories for storefront navigation, ordered by the admin's
// sort order. Returns [] on failure so the header can fall back gracefully.
export async function getCategories(): Promise<StoreCategory[]> {
  try {
    const { data, error } = await supabaseAnon
      .from('categories')
      .select('name, slug')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true })
    if (error) throw error
    return data as StoreCategory[]
  } catch {
    return []
  }
}

// ─── store settings ──────────────────────────────────────────────────────────

export type StoreSettings = {
  storeName: string
  supportEmail: string
  whatsappNumber: string
  pressContactName: string
  pressContactRole: string
  pressContactEmail: string
  pressContactPhone: string
  shippingFlatRate: number
  freeShippingThreshold: number
  taxRatePercent: number
  checkoutNote: string
}

// Used both as the seed defaults and as the fallback when the backend is
// unreachable — keeps checkout pricing deterministic with no store configured.
export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Nevertell',
  supportEmail: '',
  whatsappNumber: '',
  pressContactName: '',
  pressContactRole: '',
  pressContactEmail: '',
  pressContactPhone: '',
  shippingFlatRate: 0,
  freeShippingThreshold: 0,
  taxRatePercent: 0,
  checkoutNote: '',
}

type StoreSettingsRow = {
  store_name: string | null
  support_email: string | null
  whatsapp_number: string | null
  press_contact_name: string | null
  press_contact_role: string | null
  press_contact_email: string | null
  press_contact_phone: string | null
  shipping_flat_rate: number | null
  free_shipping_threshold: number | null
  tax_rate_percent: number | null
  checkout_note: string | null
}

// Reads the single store_settings row. Returns the defaults on any failure — or
// when the table doesn't exist yet (lands in Phase B) — so the storefront keeps
// pricing orders regardless.
export async function getStoreSettings(): Promise<StoreSettings> {
  try {
    const { data, error } = await supabaseAnon
      .from('store_settings')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()
    if (error) throw error
    if (!data) return DEFAULT_STORE_SETTINGS
    const r = data as StoreSettingsRow
    return {
      storeName: r.store_name || DEFAULT_STORE_SETTINGS.storeName,
      supportEmail: r.support_email ?? '',
      whatsappNumber: r.whatsapp_number ?? '',
      pressContactName: r.press_contact_name ?? '',
      pressContactRole: r.press_contact_role ?? '',
      pressContactEmail: r.press_contact_email ?? '',
      pressContactPhone: r.press_contact_phone ?? '',
      shippingFlatRate: r.shipping_flat_rate ?? 0,
      freeShippingThreshold: r.free_shipping_threshold ?? 0,
      taxRatePercent: r.tax_rate_percent ?? 0,
      checkoutNote: r.checkout_note ?? '',
    }
  } catch {
    return DEFAULT_STORE_SETTINGS
  }
}

// ─── site access lock ────────────────────────────────────────────────────────

// Verifies the shared site password against the server-side hash via the
// unlock_site RPC (the hash never leaves Postgres). Returns the unlock token to
// store in the gate cookie on success, or null on a wrong password / when the
// lock isn't enabled. A write-style helper, so it throws on transport errors
// rather than swallowing them — the /locked page surfaces the failure.
export async function unlockSite(password: string): Promise<string | null> {
  const { data, error } = await supabaseAnon.rpc('unlock_site', { p_password: password })
  if (error) throw error
  return (data as string | null) ?? null
}

// Custom copy for the /locked gate. Public (shown to every visitor), so it's an
// anon read. Empty strings mean "fall back to DEFAULT_LOCK_* in the UI". Degrades
// to empty on any failure so the gate still renders its defaults.
export type SiteLockContent = { heading: string; message: string }

export async function getSiteLockContent(): Promise<SiteLockContent> {
  try {
    const { data, error } = await supabaseAnon.rpc('get_site_lock_content')
    if (error) throw error
    const r = (data ?? {}) as { heading?: string; message?: string }
    return { heading: r.heading ?? '', message: r.message ?? '' }
  } catch {
    return { heading: '', message: '' }
  }
}

// ─── hero content ────────────────────────────────────────────────────────────

export type Hero = {
  eyebrow: string
  heading: string
  ctaLabel: string
  ctaHref: string
  image: string
}

export const DEFAULT_HERO: Hero = {
  eyebrow: 'Spring 2026',
  heading: 'Never Explain Anything.',
  ctaLabel: 'Shop Now',
  ctaHref: '/products',
  image: 'https://picsum.photos/seed/hero-fashion/1600/900',
}

type HeroRow = {
  eyebrow: string | null
  heading: string | null
  cta_label: string | null
  cta_href: string | null
  image: string | null
}

// Reads the single hero_content row. Returns DEFAULT_HERO on any failure — or
// until the table exists (Phase B) — so the homepage always renders. Each field
// also falls back individually so a cleared input never leaves an empty hero.
export async function getHero(): Promise<Hero> {
  try {
    const { data, error } = await supabaseAnon
      .from('hero_content')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()
    if (error) throw error
    if (!data) return DEFAULT_HERO
    const r = data as HeroRow
    return {
      eyebrow: r.eyebrow || DEFAULT_HERO.eyebrow,
      heading: r.heading || DEFAULT_HERO.heading,
      ctaLabel: r.cta_label || DEFAULT_HERO.ctaLabel,
      ctaHref: r.cta_href || DEFAULT_HERO.ctaHref,
      image: r.image || DEFAULT_HERO.image,
    }
  } catch {
    return DEFAULT_HERO
  }
}

// ─── integrations (enabled payment methods) ──────────────────────────────────

// Reads which payment methods the admin left enabled. Returns every known method
// on any failure — or until the integrations table exists (Phase C) — so a
// misconfiguration never makes checkout unreachable.
export async function getEnabledPaymentMethods(): Promise<PaymentMethod[]> {
  const all = PAYMENT_METHODS.map((m) => m.id)
  try {
    const { data, error } = await supabaseAnon
      .from('integrations')
      .select('key')
      .eq('category', 'payment')
      .eq('enabled', true)
    if (error) throw error
    const enabled = (data as { key: string }[])
      .map((r) => r.key.replace(/^payment\./, ''))
      .filter((id): id is PaymentMethod => all.includes(id as PaymentMethod))
    return enabled.length > 0 ? enabled : all
  } catch {
    return all
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// Authed data layer (orders, discounts, reviews, returns, stock reminders,
// contact). These run on the browser client with the caller's session; RLS and
// the Phase C/D triggers enforce ownership, the review purchase-gate, and order
// anti-tamper repricing server-side.
// ═════════════════════════════════════════════════════════════════════════════

// ─── orders ──────────────────────────────────────────────────────────────────

type OrderRow = {
  id: string
  created_at: string
  updated_at: string
  user_id: string | null
  email: string
  items: OrderItem[] | null
  subtotal: number
  discount_code: string | null
  discount_amount: number | null
  shipping_cost: number | null
  tax_amount: number | null
  status: OrderStatus
  payment_status: PaymentStatus | null
  payment_method: string | null
  payment_ref: string | null
  shipping_name: string | null
  shipping_address: ShippingAddress | null
  billing_name: string | null
  billing_address: ShippingAddress | null
}

function toOrder(r: OrderRow): Order {
  return {
    id: r.id,
    created: r.created_at,
    updated: r.updated_at,
    user: r.user_id ?? '',
    email: r.email,
    items: r.items ?? [],
    subtotal: r.subtotal,
    discountCode: r.discount_code ?? '',
    discountAmount: r.discount_amount ?? 0,
    shippingCost: r.shipping_cost ?? 0,
    taxAmount: r.tax_amount ?? 0,
    status: r.status,
    paymentStatus: r.payment_status || 'unpaid',
    paymentMethod: r.payment_method ?? '',
    paymentRef: r.payment_ref ?? '',
    shippingName: r.shipping_name ?? '',
    shippingAddress: r.shipping_address,
    billingName: r.billing_name ?? '',
    billingAddress: r.billing_address ?? null,
  }
}

export type CreateOrderInput = {
  email: string
  items: OrderItem[]
  subtotal: number
  discountCode?: string
  discountAmount?: number
  shippingCost?: number
  taxAmount?: number
  paymentStatus?: PaymentStatus
  paymentMethod?: string
  paymentRef?: string
  shippingName: string
  shippingAddress: ShippingAddress
  billingName?: string
  billingAddress?: ShippingAddress
}

// Throws on failure (unlike the read helpers) so checkout can surface a real
// error instead of silently dropping the order. Works for both signed-in users
// and guests: RLS requires an authed insert to set user_id = auth.uid(), and a
// guest (anon) insert to leave user_id null — the unguessable id is the guest's
// access token via the get_order RPC.
export async function createOrder(input: CreateOrderInput): Promise<Order> {
  // Routed through the create_order RPC (not a direct insert) so guest checkout
  // gets its order row back — guests can't SELECT orders, which a RETURNING
  // insert would require. user_id is set server-side from auth.uid(); the
  // orders_before_insert trigger reprices and re-validates the discount/stock.
  const { data, error } = await getSupabaseBrowserClient().rpc('create_order', {
    payload: {
      email: input.email,
      items: input.items,
      subtotal: input.subtotal,
      discount_code: input.discountCode ?? '',
      discount_amount: input.discountAmount ?? 0,
      shipping_cost: input.shippingCost ?? 0,
      tax_amount: input.taxAmount ?? 0,
      // Mock-payment only: the client reports the payment outcome. With a real
      // gateway this must be set server-side from a verified webhook, never
      // trusted from the browser.
      payment_status: input.paymentStatus ?? 'unpaid',
      payment_method: input.paymentMethod ?? '',
      payment_ref: input.paymentRef ?? '',
      shipping_name: input.shippingName,
      shipping_address: input.shippingAddress,
      billing_name: input.billingName ?? '',
      billing_address: input.billingAddress ?? null,
    },
  })

  if (error) throw error
  const row = (Array.isArray(data) ? data[0] : data) as OrderRow | undefined
  if (!row) throw new Error('Order creation returned no row')
  return toOrder(row)
}

export async function getOrderById(id: string): Promise<Order | null> {
  try {
    const supabase = getSupabaseBrowserClient()
    // SECURITY DEFINER RPC: returns the single order for an exact id, covering
    // both the owner and guest-by-id confirmation paths without exposing a
    // listable guest-order surface.
    const { data, error } = await supabase.rpc('get_order', { p_id: id })
    if (error) throw error
    const row = (Array.isArray(data) ? data[0] : data) as OrderRow | undefined
    return row ? toOrder(row) : null
  } catch {
    return null
  }
}

// Orders for the signed-in user, newest first. RLS scopes results to the owner,
// so guests / errors yield [].
export async function getMyOrders(): Promise<Order[]> {
  try {
    const supabase = getSupabaseBrowserClient()
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data as OrderRow[]).map(toOrder)
  } catch {
    return []
  }
}

// ─── discount codes ──────────────────────────────────────────────────────────

export type DiscountCode = {
  id: string
  code: string
  discountPercent: number
  minSubtotal: number
}

type DiscountCodeRow = {
  id: string
  code: string
  discount_percent: number
  min_subtotal: number | null
  expires_at: string | null
  active: boolean
  once_per_customer: boolean
}

export type WelcomeOffer = { code: string; discountPercent: number }

// The welcome discount lives in the database, so the newsletter popup fetches it
// at runtime. Returns the first active one-time-per-customer code, or null.
export async function getWelcomeOffer(): Promise<WelcomeOffer | null> {
  try {
    const { data, error } = await supabaseAnon
      .from('discount_codes')
      .select('code, discount_percent')
      .eq('once_per_customer', true)
      .eq('active', true)
      .limit(1)
      .maybeSingle<{ code: string; discount_percent: number }>()
    if (error) throw error
    return data ? { code: data.code, discountPercent: data.discount_percent } : null
  } catch {
    return null
  }
}

// Back-compat wrapper for callers that only need the code string.
export async function getWelcomeCode(): Promise<string | null> {
  const offer = await getWelcomeOffer()
  return offer?.code ?? null
}

export type DiscountResult =
  | { ok: true; discount: DiscountCode }
  | { ok: false; reason: 'not_found' | 'expired' | 'min_subtotal' | 'error'; minSubtotal?: number }

export async function validateDiscountCode(
  code: string,
  subtotal: number
): Promise<DiscountResult> {
  const trimmed = code.trim().toUpperCase()
  if (!trimmed || !/^[A-Z0-9_-]+$/.test(trimmed)) {
    return { ok: false, reason: 'not_found' }
  }

  try {
    const { data, error } = await supabaseAnon
      .from('discount_codes')
      .select('id, code, discount_percent, min_subtotal, expires_at, active, once_per_customer')
      .eq('code', trimmed)
      .eq('active', true)
      .maybeSingle<DiscountCodeRow>()
    if (error) throw error
    if (!data) return { ok: false, reason: 'not_found' }

    if (data.expires_at && new Date(data.expires_at) < new Date()) {
      return { ok: false, reason: 'expired' }
    }

    const minSubtotal = data.min_subtotal || 0
    if (subtotal < minSubtotal) {
      return { ok: false, reason: 'min_subtotal', minSubtotal }
    }

    return {
      ok: true,
      discount: {
        id: data.id,
        code: data.code,
        discountPercent: data.discount_percent,
        minSubtotal,
      },
    }
  } catch {
    return { ok: false, reason: 'error' }
  }
}

// ─── stock reminders (Phase D) ───────────────────────────────────────────────

export type StockReminderResult =
  { ok: true; alreadySubscribed: boolean } | { ok: false; reason: 'invalid_email' | 'error' }

export async function createStockReminder(input: {
  productId: string
  size: string
  email: string
}): Promise<StockReminderResult> {
  const email = input.email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, reason: 'invalid_email' }
  }

  try {
    const { error } = await getSupabaseBrowserClient()
      .from('stock_reminders')
      .insert({ product_id: input.productId, size: input.size, email, notified: false })
    if (error) {
      // Unique index (product + size + email) — treat a duplicate as success so
      // the user sees the same confirmation either way.
      if (error.code === '23505') return { ok: true, alreadySubscribed: true }
      throw error
    }
    return { ok: true, alreadySubscribed: false }
  } catch {
    return { ok: false, reason: 'error' }
  }
}

export type MyStockReminder = {
  id: string
  size: string
  productName: string
  productSlug: string
  productImage: string
  created: string
}

type MyStockReminderRow = {
  id: string
  size: string
  created_at: string
  products: { name: string; slug: string; image: string } | null
}

// Pending back-in-stock reminders for the signed-in customer. RLS matches them
// to the caller's account email; empty for guests / on error.
export async function getMyStockReminders(): Promise<MyStockReminder[]> {
  try {
    const { data, error } = await getSupabaseBrowserClient()
      .from('stock_reminders')
      .select('id, size, created_at, products(name, slug, image)')
      .eq('notified', false)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data as unknown as MyStockReminderRow[]).map((r) => ({
      id: r.id,
      size: r.size,
      productName: r.products?.name ?? '—',
      productSlug: r.products?.slug ?? '',
      productImage: r.products?.image ?? '',
      created: r.created_at,
    }))
  } catch {
    return []
  }
}

// Cancels a restock reminder. RLS restricts this to the reminder's owner (email
// match) or an admin.
export async function deleteStockReminder(id: string): Promise<boolean> {
  try {
    const { error } = await getSupabaseBrowserClient().from('stock_reminders').delete().eq('id', id)
    if (error) throw error
    return true
  } catch {
    return false
  }
}

// ─── reviews (Phase D) ───────────────────────────────────────────────────────

export type ReviewStatus = 'pending' | 'approved' | 'rejected'

export type Review = {
  id: string
  product: string
  user: string
  authorName: string
  rating: number
  title: string
  comment: string
  status: ReviewStatus
  created: string
}

type ReviewRow = {
  id: string
  product_id: string
  user_id: string
  author_name: string
  rating: number
  title: string | null
  comment: string
  status: ReviewStatus | null
  created_at: string
}

function toReview(r: ReviewRow): Review {
  return {
    id: r.id,
    product: r.product_id,
    user: r.user_id,
    authorName: r.author_name,
    rating: r.rating,
    title: r.title ?? '',
    comment: r.comment,
    status: r.status ?? 'approved',
    created: r.created_at,
  }
}

const REVIEW_COLS =
  'id, product_id, user_id, author_name, rating, title, comment, status, created_at'

// Public catalogue content — only approved rows (RLS also enforces this), read
// with the anon client so the product page renders them without sign-in.
export async function getProductReviews(productId: string): Promise<Review[]> {
  try {
    const { data, error } = await supabaseAnon
      .from('reviews')
      .select(REVIEW_COLS)
      .eq('product_id', productId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data as ReviewRow[]).map(toReview)
  } catch {
    return []
  }
}

export type CreateReviewInput = {
  productId: string
  rating: number
  title: string
  comment: string
}

export type CreateReviewResult =
  | { ok: true; review: Review; pending: boolean }
  | {
      ok: false
      reason: 'not_authenticated' | 'not_purchased' | 'already_reviewed' | 'invalid' | 'error'
    }

// Reports whether the signed-in user has a non-cancelled order containing the
// product — used to gate the review form to verified purchasers. The reviews
// trigger is the real gate; this just hides the form. False for guests / errors.
export async function hasPurchasedProduct(productId: string): Promise<boolean> {
  try {
    const supabase = getSupabaseBrowserClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return false
    // RLS scopes orders to the owner, so this only ever sees the caller's.
    const { data, error } = await supabase.from('orders').select('items, status')
    if (error) throw error
    return (data ?? []).some(
      (o) =>
        o.status !== 'cancelled' &&
        ((o.items as OrderItem[] | null) ?? []).some((it) => it.productId === productId)
    )
  } catch {
    return false
  }
}

// Posting requires a signed-in user; the reviews trigger pins user/authorName/
// status server-side and enforces the purchase gate, so we only send the
// product + content and translate the trigger's errors.
export async function createReview(input: CreateReviewInput): Promise<CreateReviewResult> {
  const supabase = getSupabaseBrowserClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, reason: 'not_authenticated' }

  const rating = Math.round(input.rating)
  const comment = input.comment.trim()
  if (rating < 1 || rating > 5 || !comment) {
    return { ok: false, reason: 'invalid' }
  }

  const { data, error } = await supabase
    .from('reviews')
    .insert({ product_id: input.productId, rating, title: input.title.trim(), comment })
    .select(REVIEW_COLS)
    .single()

  if (error) {
    // 23505 = unique (user_id, product_id): one review per customer per product.
    if (error.code === '23505') return { ok: false, reason: 'already_reviewed' }
    // The trigger raises when the caller hasn't purchased the product.
    if (/purchased/i.test(error.message)) return { ok: false, reason: 'not_purchased' }
    return { ok: false, reason: 'error' }
  }

  const review = toReview(data as ReviewRow)
  return { ok: true, review, pending: review.status !== 'approved' }
}

// ─── return requests (Phase D) ───────────────────────────────────────────────

export type ReturnRequestStatus = 'requested' | 'approved' | 'rejected'

export type ReturnRequest = {
  id: string
  order: string
  reason: string
  status: ReturnRequestStatus
  created: string
}

type ReturnRequestRow = {
  id: string
  order_id: string
  reason: string | null
  status: ReturnRequestStatus
  created_at: string
}

function toReturnRequest(r: ReturnRequestRow): ReturnRequest {
  return {
    id: r.id,
    order: r.order_id,
    reason: r.reason ?? '',
    status: r.status,
    created: r.created_at,
  }
}

// Return requests the signed-in customer filed for an order. RLS restricts
// results to the owner; empty for guests / on error.
export async function getReturnRequests(orderId: string): Promise<ReturnRequest[]> {
  try {
    const { data, error } = await getSupabaseBrowserClient()
      .from('return_requests')
      .select('id, order_id, reason, status, created_at')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data as ReturnRequestRow[]).map(toReturnRequest)
  } catch {
    return []
  }
}

export type CreateReturnResult =
  | { ok: true; request: ReturnRequest }
  | { ok: false; reason: 'not_authenticated' | 'invalid' | 'error' }

// Files a return request against an order. Requires a signed-in customer; RLS's
// insert check (user_id = auth.uid()) ties it to them, and the SELECT policy on
// orders ensures they can only reference an order they own.
export async function createReturnRequest(input: {
  orderId: string
  reason: string
}): Promise<CreateReturnResult> {
  const supabase = getSupabaseBrowserClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, reason: 'not_authenticated' }

  const reason = input.reason.trim()
  if (!reason) return { ok: false, reason: 'invalid' }

  try {
    const { data, error } = await supabase
      .from('return_requests')
      .insert({ order_id: input.orderId, user_id: user.id, reason, status: 'requested' })
      .select('id, order_id, reason, status, created_at')
      .single()
    if (error) throw error
    return { ok: true, request: toReturnRequest(data as ReturnRequestRow) }
  } catch {
    return { ok: false, reason: 'error' }
  }
}

// ─── contact form (Phase D) ──────────────────────────────────────────────────

export type SubmitContactInput = {
  name: string
  email: string
  subject: string
  message: string
}

export type SubmitContactResult =
  { ok: true } | { ok: false; reason: 'invalid' | 'error'; message?: string }

export async function submitContactMessage(
  input: SubmitContactInput
): Promise<SubmitContactResult> {
  const name = input.name.trim()
  const email = input.email.trim()
  const subject = input.subject.trim()
  const message = input.message.trim()
  if (!name || !email || !subject || !message) {
    return { ok: false, reason: 'invalid' }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, reason: 'invalid' }
  }

  try {
    const { error } = await supabaseAnon
      .from('contact_messages')
      .insert({ name, email, subject, message })
    if (error) throw error
    return { ok: true }
  } catch (err) {
    const message = (err as { message?: string }).message
    return { ok: false, reason: 'error', message }
  }
}
