// Admin data layer, on Supabase. Every call runs client-side as the signed-in
// admin user; the RLS policies grant is_admin() full access to the admin-managed
// tables (see the Phase C/D migrations), so no service-role key ever reaches the
// browser. Mutations record an audit_log entry (the acting admin is stamped by a
// trigger, not trusted from the client).
import { getSupabaseBrowserClient } from './supabase/client'
import type { Product } from './products'
import type { Order, OrderStatus, PaymentStatus, ReturnRequestStatus, ReviewStatus } from './api'

const sb = getSupabaseBrowserClient

// ─── audit log ───────────────────────────────────────────────────────────────

type AuditAction = 'create' | 'update' | 'delete'

async function logAudit(
  action: AuditAction,
  target: string,
  recordId: string,
  summary: string
): Promise<void> {
  try {
    await sb().from('audit_log').insert({ action, target, record_id: recordId, summary })
  } catch {
    // Audit is a convenience, not a correctness invariant — never re-throw.
  }
}

export type AuditEntry = {
  id: string
  action: AuditAction
  target: string
  recordId: string
  summary: string
  userEmail: string
  created: string
}

export async function adminListAuditLog(): Promise<AuditEntry[]> {
  const { data, error } = await sb()
    .from('audit_log')
    .select('id, action, target, record_id, summary, user_email, created_at')
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw error
  return (data ?? []).map((r) => ({
    id: r.id,
    action: r.action,
    target: r.target,
    recordId: r.record_id ?? '',
    summary: r.summary ?? '',
    userEmail: r.user_email ?? '',
    created: r.created_at,
  }))
}

// ─── products ────────────────────────────────────────────────────────────────

const PRODUCT_COLS =
  'id, slug, name, price, original_price, category, subcategory, image, images, description, details, sizes, colors, stock_by_size, featured, is_new, on_sale, early_access, status, release_date, created_at'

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

function rowToProduct(r: ProductRow): Product {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    price: r.price,
    originalPrice: r.original_price || undefined,
    category: r.category,
    subcategory: r.subcategory,
    image: r.image,
    images: r.images?.length ? r.images : r.image ? [r.image] : [],
    description: r.description,
    details: r.details ?? [],
    sizes: r.sizes ?? [],
    colors: r.colors ?? [],
    stockBySize: r.stock_by_size ?? undefined,
    featured: r.featured,
    isNew: r.is_new,
    onSale: r.on_sale,
    earlyAccess: r.early_access,
    status: r.status || undefined,
    releaseDate: r.release_date || undefined,
  }
}

export type ProductInput = Omit<Product, 'id'>

function productInputToRow(input: ProductInput): Record<string, unknown> {
  return {
    slug: input.slug,
    name: input.name,
    price: input.price,
    original_price: input.originalPrice ?? null,
    category: input.category,
    subcategory: input.subcategory,
    image: input.image,
    images: input.images,
    description: input.description,
    details: input.details,
    sizes: input.sizes,
    colors: input.colors,
    stock_by_size: input.stockBySize ?? null,
    featured: !!input.featured,
    is_new: !!input.isNew,
    on_sale: !!input.onSale,
    early_access: !!input.earlyAccess,
    status: input.status ?? '',
    release_date: input.releaseDate || null,
  }
}

export async function adminListProducts(): Promise<Product[]> {
  const { data, error } = await sb()
    .from('products')
    .select(PRODUCT_COLS)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as ProductRow[]).map(rowToProduct)
}

export async function adminGetProduct(id: string): Promise<Product> {
  const { data, error } = await sb().from('products').select(PRODUCT_COLS).eq('id', id).single()
  if (error) throw error
  return rowToProduct(data as ProductRow)
}

export async function adminCreateProduct(input: ProductInput): Promise<Product> {
  const { data, error } = await sb()
    .from('products')
    .insert(productInputToRow(input))
    .select(PRODUCT_COLS)
    .single()
  if (error) throw error
  const product = rowToProduct(data as ProductRow)
  await logAudit('create', 'products', product.id, `Created product “${product.name}”`)
  return product
}

export async function adminUpdateProduct(id: string, input: ProductInput): Promise<Product> {
  const { data, error } = await sb()
    .from('products')
    .update(productInputToRow(input))
    .eq('id', id)
    .select(PRODUCT_COLS)
    .single()
  if (error) throw error
  const product = rowToProduct(data as ProductRow)
  await logAudit('update', 'products', product.id, `Updated product “${product.name}”`)
  return product
}

