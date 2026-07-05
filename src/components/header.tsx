import Link from 'next/link'
import { CartSheet } from '@/components/cart-sheet'
import { MobileMenu } from '@/components/mobile-menu'
import { UserMenu } from '@/components/user-menu'
import { NotificationsBell } from '@/components/notifications-bell'
import { ChatbotTrigger } from '@/components/chatbot-trigger'
import { LanguageSwitcher } from '@/components/language-switcher'
import { SearchDialog } from '@/components/search-dialog'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import { getCategories } from '@/lib/api'

export async function Header() {
  const { t } = await getLocaleAndDictionary()
  const categories = await getCategories()

  // Known slugs keep their localised label; admin-added categories show the
  // name set in Admin → Categories.
  const navLabels: Record<string, string> = {
    men: t.nav.men,
    women: t.nav.women,
    accessories: t.nav.accessories,
  }
  // Fall back to the original three if the categories collection is empty or
  // unreachable, so the nav is never blank.
  const categoryLinks =
    categories.length > 0
      ? categories.map((c) => ({
          href: `/products?category=${c.slug}`,
          label: navLabels[c.slug] ?? c.name,
        }))
      : [
          { href: '/products?category=men', label: t.nav.men },
          { href: '/products?category=women', label: t.nav.women },
          { href: '/products?category=accessories', label: t.nav.accessories },
        ]

  const navLinks = [{ href: '/products', label: t.nav.all }, ...categoryLinks]

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center px-4 sm:px-6">
        <MobileMenu links={navLinks} openMenuLabel={t.nav.openMenu} />

        <Link href="/" className="mr-8 font-semibold text-lg tracking-tight">
          NEVERTELL
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <SearchDialog />
          <LanguageSwitcher />
          <ChatbotTrigger />
          <NotificationsBell />
          <UserMenu />
          <CartSheet />
        </div>
      </div>
    </header>
  )
}
