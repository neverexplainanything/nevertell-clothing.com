import Link from 'next/link'
import { Download, Mail, ArrowUpRight, Newspaper } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import { getStoreSettings } from '@/lib/api'
import { formatDate, type Locale } from '@/lib/i18n/dictionaries'

type Coverage = {
  outlet: string
  headline: string
  date: string
  href: string
}

type Release = {
  date: string
  title: string
  excerpt: string
}

type Content = {
  eyebrow: string
  title: string
  intro: string
  contactTitle: string
  kitTitle: string
  kitBody: string
  kitItems: { title: string; size: string }[]
  releasesTitle: string
  releases: Release[]
  coverageTitle: string
  coverage: Coverage[]
  factsTitle: string
  facts: { label: string; value: string }[]
}

const CONTENT: Record<Locale, Content> = {
  en: {
    eyebrow: 'Press',
    title: 'For editors, journalists & curators.',
    intro:
      'Everything you need to write about Nevertell — fact sheets, founder portraits, lookbooks and direct contact.',
    contactTitle: 'Press contact',
    kitTitle: 'Press kit',
    kitBody:
      'Brand assets, founder bios and high-resolution imagery for the current season. Updated each collection drop.',
    kitItems: [
      { title: 'Brand fact sheet (PDF)', size: '480 KB' },
      { title: 'SS/26 lookbook (PDF)', size: '24 MB' },
      { title: 'Founder portraits, hi-res', size: '38 MB ZIP' },
      { title: 'Logos & wordmarks', size: '6 MB ZIP' },
    ],
    releasesTitle: 'Recent press releases',
    releases: [
      {
        date: '2026-04-22',
        title: 'Nevertell relaunches its online flagship',
        excerpt:
          'A rebuilt nevertell-clothing.com brings the full catalogue, a faster checkout and free-repairs booking to every market the brand ships to.',
      },
      {
        date: '2026-02-10',
        title: 'SS/26 collection: One Hundred and Two Pieces',
        excerpt:
          'The Spring/Summer 2026 collection introduces a regenerative-linen capsule and a renewed take on the brand’s signature merino.',
      },
      {
        date: '2025-11-04',
        title: 'Nevertell joins B Corp community',
        excerpt:
          'Certified with a score of 112.4, placing the brand in the top decile of fashion certifications globally.',
      },
      {
        date: '2025-09-15',
        title: 'Free repairs for life on every Nevertell piece',
        excerpt:
          'A new in-house repair service opens in Amsterdam, offered free for life on every Nevertell garment.',
      },
    ],
    coverageTitle: 'In the press',
    coverage: [
      {
        outlet: 'Vogue Business',
        headline: 'The case for boring fashion: inside Nevertell’s quiet rise.',
        date: '2026-03-18',
        href: '#',
      },
      {
        outlet: 'Financial Times — How to Spend It',
        headline: 'Amsterdam’s most considered new brand.',
        date: '2026-02-02',
        href: '#',
      },
      {
        outlet: 'Monocle',
        headline: 'Nevertell on building a fashion company that doesn’t want to scale.',
        date: '2025-12-08',
        href: '#',
      },
      {
        outlet: 'Het Parool',
        headline: 'Stille mode, luide ambities — Nevertell opent op de Prinsengracht.',
        date: '2025-10-21',
        href: '#',
      },
      {
        outlet: 'WWD',
        headline: 'A Dutch knitwear label is rewriting what “premium” means.',
        date: '2025-08-30',
        href: '#',
      },
    ],
    factsTitle: 'Quick facts',
    facts: [
      { label: 'Founded', value: '2019, Amsterdam' },
      { label: 'Founders', value: 'Iris van der Meer, Daan Pieters' },
      { label: 'Headcount', value: '32 people' },
      { label: 'Markets', value: '34 countries' },
      { label: 'Stockists', value: '47 stores worldwide' },
      { label: 'Certifications', value: 'B Corp, Fair Wear, GOTS' },
    ],
  },
  nl: {
    eyebrow: 'Pers',
    title: 'Voor redacteuren, journalisten & curatoren.',
    intro:
      'Alles wat je nodig hebt om over Nevertell te schrijven — factsheets, oprichterportretten, lookbooks en direct contact.',
    contactTitle: 'Perscontact',
    kitTitle: 'Persmap',
    kitBody:
      'Merkmateriaal, oprichter-bio’s en hi-res beelden voor het huidige seizoen. Bij elke collectie bijgewerkt.',
    kitItems: [
      { title: 'Merk factsheet (PDF)', size: '480 KB' },
      { title: 'SS/26 lookbook (PDF)', size: '24 MB' },
      { title: 'Oprichterportretten, hi-res', size: '38 MB ZIP' },
      { title: 'Logo’s & wordmarks', size: '6 MB ZIP' },
    ],
    releasesTitle: 'Recente persberichten',
    releases: [
      {
        date: '2026-04-22',
        title: 'Nevertell lanceert vernieuwde online flagship',
        excerpt:
          'Een herbouwde nevertell-clothing.com brengt de volledige collectie, een snellere checkout en het boeken van gratis reparaties naar elke markt waar het merk levert.',
      },
      {
        date: '2026-02-10',
        title: 'SS/26-collectie: Honderdtwee stukken',
        excerpt:
          'De Lente/Zomer 2026-collectie introduceert een capsule van regeneratief linnen en een vernieuwde kijk op het kenmerkende merino.',
      },
      {
        date: '2025-11-04',
        title: 'Nevertell sluit zich aan bij B Corp',
        excerpt:
          'Gecertificeerd met een score van 112,4, waarmee het merk in het hoogste deciel van modecertificeringen wereldwijd valt.',
      },
      {
        date: '2025-09-15',
        title: 'Gratis reparaties voor het leven op elk Nevertell-stuk',
        excerpt:
          'Een nieuwe in-house reparatieservice opent in Amsterdam, gratis voor het leven op elk Nevertell-kledingstuk.',
      },
    ],
    coverageTitle: 'In de pers',
    coverage: [
      {
        outlet: 'Vogue Business',
        headline: 'The case for boring fashion: inside Nevertell’s quiet rise.',
        date: '2026-03-18',
        href: '#',
      },
      {
        outlet: 'Financial Times — How to Spend It',
        headline: 'Amsterdam’s most considered new brand.',
        date: '2026-02-02',
        href: '#',
      },
      {
        outlet: 'Monocle',
        headline: 'Nevertell on building a fashion company that doesn’t want to scale.',
        date: '2025-12-08',
        href: '#',
      },
      {
        outlet: 'Het Parool',
        headline: 'Stille mode, luide ambities — Nevertell opent op de Prinsengracht.',
        date: '2025-10-21',
        href: '#',
      },
      {
        outlet: 'WWD',
        headline: 'A Dutch knitwear label is rewriting what “premium” means.',
        date: '2025-08-30',
        href: '#',
      },
    ],
    factsTitle: 'Snelle feiten',
    facts: [
      { label: 'Opgericht', value: '2019, Amsterdam' },
      { label: 'Oprichters', value: 'Iris van der Meer, Daan Pieters' },
      { label: 'Team', value: '32 mensen' },
      { label: 'Markten', value: '34 landen' },
      { label: 'Verkooppunten', value: '47 winkels wereldwijd' },
      { label: 'Certificeringen', value: 'B Corp, Fair Wear, GOTS' },
    ],
  },
}