export async function adminDeleteProduct(id: string): Promise<void> {
  const { data } = await sb().from('products').select('name').eq('id', id).maybeSingle()
  const { error } = await sb().from('products').delete().eq('id', id)
  if (error) throw error
  await logAudit('delete', 'products', id, `Deleted product “${data?.name ?? id}”`)
}

// ─── discount codes ──────────────────────────────────────────────────────────

export type AdminDiscountCode = {
  id: string
  code: string
  discountPercent: number
  minSubtotal: number
  expiresAt: string
  active: boolean
  oncePerCustomer: boolean
  created: string
}

type DiscountRow = {
  id: string
  code: string
  discount_percent: number
  min_subtotal: number | null
  expires_at: string | null
  active: boolean
  once_per_customer: boolean
  created_at: string
}

function rowToDiscount(r: DiscountRow): AdminDiscountCode {
  return {
    id: r.id,
    code: r.code,
    discountPercent: r.discount_percent,
    minSubtotal: r.min_subtotal ?? 0,
    expiresAt: r.expires_at ?? '',
    active: !!r.active,
    oncePerCustomer: !!r.once_per_customer,
    created: r.created_at,
  }
}

export type DiscountCodeInput = Omit<AdminDiscountCode, 'id' | 'created'>

function discountInputToRow(input: DiscountCodeInput): Record<string, unknown> {
  return {
    code: input.code.trim().toUpperCase(),
    discount_percent: input.discountPercent,
    min_subtotal: input.minSubtotal,
    expires_at: input.expiresAt || null,
    active: input.active,
    once_per_customer: input.oncePerCustomer,
  }
}

const DISCOUNT_COLS =
  'id, code, discount_percent, min_subtotal, expires_at, active, once_per_customer, created_at'

export async function adminListDiscountCodes(): Promise<AdminDiscountCode[]> {
  const { data, error } = await sb()
    .from('discount_codes')
    .select(DISCOUNT_COLS)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as DiscountRow[]).map(rowToDiscount)
}

export async function adminCreateDiscountCode(
  input: DiscountCodeInput
): Promise<AdminDiscountCode> {
  const { data, error } = await sb()
    .from('discount_codes')
    .insert(discountInputToRow(input))
    .select(DISCOUNT_COLS)
    .single()
  if (error) throw error
  const code = rowToDiscount(data as DiscountRow)
  await logAudit('create', 'discount_codes', code.id, `Created code ${code.code}`)
  return code
}

export async function adminUpdateDiscountCode(
  id: string,
  input: DiscountCodeInput
): Promise<AdminDiscountCode> {
  const { data, error } = await sb()
    .from('discount_codes')
    .update(discountInputToRow(input))
    .eq('id', id)
    .select(DISCOUNT_COLS)
    .single()
  if (error) throw error
  const code = rowToDiscount(data as DiscountRow)
  await logAudit('update', 'discount_codes', code.id, `Updated code ${code.code}`)
  return code
}

export async function adminDeleteDiscountCode(id: string): Promise<void> {
  const { data } = await sb().from('discount_codes').select('code').eq('id', id).maybeSingle()
  const { error } = await sb().from('discount_codes').delete().eq('id', id)
  if (error) throw error
  await logAudit('delete', 'discount_codes', id, `Deleted code ${data?.code ?? id}`)
}

// ─── orders ──────────────────────────────────────────────────────────────────

export type AdminOrder = Order & { tracking: string }

type OrderRow = {
  id: string
  created_at: string
  updated_at: string
  user_id: string | null
  email: string
  items: Order['items'] | null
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
  shipping_address: Order['shippingAddress']
  billing_name: string | null
  billing_address: Order['billingAddress']
  tracking: string | null
}

function rowToOrder(r: OrderRow): AdminOrder {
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
    tracking: r.tracking ?? '',
  }
}

export async function adminListOrders(): Promise<AdminOrder[]> {
  const { data, error } = await sb()
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as OrderRow[]).map(rowToOrder)
}

