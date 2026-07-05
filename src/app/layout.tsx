import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { CartProvider } from '@/lib/cart-context'
import { AuthProvider } from '@/lib/auth-context'
import { WishlistProvider } from '@/lib/wishlist-context'
import { PresaveProvider } from '@/lib/presave-context'
import { NotificationsProvider } from '@/lib/notifications-context'
import { ChatbotProvider } from '@/lib/chatbot-context'
import { LocaleProvider } from '@/lib/i18n/client'
import { getLocale } from '@/lib/i18n/server'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { NewsletterPopup } from '@/components/newsletter-popup'
import { VerifyEmailBanner } from '@/components/verify-email-banner'
import { Chatbot } from '@/components/chatbot'
import { CookieConsent } from '@/components/cookie-consent'

const zedMono = localFont({
  src: [
    { path: '../../public/fonts/zed-mono-regular.ttf', weight: '400', style: 'normal' },
    { path: '../../public/fonts/zed-mono-medium.ttf', weight: '500', style: 'normal' },
    { path: '../../public/fonts/zed-mono-semibold.ttf', weight: '600', style: 'normal' },
    { path: '../../public/fonts/zed-mono-bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-zed-mono',
})

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nevertell-clothing.com'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'NEVERTELL',
    template: '%s — NEVERTELL',
  },
  description: 'Never Explain Anything.',
  icons: {
    icon: [
      { url: '/icon-light.png', media: '(prefers-color-scheme: light)', type: 'image/png' },
      { url: '/icon-dark.png', media: '(prefers-color-scheme: dark)', type: 'image/png' },
    ],
    apple: { url: '/apple-icon.png', type: 'image/png' },
  },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  return (
    <html lang={locale} className={`${zedMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <LocaleProvider locale={locale}>
          <AuthProvider>
            <WishlistProvider>
              <PresaveProvider>
                <NotificationsProvider>
                  <ChatbotProvider>
                    <CartProvider>
                      <Header />
                      <VerifyEmailBanner />
                      <main className="flex-1">{children}</main>
                      <Footer />
                      <NewsletterPopup />
                      <Chatbot />
                      <CookieConsent />
                    </CartProvider>
                  </ChatbotProvider>
                </NotificationsProvider>
              </PresaveProvider>
            </WishlistProvider>
          </AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  )
}
