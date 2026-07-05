import type { MetadataRoute } from 'next'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nevertell-clothing.com'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/checkout', '/cart', '/orders', '/profile', '/verify'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