export async function adminUpdateOrder(
  id: string,
  patch: { status?: OrderStatus; tracking?: string; paymentStatus?: PaymentStatus }
): Promise<AdminOrder> {
  const row: Record<string, unknown> = {}
  if (patch.status !== undefined) row.status = patch.status
  if (patch.tracking !== undefined) row.tracking = patch.tracking
  if (patch.paymentStatus !== undefined) row.payment_status = patch.paymentStatus
  const { data, error } = await sb().from('orders').update(row).eq('id', id).select('*').single()
  if (error) throw error
  const parts: string[] = []
  if (patch.status) parts.push(`status → ${patch.status}`)
  if (patch.paymentStatus) parts.push(`payment → ${patch.paymentStatus}`)
  if (patch.tracking !== undefined) parts.push('tracking updated')
  await logAudit(
    'update',
    'orders',
    id,
    `Order ${id.slice(-8).toUpperCase()}: ${parts.join(', ') || 'updated'}`
  )
  return rowToOrder(data as OrderRow)
}

// ─── stock reminders ─────────────────────────────────────────────────────────

export type StockReminderGroup = {
  productId: string
  productName: string
  productSlug: string
  size: string
  count: number
  emails: string[]
  ids: string[]
  earliest: string
}

type StockReminderRow = {
  id: string
  product_id: string
  size: string
  email: string
  created_at: string
  products: { name: string; slug: string } | null
}

export async function adminListStockReminders(): Promise<StockReminderGroup[]> {
  const { data, error } = await sb()
    .from('stock_reminders')
    .select('id, product_id, size, email, created_at, products(name, slug)')
    .eq('notified', false)
    .order('created_at', { ascending: true })
  if (error) throw error

  const groups = new Map<string, StockReminderGroup>()
  for (const r of (data as unknown as StockReminderRow[]) ?? []) {
    if (!r.products) continue
    const key = `${r.product_id}|${r.size}`
    const existing = groups.get(key)
    if (existing) {
      existing.count += 1
      existing.emails.push(r.email)
      existing.ids.push(r.id)
    } else {
      groups.set(key, {
        productId: r.product_id,
        productName: r.products.name,
        productSlug: r.products.slug,
        size: r.size,
        count: 1,
        emails: [r.email],
        ids: [r.id],
        earliest: r.created_at,
      })
    }
  }
  return Array.from(groups.values()).sort((a, b) => b.count - a.count)
}

export async function adminMarkRemindersNotified(ids: string[]): Promise<void> {
  const { error } = await sb().from('stock_reminders').update({ notified: true }).in('id', ids)
  if (error) throw error
  await logAudit(
    'update',
    'stock_reminders',
    ids[0] ?? '',
    `Marked ${ids.length} restock request${ids.length === 1 ? '' : 's'} as notified`
  )
}

// ─── media (Storage uploads) ─────────────────────────────────────────────────

export type UploadedMedia = { id: string; url: string }

export type MediaItem = {
  id: string
  url: string
  alt: string
  created: string
}

export async function adminUploadMedia(file: File): Promise<UploadedMedia> {
  const supabase = sb()
  // Namespaced, collision-resistant object key.
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `${Date.now()}-${safeName}`
  const { error: upErr } = await supabase.storage.from('media').upload(path, file)
  if (upErr) throw upErr
  const url = supabase.storage.from('media').getPublicUrl(path).data.publicUrl
  const { data, error } = await supabase
    .from('media')
    .insert({ path, url, alt: '' })
    .select('id')
    .single()
  if (error) throw error
  await logAudit('create', 'media', data.id, `Uploaded ${file.name}`)
  return { id: data.id, url }
}

export async function adminListMedia(): Promise<MediaItem[]> {
  const { data, error } = await sb()
    .from('media')
    .select('id, url, alt, created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((r) => ({
    id: r.id,
    url: r.url,
    alt: r.alt ?? '',
    created: r.created_at,
  }))
}

export async function adminDeleteMedia(id: string): Promise<void> {
  const supabase = sb()
  const { data } = await supabase.from('media').select('path').eq('id', id).maybeSingle()
  if (data?.path) await supabase.storage.from('media').remove([data.path])
  const { error } = await supabase.from('media').delete().eq('id', id)
  if (error) throw error
  await logAudit('delete', 'media', id, `Deleted media ${id}`)
}

// ─── customers ───────────────────────────────────────────────────────────────

export type Customer = {
  id: string
  email: string
  name: string
  isAdmin: boolean
  verified: boolean
  earlyAccessApproved: boolean
  created: string
  orderCount: number
  totalSpent: number
  lastOrderAt: string
}