export default async function PressPage() {
  const { locale } = await getLocaleAndDictionary()
  const c = CONTENT[locale]
  const settings = await getStoreSettings()

  return (
    <div className="container mx-auto px-4 sm:px-6 py-16 max-w-5xl">
      <header className="mb-12 max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
          {c.eyebrow}
        </p>
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-tight">
          {c.title}
        </h1>
        <p className="text-lg text-muted-foreground mt-5">{c.intro}</p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <main className="space-y-14">
          <section>
            <h2 className="text-xl font-semibold mb-1 flex items-center gap-2">
              <Newspaper className="h-5 w-5" />
              {c.releasesTitle}
            </h2>
            <div className="mt-6 space-y-6">
              {c.releases.map((r) => (
                <article key={r.title} className="rounded-xl border p-5">
                  <p className="text-xs text-muted-foreground mb-1">
                    {formatDate(r.date, locale, true)}
                  </p>
                  <h3 className="font-medium mb-2">{r.title}</h3>
                  <p className="text-sm text-muted-foreground">{r.excerpt}</p>
                </article>
              ))}
            </div>
          </section>

          <Separator />

          <section>
            <h2 className="text-xl font-semibold mb-6">{c.coverageTitle}</h2>
            <ul className="divide-y rounded-xl border">
              {c.coverage.map((item) => (
                <li key={item.headline}>
                  <Link
                    href={item.href}
                    className="flex items-start justify-between gap-4 p-5 hover:bg-muted/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground mb-1">
                        {item.outlet} · {formatDate(item.date, locale)}
                      </p>
                      <p className="font-medium">{item.headline}</p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 mt-1 text-muted-foreground shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </main>

        <aside className="space-y-10">
          <section className="rounded-xl border p-6">
            <h2 className="text-sm font-medium mb-4 flex items-center gap-2">
              <Mail className="h-4 w-4" />
              {c.contactTitle}
            </h2>
            {settings.pressContactName && (
              <p className="font-medium">{settings.pressContactName}</p>
            )}
            {settings.pressContactRole && (
              <p className="text-sm text-muted-foreground">{settings.pressContactRole}</p>
            )}
            <div className="mt-3 space-y-1 text-sm">
              {settings.pressContactEmail && (
                <p>
                  <a href={`mailto:${settings.pressContactEmail}`} className="hover:underline">
                    {settings.pressContactEmail}
                  </a>
                </p>
              )}
              {settings.pressContactPhone && (
                <p className="text-muted-foreground">{settings.pressContactPhone}</p>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-medium mb-2">{c.kitTitle}</h2>
            <p className="text-xs text-muted-foreground mb-4">{c.kitBody}</p>
            <ul className="divide-y rounded-xl border">
              {c.kitItems.map((item) => (
                <li key={item.title}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-muted/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.size}</p>
                    </div>
                    <Download className="h-4 w-4 text-muted-foreground" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl bg-muted/40 p-6">
            <h2 className="text-sm font-medium mb-4">{c.factsTitle}</h2>
            <dl className="space-y-2.5 text-sm">
              {c.facts.map((f) => (
                <div key={f.label} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{f.label}</dt>
                  <dd className="font-medium text-right">{f.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div>
            <Button variant="outline" render={<Link href="/contact" />} className="w-full">
              {locale === 'nl' ? 'Of stuur ons een bericht' : 'Or send us a message'}
            </Button>
          </div>
        </aside>
      </div>
    </div>
  )
}
