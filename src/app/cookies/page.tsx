import type { Metadata } from 'next'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import type { Locale } from '@/lib/i18n/dictionaries'
import { CookieSettingsButton } from '@/components/cookie-settings-button'

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'How Nevertell uses cookies and local storage, and how you can manage your choices.',
}

type CookieRow = {
  name: string
  purpose: string
  category: string
  storage: string
  retention: string
}

type Section = {
  title: string
  body?: string[]
  bullets?: string[]
  table?: { headers: string[]; rows: CookieRow[] }
  manage?: boolean
}

type Content = {
  title: string
  intro: string
  effectiveDate: string
  tocTitle: string
  sections: Section[]
  manageButton: string
  contactTitle: string
  contactBody: string
  contactEmail: string
  controllerLines: string[]
}

const CONTENT: Record<Locale, Content> = {
  en: {
    title: 'Cookie Policy',
    intro:
      'This policy explains the cookies and local storage Nevertell uses, why we use them, and how you stay in control. It sits alongside our Privacy Policy and uses the same plain language.',
    effectiveDate: 'Effective from May 1, 2026',
    tocTitle: 'On this page',
    manageButton: 'Manage cookie preferences',
    sections: [
      {
        title: 'What cookies are',
        body: [
          'A cookie is a small text file a website stores on your device. “Local storage” works similarly but lets a site keep slightly more data in your browser. Both let a site remember things between page loads — like keeping you signed in or holding your shopping bag.',
          'Dutch law (the Telecommunicatiewet) and the EU ePrivacy rules require your consent before non-essential cookies are placed, and the GDPR governs any personal data they involve.',
        ],
      },
      {
        title: 'Our approach',
        body: [
          'We keep this deliberately small. Nevertell uses only the cookies and local storage needed to make the shop work and to remember your preferences. We do not use advertising, profiling or third-party tracking cookies, and we do not sell or share this data with advertisers.',
        ],
      },
      {
        title: 'What we use',
        body: [
          'The table below lists everything we store in your browser. “Essential” items are required for the site to function and cannot be switched off. “Functional” items remember a preference; the site still works without them.',
        ],
        table: {
          headers: ['Name', 'Purpose', 'Category', 'Stored as', 'Retention'],
          rows: [
            {
              name: 'locale',
              purpose: 'Remembers the language you chose (English or Dutch).',
              category: 'Functional',
              storage: 'First-party cookie',
              retention: '1 year',
            },
            {
              name: 'pb_auth',
              purpose: 'Keeps you signed in to your account between visits.',
              category: 'Essential',
              storage: 'Local storage',
              retention: 'Until you sign out',
            },
            {
              name: 'nevertell-cookie-consent',
              purpose: 'Remembers your cookie choice so we do not ask again.',
              category: 'Essential',
              storage: 'Local storage',
              retention: 'Until cleared',
            },
            {
              name: 'Shopping bag',
              purpose: 'Holds the items you add to your bag while you browse.',
              category: 'Essential',
              storage: 'Browser memory',
              retention: 'Current session',
            },
            {
              name: 'nv_newsletter',
              purpose: 'Remembers that you dismissed or used the newsletter offer.',
              category: 'Functional',
              storage: 'Local storage',
              retention: 'Until cleared',
            },
            {
              name: 'nevertell-wishlist-guest',
              purpose: 'Saves your wishlist and pre-saves when you are not signed in.',
              category: 'Functional',
              storage: 'Local storage',
              retention: 'Until cleared',
            },
          ],
        },
      },
      {
        title: 'Analytics without cookies',
        body: [
          'We measure how the site is used with Plausible Analytics, hosted in the EU (Germany). Plausible does not use cookies, does not collect personal data, and does not track you across websites. It cannot be used to identify you, so it needs no consent.',
        ],
      },
      {
        title: 'Managing your choices',
        body: [
          'Essential cookies cannot be turned off because the shop will not work without them. For everything else, you decide.',
          'You can review or withdraw your choice at any time — using the button below, or the “Cookie settings” link in the footer of every page. Because we currently use no advertising or tracking cookies, rejecting non-essential cookies does not break anything; the control is there so you stay informed and in charge.',
          'You can also block or delete cookies in your browser settings. Doing so may sign you out or reset preferences such as your language.',
        ],
        manage: true,
      },
      {
        title: 'Changes to this policy',
        body: [
          'If we add a new cookie or change how we use one, we will update this page and, where the change is material, ask for your consent again. The effective date above always reflects the latest version.',
        ],
      },
    ],
    contactTitle: 'Questions',
    contactBody:
      'Email us about anything in this policy and a real person from our team will reply.',
    contactEmail: 'privacy@nevertell-clothing.com',
    controllerLines: [
      'Never Explain Anything B.V.',
      'Wethouder H.J. ten Raestraat 15',
      '7161 ZH Neede',
      'The Netherlands',
      'KvK 78492013 · VAT NL861442098B01',
    ],
  },
  nl: {
    title: 'Cookiebeleid',
    intro:
      'Dit beleid legt uit welke cookies en lokale opslag Nevertell gebruikt, waarom we ze gebruiken en hoe jij de controle houdt. Het hoort bij ons privacybeleid en gebruikt dezelfde begrijpelijke taal.',
    effectiveDate: 'Van kracht vanaf 1 mei 2026',
    tocTitle: 'Op deze pagina',
    manageButton: 'Cookievoorkeuren beheren',
    sections: [
      {
        title: 'Wat cookies zijn',
        body: [
          'Een cookie is een klein tekstbestand dat een website op je apparaat opslaat. “Lokale opslag” werkt vergelijkbaar, maar laat een site iets meer gegevens in je browser bewaren. Beide laten een site dingen onthouden tussen pagina’s door — zoals je aangemeld houden of je winkelmand vasthouden.',
          'De Nederlandse Telecommunicatiewet en de Europese ePrivacy-regels vereisen je toestemming voordat niet-noodzakelijke cookies worden geplaatst, en de AVG geldt voor alle persoonsgegevens die daarbij komen kijken.',
        ],
      },
      {
        title: 'Onze aanpak',
        body: [
          'We houden dit bewust klein. Nevertell gebruikt alleen de cookies en lokale opslag die nodig zijn om de winkel te laten werken en je voorkeuren te onthouden. We gebruiken geen advertentie-, profilerings- of trackingcookies van derden, en we verkopen of delen deze gegevens niet met adverteerders.',
        ],
      },
      {
        title: 'Wat we gebruiken',
        body: [
          'De onderstaande tabel toont alles wat we in je browser opslaan. “Noodzakelijk” is vereist om de site te laten werken en kun je niet uitschakelen. “Functioneel” onthoudt een voorkeur; de site werkt ook zonder.',
        ],
        table: {
          headers: ['Naam', 'Doel', 'Categorie', 'Opgeslagen als', 'Bewaartermijn'],
          rows: [
            {
              name: 'locale',
              purpose: 'Onthoudt de taal die je koos (Engels of Nederlands).',
              category: 'Functioneel',
              storage: 'First-party cookie',
              retention: '1 jaar',
            },
            {
              name: 'pb_auth',
              purpose: 'Houdt je aangemeld bij je account tussen bezoeken.',
              category: 'Noodzakelijk',
              storage: 'Lokale opslag',
              retention: 'Tot je afmeldt',
            },
            {
              name: 'nevertell-cookie-consent',
              purpose: 'Onthoudt je cookiekeuze zodat we het niet opnieuw vragen.',
              category: 'Noodzakelijk',
              storage: 'Lokale opslag',
              retention: 'Tot je het wist',
            },
            {
              name: 'Winkelmand',
              purpose: 'Bewaart de artikelen die je toevoegt terwijl je rondkijkt.',
              category: 'Noodzakelijk',
              storage: 'Browsergeheugen',
              retention: 'Huidige sessie',
            },
            {
              name: 'nv_newsletter',
              purpose: 'Onthoudt dat je de nieuwsbriefaanbieding sloot of gebruikte.',
              category: 'Functioneel',
              storage: 'Lokale opslag',
              retention: 'Tot je het wist',
            },
            {
              name: 'nevertell-wishlist-guest',
              purpose: 'Bewaart je verlanglijst en pre-saves als je niet bent aangemeld.',
              category: 'Functioneel',
              storage: 'Lokale opslag',
              retention: 'Tot je het wist',
            },
          ],
        },
      },
      {
        title: 'Analyse zonder cookies',
        body: [
          'We meten hoe de site wordt gebruikt met Plausible Analytics, gehost in de EU (Duitsland). Plausible gebruikt geen cookies, verzamelt geen persoonsgegevens en volgt je niet over websites heen. Het kan je niet identificeren en heeft daarom geen toestemming nodig.',
        ],
      },
      {
        title: 'Je keuzes beheren',
        body: [
          'Noodzakelijke cookies kun je niet uitzetten, omdat de winkel zonder niet werkt. Over al het andere beslis jij.',
          'Je kunt je keuze altijd bekijken of intrekken — met de knop hieronder, of via de link “Cookievoorkeuren” onderaan elke pagina. Omdat we momenteel geen advertentie- of trackingcookies gebruiken, gaat er bij het weigeren van niet-essentiële cookies niets stuk; de keuze is er zodat jij geïnformeerd blijft en de regie houdt.',
          'Je kunt cookies ook blokkeren of verwijderen in je browserinstellingen. Dat kan je afmelden of voorkeuren zoals je taal resetten.',
        ],
        manage: true,
      },
      {
        title: 'Wijzigingen in dit beleid',
        body: [
          'Voegen we een nieuwe cookie toe of veranderen we het gebruik ervan, dan werken we deze pagina bij en vragen we bij materiële wijzigingen opnieuw om je toestemming. De ingangsdatum hierboven geeft altijd de meest recente versie aan.',
        ],
      },
    ],
    contactTitle: 'Vragen',
    contactBody: 'Mail ons over alles in dit beleid en een echt mens van ons team reageert.',
    contactEmail: 'privacy@nevertell-clothing.com',
    controllerLines: [
      'Never Explain Anything B.V.',
      'Wethouder H.J. ten Raestraat 15',
      '7161 ZH Neede',
      'Nederland',
      'KvK 78492013 · BTW NL861442098B01',
    ],
  },
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export default async function CookiePolicyPage() {
  const { locale, t } = await getLocaleAndDictionary()
  const c = CONTENT[locale]

  return (
    <div className="container mx-auto px-4 sm:px-6 py-16 max-w-3xl">
      <header className="mb-10">
        <h1 className="text-4xl font-semibold tracking-tight">{c.title}</h1>
        <p className="text-muted-foreground mt-3">{c.intro}</p>
        <p className="text-xs text-muted-foreground mt-4 uppercase tracking-widest">
          {c.effectiveDate}
        </p>
      </header>

      <nav className="mb-12 rounded-xl border p-5" aria-label={c.tocTitle}>
        <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-3">
          {c.tocTitle}
        </p>
        <ol className="grid gap-1.5 sm:grid-cols-2 text-sm">
          {c.sections.map((s, i) => (
            <li key={s.title}>
              <a
                href={`#${slugify(s.title)}`}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {String(i + 1).padStart(2, '0')}. {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <article className="space-y-10">
        {c.sections.map((s, i) => (
          <section key={s.title} id={slugify(s.title)} className="scroll-mt-20">
            <h2 className="text-xl font-semibold mb-3">
              <span className="text-muted-foreground mr-2 tabular-nums">
                {String(i + 1).padStart(2, '0')}.
              </span>
              {s.title}
            </h2>
            <div className="space-y-3 text-sm text-muted-foreground">
              {s.body?.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
              {s.bullets && (
                <ul className="list-disc pl-5 space-y-1.5 pt-1">
                  {s.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
              {s.table && (
                <div className="overflow-x-auto rounded-xl border mt-2">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b bg-muted/50 text-foreground">
                        {s.table.headers.map((h) => (
                          <th key={h} className="px-3 py-2.5 font-medium whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {s.table.rows.map((row) => (
                        <tr key={row.name} className="border-b last:border-0 align-top">
                          <td className="px-3 py-2.5 font-medium text-foreground whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="px-3 py-2.5 min-w-[14rem]">{row.purpose}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap">{row.category}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap">{row.storage}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap">{row.retention}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {s.manage && (
                <div className="pt-1">
                  <CookieSettingsButton
                    label={c.manageButton}
                    className="inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-xs font-medium text-background transition-opacity hover:opacity-90"
                  />
                </div>
              )}
            </div>
          </section>
        ))}
      </article>

      <section className="mt-14 rounded-xl bg-muted/50 p-6">
        <h2 className="font-medium mb-2">{c.contactTitle}</h2>
        <p className="text-sm text-muted-foreground mb-3">{c.contactBody}</p>
        <a href={`mailto:${c.contactEmail}`} className="text-sm font-medium hover:underline">
          {c.contactEmail}
        </a>
        <address className="not-italic text-xs text-muted-foreground mt-5 space-y-0.5">
          {c.controllerLines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </address>
      </section>

      <p className="mt-10 text-xs text-muted-foreground">
        {t.info.lastUpdated}: {locale === 'nl' ? '1 mei 2026' : 'May 1, 2026'}
      </p>
    </div>
  )
}