type ProfileRow = {
  id: string
  email: string
  name: string | null
  is_admin: boolean
  verified: boolean
  early_access_approved: boolean
  created_at: string
}

function orderTotal(o: AdminOrder): number {
  // Prices are VAT-inclusive — tax is already contained in the subtotal.
  return Math.max(0, o.subtotal - o.discountAmount) + o.shippingCost
}

export async function adminListCustomers(): Promise<Customer[]> {
  const [{ data: profiles, error }, orders] = await Promise.all([
    sb()
      .from('profiles')
      .select('id, email, name, is_admin, verified, early_access_approved, created_at')
      .order('created_at', { ascending: false }),
    adminListOrders(),
  ])
  if (error) throw error

  const byUser = new Map<string, { count: number; spent: number; last: string }>()
  for (const o of orders) {
    if (!o.user || o.status === 'cancelled') continue
    const agg = byUser.get(o.user) ?? { count: 0, spent: 0, last: '' }
    agg.count += 1
    agg.spent += orderTotal(o)
    if (o.created > agg.last) agg.last = o.created
    byUser.set(o.user, agg)
  }

  return (profiles as ProfileRow[]).map((u) => {
    const agg = byUser.get(u.id)
    return {
      id: u.id,
      email: u.email,
      name: u.name ?? '',
      isAdmin: !!u.is_admin,
      verified: !!u.verified,
      earlyAccessApproved: !!u.early_access_approved,
      created: u.created_at,
      orderCount: agg?.count ?? 0,
      totalSpent: agg?.spent ?? 0,
      lastOrderAt: agg?.last ?? '',
    }
  })
}

export async function adminSetUserAdmin(id: string, isAdmin: boolean): Promise<void> {
  const { data, error } = await sb()
    .from('profiles')
    .update({ is_admin: isAdmin })
    .eq('id', id)
    .select('email')
    .single()
  if (error) throw error
  await logAudit(
    'update',
    'users',
    id,
    `${isAdmin ? 'Granted' : 'Revoked'} admin for ${data.email}`
  )
}

export async function adminSetUserEarlyAccess(
  id: string,
  earlyAccessApproved: boolean
): Promise<void> {
  const { data, error } = await sb()
    .from('profiles')
    .update({ early_access_approved: earlyAccessApproved })
    .eq('id', id)
    .select('email')
    .single()
  if (error) throw error
  await logAudit(
    'update',
    'users',
    id,
    `${earlyAccessApproved ? 'Granted' : 'Revoked'} early access for ${data.email}`
  )
}

// ─── pre-saves ───────────────────────────────────────────────────────────────

export type PresaveGroup = {
  productId: string
  productName: string
  productSlug: string
  productStatus: string
  count: number
  emails: string[]
  earliest: string
}

type PresaveRow = {
  product_id: string
  user_id: string
  created_at: string
  products: { name: string; slug: string; status: string } | null
}

export async function adminListPresaves(): Promise<PresaveGroup[]> {
  const supabase = sb()
  const { data, error } = await supabase
    .from('presaves')
    .select('product_id, user_id, created_at, products(name, slug, status)')
    .order('created_at', { ascending: true })
  if (error) throw error
  const rows = (data as unknown as PresaveRow[]) ?? []

  // Look up subscriber emails in one query (presaves.user_id → auth.users has no
  // PostgREST embed to profiles, so resolve emails separately).
  const userIds = [...new Set(rows.map((r) => r.user_id))]
  const emailById = new Map<string, string>()
  if (userIds.length > 0) {
    const { data: profs } = await supabase.from('profiles').select('id, email').in('id', userIds)
    for (const p of profs ?? []) emailById.set(p.id, p.email)
  }

  const groups = new Map<string, PresaveGroup>()
  for (const r of rows) {
    if (!r.products) continue
    const email = emailById.get(r.user_id) ?? '—'
    const existing = groups.get(r.product_id)
    if (existing) {
      existing.count += 1
      existing.emails.push(email)
    } else {
      groups.set(r.product_id, {
        productId: r.product_id,
        productName: r.products.name,
        productSlug: r.products.slug,
        productStatus: r.products.status ?? '',
        count: 1,
        emails: [email],
        earliest: r.created_at,
      })
    }
  }
  return Array.from(groups.values()).sort((a, b) => b.count - a.count)
}

