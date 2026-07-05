/**
 * Seed Supabase with catalogue data (products + categories).
 * Usage: bun run seed
 *
 * Uses the service-role key so it can bypass RLS (product/category writes are
 * admin-only). Reads config from the environment — Bun auto-loads .env / .env.local:
 *
 *   NEXT_PUBLIC_SUPABASE_URL       (or SUPABASE_URL)
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * For local dev these are printed by `bunx supabase start`.
 */

import { createClient } from '@supabase/supabase-js'
import { products } from '../src/lib/products'

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321'
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_SERVICE_ROLE_KEY (printed by `bunx supabase start`).')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

// Human-readable names for the category slugs used across the catalogue.
const CATEGORY_NAMES: Record<string, string> = {
  men: 'Men',
  women: 'Women',
  accessories: 'Accessories',
}

async function seedCategories() {
  const slugs = [...new Set(products.map((p) => p.category))].filter(Boolean)
  const rows = slugs.map((slug, i) => ({
    slug,
    name: CATEGORY_NAMES[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1),
    sort_order: i,
  }))
  const { error } = await supabase.from('categories').upsert(rows, { onConflict: 'slug' })
  if (error) throw error
  console.log(`Categories: ${rows.length} upserted.`)
}

async function seedProducts() {
  const rows = products.map((p) => ({
    slug: p.slug,
    name: p.name,
    price: p.price,
    original_price: p.originalPrice ?? null,
    category: p.category,
    subcategory: p.subcategory ?? '',
    image: p.image,
    images: p.images ?? [],
    description: p.description ?? '',
    details: p.details ?? [],
    sizes: p.sizes ?? [],
    colors: p.colors ?? [],
    stock_by_size: p.stockBySize ?? null,
    featured: p.featured ?? false,
    is_new: p.isNew ?? false,
    on_sale: p.onSale ?? false,
    early_access: p.earlyAccess ?? false,
    status: p.status ?? '',
    release_date: p.releaseDate ?? null,
  }))
  const { error } = await supabase.from('products').upsert(rows, { onConflict: 'slug' })
  if (error) throw error
  console.log(`Products: ${rows.length} upserted.`)
}

async function main() {
  await seedCategories()
  await seedProducts()
  console.log('\nDone.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
