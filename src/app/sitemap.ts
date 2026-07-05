import type { MetadataRoute } from 'next'
import { getAllSlugs } from '@/lib/api'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nevertell-clothing.com'

// Static catalogue / content routes that always exist.
const STATIC_ROUTES = [
  '/',
  '/products',
  '/about',
  '/faq',
  '/contact',
  '/shipping-returns',
  '/size-guide',
  '/sustainability',
  '/press',
  '/privacy',
  '/terms',
  '/cookies',
] as const

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: now,
  }))

  const slugs = await getAllSlugs()
  const productEntries: MetadataRoute.Sitemap = slugs.map((slug) => ({
    url: `${SITE_URL}/products/${slug}`,
    lastModified: now,
  }))

  return [...staticEntries, ...productEntries]
}