// ─── wishlist insights ───────────────────────────────────────────────────────

export type WishlistInsight = {
  productId: string
  productName: string
  productSlug: string
  count: number
}

type WishlistRow = {
  product_id: string
  products: { name: string; slug: string } | null
}

export async function adminListWishlistInsights(): Promise<WishlistInsight[]> {
  const { data, error } = await sb()
    .from('wishlist_items')
    .select('product_id, products(name, slug)')
  if (error) throw error

  const groups = new Map<string, WishlistInsight>()
  for (const r of (data as unknown as WishlistRow[]) ?? []) {
    if (!r.products) continue
    const existing = groups.get(r.product_id)
    if (existing) existing.count += 1
    else
      groups.set(r.product_id, {
        productId: r.product_id,
        productName: r.products.name,
        productSlug: r.products.slug,
        count: 1,
      })
  }
  return Array.from(groups.values()).sort((a, b) => b.count - a.count)
}

// ─── broadcast notifications ─────────────────────────────────────────────────

export async function adminBroadcast(title: string, body: string): Promise<number> {
  const { data, error } = await sb().from('profiles').select('id')
  if (error) throw error
  return broadcastTo(
    (data ?? []).map((u) => u.id),
    title,
    body,
    `Broadcast “${title}”`
  )
}

export async function adminBroadcastToUsers(
  userIds: string[],
  title: string,
  body: string
): Promise<number> {
  return broadcastTo(
    userIds,
    title,
    body,
    `Sent “${title}” to ${userIds.length} customer${userIds.length === 1 ? '' : 's'}`
  )
}

async function broadcastTo(
  userIds: string[],
  title: string,
  body: string,
  auditSummary: string
): Promise<number> {
  if (userIds.length === 0) return 0
  const rows = userIds.map((user_id) => ({
    user_id,
    type: 'announcement',
    title,
    body,
    read: false,
  }))
  const { data, error } = await sb().from('notifications').insert(rows).select('id')
  const sent = error ? 0 : (data?.length ?? 0)
  await logAudit('create', 'notifications', '', `${auditSummary} (${sent} delivered)`)
  if (error) throw error
  return sent
}

// ─── store settings ──────────────────────────────────────────────────────────

