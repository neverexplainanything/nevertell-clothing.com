import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProductCard } from '@/components/product-card'
import { getFeaturedProducts, getHero } from '@/lib/api'
import { getLocaleAndDictionary } from '@/lib/i18n/server'

export default async function HomePage() {
  const [featured, hero] = await Promise.all([getFeaturedProducts(), getHero()])
  const { t } = await getLocaleAndDictionary()

  const categories = [
    {
      label: t.nav.men,
      href: '/products?category=men',
      image: 'https://picsum.photos/seed/cat-men/800/600',
    },
    {
      label: t.nav.women,
      href: '/products?category=women',
      image: 'https://picsum.photos/seed/cat-women/800/600',
    },
    {
      label: t.nav.accessories,
      href: '/products?category=accessories',
      image: 'https://picsum.photos/seed/cat-acc/800/600',
    },
  ]

  return (
    <div>
      {/* Hero */}
      <section className="relative flex items-center justify-center min-h-[85vh] bg-muted overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${hero.image})` }}
        />
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative z-10 text-center text-white px-4 max-w-2xl mx-auto">
          {hero.eyebrow && (
            <p className="text-sm font-medium tracking-widest uppercase mb-4 opacity-80">
              {hero.eyebrow}
            </p>
          )}
          <h1 className="text-5xl sm:text-7xl font-semibold tracking-tight leading-none mb-6">
            {hero.heading}
          </h1>
          <Button
            render={<Link href={hero.ctaHref} />}
            size="lg"
            className="bg-white text-black [a]:hover:bg-accent [a]:hover:text-accent-foreground rounded-full px-8 transition-colors"
          >
            {hero.ctaLabel} <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </section>

      {/* Categories */}
      <section className="container mx-auto px-4 sm:px-6 py-20">
        <h2 className="text-2xl font-semibold mb-8">{t.home.shopByCategory}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.label}
              href={cat.href}
              className="group relative overflow-hidden rounded-xl aspect-[4/3] bg-muted"
            >
              <div
                className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                style={{ backgroundImage: `url(${cat.image})` }}
              />
              <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors" />
              <div className="absolute inset-0 flex items-end p-6">
                <div>
                  <h3 className="text-white text-xl font-semibold">{cat.label}</h3>
                  <p className="text-white/70 text-sm mt-1 flex items-center gap-1">
                    {t.home.shopNowSmall} <ArrowRight className="h-3 w-3" />
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="container mx-auto px-4 sm:px-6 pb-20">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-semibold">{t.home.featuredPieces}</h2>
          <Button variant="ghost" render={<Link href="/products" />} className="text-sm">
            {t.home.viewAll} <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Banner */}
      <section className="bg-foreground text-background py-20 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-semibold mb-8">{t.home.tagline}</h2>
          <Button
            variant="outline"
            render={<Link href="/products" />}
            className="bg-transparent border-background/40 text-background hover:bg-accent hover:text-accent-foreground hover:border-accent rounded-full px-8 transition-colors"
          >
            {t.home.shopNow}
          </Button>
        </div>
      </section>
    </div>
  )
}