export type StoreSettingsInput = {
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

export type AdminStoreSettings = StoreSettingsInput & { id: string }

const STORE_SETTINGS_COLS =
  'id, store_name, support_email, whatsapp_number, press_contact_name, press_contact_role, press_contact_email, press_contact_phone, shipping_flat_rate, free_shipping_threshold, tax_rate_percent, checkout_note'

export async function adminGetStoreSettings(): Promise<AdminStoreSettings> {
  const { data: r, error } = await sb()
    .from('store_settings')
    .select(STORE_SETTINGS_COLS)
    .order('created_at', { ascending: true })
    .limit(1)
    .single()
  if (error) throw error
  return {
    id: r.id,
    storeName: r.store_name ?? '',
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
}

export async function adminUpdateStoreSettings(
  id: string,
  input: StoreSettingsInput
): Promise<void> {
  const { error } = await sb()
    .from('store_settings')
    .update({
      store_name: input.storeName,
      support_email: input.supportEmail,
      whatsapp_number: input.whatsappNumber,
      press_contact_name: input.pressContactName,
      press_contact_role: input.pressContactRole,
      press_contact_email: input.pressContactEmail,
      press_contact_phone: input.pressContactPhone,
      shipping_flat_rate: input.shippingFlatRate,
      free_shipping_threshold: input.freeShippingThreshold,
      tax_rate_percent: input.taxRatePercent,
      checkout_note: input.checkoutNote,
    })
    .eq('id', id)
  if (error) throw error
  await logAudit('update', 'store_settings', id, 'Updated store settings')
}

// ─── site access lock ────────────────────────────────────────────────────────

export type SiteLock = {
  enabled: boolean
  // Whether a shared password has ever been set. The password itself (and its
  // hash) is never exposed to the browser.
  hasPassword: boolean
  // Custom gate copy. Empty means the storefront falls back to DEFAULT_LOCK_*.
  heading: string
  message: string
}

export async function adminGetSiteLock(): Promise<SiteLock> {
  const { data, error } = await sb().rpc('admin_get_site_lock')
  if (error) throw error
  const r = (data ?? {}) as {
    enabled?: boolean
    hasPassword?: boolean
    heading?: string
    message?: string
  }
  return {
    enabled: !!r.enabled,
    hasPassword: !!r.hasPassword,
    heading: r.heading ?? '',
    message: r.message ?? '',
  }
}

// Toggles the lock, sets the gate copy, and optionally (re)sets the shared
// password. Pass a non-empty password to rotate it — which also revokes every
// outstanding unlock cookie. Enabling without a password on record throws
// (surfaced in the admin UI).
export async function adminSetSiteLock(input: {
  enabled: boolean
  password?: string
  heading: string
  message: string
}): Promise<void> {
  const trimmed = input.password?.trim() ? input.password : null
  const { error } = await sb().rpc('admin_set_site_lock', {
    p_enabled: input.enabled,
    p_password: trimmed,
    p_heading: input.heading,
    p_message: input.message,
  })
  if (error) throw error
  await logAudit(
    'update',
    'site_lock',
    'site_lock',
    `${input.enabled ? 'Enabled' : 'Disabled'} site lock${trimmed ? ' and set password' : ''}`
  )
}

// ─── homepage hero ───────────────────────────────────────────────────────────

export type HeroInput = {
  eyebrow: string
  heading: string
  ctaLabel: string
  ctaHref: string
  image: string
}

export type AdminHero = HeroInput & { id: string }

export async function adminGetHero(): Promise<AdminHero> {
  const { data: r, error } = await sb()
    .from('hero_content')
    .select('id, eyebrow, heading, cta_label, cta_href, image')
    .order('created_at', { ascending: true })
    .limit(1)
    .single()
  if (error) throw error
  return {
    id: r.id,
    eyebrow: r.eyebrow ?? '',
    heading: r.heading ?? '',
    ctaLabel: r.cta_label ?? '',
    ctaHref: r.cta_href ?? '',
    image: r.image ?? '',
  }
}

export async function adminUpdateHero(id: string, input: HeroInput): Promise<void> {
  const { error } = await sb()
    .from('hero_content')
    .update({
      eyebrow: input.eyebrow,
      heading: input.heading,
      cta_label: input.ctaLabel,
      cta_href: input.ctaHref,
      image: input.image,
    })
    .eq('id', id)
  if (error) throw error
  await logAudit('update', 'hero_content', id, 'Updated homepage hero')
}

// ─── refunds ─────────────────────────────────────────────────────────────────

export type RefundStatus = 'pending' | 'completed' | 'rejected'

export type AdminRefund = {
  id: string
  order: string
  orderRef: string
  orderEmail: string
  amount: number
  reason: string
  status: RefundStatus
  created: string
}

type RefundRow = {
  id: string
  order_id: string
  amount: number
  reason: string | null
  status: RefundStatus
  created_at: string
  orders: { email: string } | null
}

function rowToRefund(r: RefundRow): AdminRefund {
  return {
    id: r.id,
    order: r.order_id,
    orderRef: r.order_id ? r.order_id.slice(-8).toUpperCase() : '—',
    orderEmail: r.orders?.email ?? '',
    amount: r.amount,
    reason: r.reason ?? '',
    status: r.status,
    created: r.created_at,
  }
}

export type RefundInput = {
  order: string
  amount: number
  reason: string
  status: RefundStatus
}

const REFUND_COLS = 'id, order_id, amount, reason, status, created_at, orders(email)'

export async function adminListRefunds(): Promise<AdminRefund[]> {
  const { data, error } = await sb()
    .from('refunds')
    .select(REFUND_COLS)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as unknown as RefundRow[]).map(rowToRefund)
}

export async function adminCreateRefund(input: RefundInput): Promise<AdminRefund> {
  const { data, error } = await sb()
    .from('refunds')
    .insert({
      order_id: input.order,
      amount: input.amount,
      reason: input.reason,
      status: input.status,
    })
    .select(REFUND_COLS)
    .single()
  if (error) throw error
  await logAudit(
    'create',
    'refunds',
    data.id,
    `Recorded refund of ${input.amount} on order ${input.order.slice(-8).toUpperCase()}`
  )
  return rowToRefund(data as unknown as RefundRow)
}

export async function adminUpdateRefund(id: string, input: RefundInput): Promise<AdminRefund> {
  const { data, error } = await sb()
    .from('refunds')
    .update({
      order_id: input.order,
      amount: input.amount,
      reason: input.reason,
      status: input.status,
    })
    .eq('id', id)
    .select(REFUND_COLS)
    .single()
  if (error) throw error
  await logAudit('update', 'refunds', id, `Refund set to ${input.status}`)
  return rowToRefund(data as unknown as RefundRow)
}

export async function adminDeleteRefund(id: string): Promise<void> {
  const { error } = await sb().from('refunds').delete().eq('id', id)
  if (error) throw error
  await logAudit('delete', 'refunds', id, `Deleted refund ${id}`)
}

// ─── reviews (moderation) ────────────────────────────────────────────────────

export type AdminReview = {
  id: string
  product: string
  productName: string
  productSlug: string
  authorName: string
  rating: number
  title: string
  comment: string
  status: ReviewStatus
  created: string
}

type AdminReviewRow = {
  id: string
  product_id: string
  author_name: string
  rating: number
  title: string | null
  comment: string
  status: ReviewStatus | null
  created_at: string
  products: { name: string; slug: string } | null
}

function rowToAdminReview(r: AdminReviewRow): AdminReview {
  return {
    id: r.id,
    product: r.product_id,
    productName: r.products?.name ?? '(deleted product)',
    productSlug: r.products?.slug ?? '',
    authorName: r.author_name,
    rating: r.rating,
    title: r.title ?? '',
    comment: r.comment,
    status: r.status ?? 'approved',
    created: r.created_at,
  }
}

const ADMIN_REVIEW_COLS =
  'id, product_id, author_name, rating, title, comment, status, created_at, products(name, slug)'

export async function adminListReviews(): Promise<AdminReview[]> {
  const { data, error } = await sb()
    .from('reviews')
    .select(ADMIN_REVIEW_COLS)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as unknown as AdminReviewRow[]).map(rowToAdminReview)
}

export async function adminSetReviewStatus(id: string, status: ReviewStatus): Promise<AdminReview> {
  const { data, error } = await sb()
    .from('reviews')
    .update({ status })
    .eq('id', id)
    .select(ADMIN_REVIEW_COLS)
    .single()
  if (error) throw error
  await logAudit('update', 'reviews', id, `Review ${status}`)
  return rowToAdminReview(data as unknown as AdminReviewRow)
}

export async function adminDeleteReview(id: string): Promise<void> {
  const { error } = await sb().from('reviews').delete().eq('id', id)
  if (error) throw error
  await logAudit('delete', 'reviews', id, `Removed a review`)
}

// ─── categories ──────────────────────────────────────────────────────────────

export type Category = {
  id: string
  name: string
  slug: string
  description: string
  sortOrder: number
  created: string
}

type CategoryRow = {
  id: string
  name: string
  slug: string
  description: string | null
  sort_order: number | null
  created_at: string
}

function rowToCategory(r: CategoryRow): Category {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description ?? '',
    sortOrder: r.sort_order ?? 0,
    created: r.created_at,
  }
}

export type CategoryInput = Omit<Category, 'id' | 'created'>

const CATEGORY_COLS = 'id, name, slug, description, sort_order, created_at'

export async function adminListCategories(): Promise<Category[]> {
  const { data, error } = await sb()
    .from('categories')
    .select(CATEGORY_COLS)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
  if (error) throw error
  return (data as CategoryRow[]).map(rowToCategory)
}

export async function adminCreateCategory(input: CategoryInput): Promise<Category> {
  const { data, error } = await sb()
    .from('categories')
    .insert({
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      description: input.description,
      sort_order: input.sortOrder,
    })
    .select(CATEGORY_COLS)
    .single()
  if (error) throw error
  const cat = rowToCategory(data as CategoryRow)
  await logAudit('create', 'categories', cat.id, `Created category “${cat.name}”`)
  return cat
}

export async function adminUpdateCategory(id: string, input: CategoryInput): Promise<Category> {
  const { data, error } = await sb()
    .from('categories')
    .update({
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      description: input.description,
      sort_order: input.sortOrder,
    })
    .eq('id', id)
    .select(CATEGORY_COLS)
    .single()
  if (error) throw error
  const cat = rowToCategory(data as CategoryRow)
  await logAudit('update', 'categories', cat.id, `Updated category “${cat.name}”`)
  return cat
}

export async function adminDeleteCategory(id: string): Promise<void> {
  const { data } = await sb().from('categories').select('name').eq('id', id).maybeSingle()
  const { error } = await sb().from('categories').delete().eq('id', id)
  if (error) throw error
  await logAudit('delete', 'categories', id, `Deleted category “${data?.name ?? id}”`)
}

// ─── integrations ────────────────────────────────────────────────────────────

export type Integration = {
  id: string
  key: string
  name: string
  category: string
  description: string
  enabled: boolean
  sortOrder: number
}

type IntegrationRow = {
  id: string
  key: string
  name: string
  category: string
  description: string | null
  enabled: boolean
  sort_order: number | null
}

function rowToIntegration(r: IntegrationRow): Integration {
  return {
    id: r.id,
    key: r.key,
    name: r.name,
    category: r.category,
    description: r.description ?? '',
    enabled: !!r.enabled,
    sortOrder: r.sort_order ?? 0,
  }
}

export async function adminListIntegrations(): Promise<Integration[]> {
  const { data, error } = await sb()
    .from('integrations')
    .select('id, key, name, category, description, enabled, sort_order')
    .order('category', { ascending: true })
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
  if (error) throw error
  return (data as IntegrationRow[]).map(rowToIntegration)
}

export async function adminSetIntegrationEnabled(
  id: string,
  enabled: boolean
): Promise<Integration> {
  const { data, error } = await sb()
    .from('integrations')
    .update({ enabled })
    .eq('id', id)
    .select('id, key, name, category, description, enabled, sort_order')
    .single()
  if (error) throw error
  const integration = rowToIntegration(data as IntegrationRow)
  await logAudit(
    'update',
    'integrations',
    id,
    `${enabled ? 'Enabled' : 'Disabled'} integration “${integration.name}”`
  )
  return integration
}

// ─── contact messages ────────────────────────────────────────────────────────

export type ContactMessage = {
  id: string
  name: string
  email: string
  subject: string
  message: string
  handled: boolean
  created: string
}

export async function adminListContactMessages(): Promise<ContactMessage[]> {
  const { data, error } = await sb()
    .from('contact_messages')
    .select('id, name, email, subject, message, handled, created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    subject: r.subject,
    message: r.message,
    handled: !!r.handled,
    created: r.created_at,
  }))
}

export async function adminSetContactHandled(id: string, handled: boolean): Promise<void> {
  const { error } = await sb().from('contact_messages').update({ handled }).eq('id', id)
  if (error) throw error
  await logAudit(
    'update',
    'contact_messages',
    id,
    `${handled ? 'Marked' : 'Reopened'} contact message`
  )
}

export async function adminDeleteContactMessage(id: string): Promise<void> {
  const { error } = await sb().from('contact_messages').delete().eq('id', id)
  if (error) throw error
  await logAudit('delete', 'contact_messages', id, `Deleted contact message ${id}`)
}

// ─── return requests ─────────────────────────────────────────────────────────

export type AdminReturnRequest = {
  id: string
  order: string
  orderRef: string
  orderEmail: string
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
  orders: { email: string } | null
}

function rowToReturnRequest(r: ReturnRequestRow): AdminReturnRequest {
  return {
    id: r.id,
    order: r.order_id,
    orderRef: r.order_id ? r.order_id.slice(-8).toUpperCase() : '—',
    orderEmail: r.orders?.email ?? '',
    reason: r.reason ?? '',
    status: r.status,
    created: r.created_at,
  }
}

const RETURN_COLS = 'id, order_id, reason, status, created_at, orders(email)'

export async function adminListReturnRequests(): Promise<AdminReturnRequest[]> {
  const { data, error } = await sb()
    .from('return_requests')
    .select(RETURN_COLS)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as unknown as ReturnRequestRow[]).map(rowToReturnRequest)
}

export async function adminUpdateReturnRequest(
  id: string,
  status: ReturnRequestStatus
): Promise<AdminReturnRequest> {
  const { data, error } = await sb()
    .from('return_requests')
    .update({ status })
    .eq('id', id)
    .select(RETURN_COLS)
    .single()
  if (error) throw error
  await logAudit('update', 'return_requests', id, `Return request → ${status}`)
  return rowToReturnRequest(data as unknown as ReturnRequestRow)
}
