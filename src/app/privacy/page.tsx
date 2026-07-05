import { getLocaleAndDictionary } from '@/lib/i18n/server'
import type { Locale } from '@/lib/i18n/dictionaries'

type Section = { title: string; body: string[]; bullets?: string[] }

type Content = {
  title: string
  intro: string
  effectiveDate: string
  tocTitle: string
  sections: Section[]
  contactTitle: string
  contactBody: string
  contactEmail: string
  controllerLines: string[]
}

const CONTENT: Record<Locale, Content> = {
  en: {
    title: 'Privacy Policy',
    intro:
      'This policy explains what data Nevertell collects, why we collect it, and the rights you have over it. We try to keep it short and in plain language. If anything is unclear, just email us.',
    effectiveDate: 'Effective from May 1, 2026',
    tocTitle: 'On this page',
    sections: [
      {
        title: 'Who we are',
        body: [
          'Never Explain Anything B.V. (“Nevertell”, “we”, “us”) is a Dutch company headquartered at Wethouder H.J. ten Raestraat 15, 7161 ZH Neede, registered with the Dutch Chamber of Commerce under number 78492013. We are the data controller for personal data we collect through nevertell-clothing.com.',
        ],
      },
      {
        title: 'What we collect',
        body: [
          'We collect only what we need to run the shop, deliver your orders, and keep our service safe. The categories below cover everything we hold about you.',
        ],
        bullets: [
          'Account data: name, email, password (hashed), language preference.',
          'Order data: items, shipping address, billing address, order history.',
          'Payment data: handled by our payment provider — we only store the last four digits and brand of the card.',
          'Customer-care data: emails, WhatsApp messages and notes from our support team.',
          'Usage data: pages visited, device type, approximate location (city level), referral source.',
          'Cookie data: see the Cookies section below.',
        ],
      },
      {
        title: 'Why we use it',
        body: [
          'We use your data only for the purposes listed here, and only for as long as we need to.',
        ],
        bullets: [
          'To fulfil your order and provide customer service.',
          'To run our website, prevent fraud and keep our systems secure.',
          'To send you transactional emails (order confirmation, shipping, returns).',
          'To send you marketing emails — only if you opted in, and you can unsubscribe at any time.',
          'To meet our legal obligations (tax, accounting, consumer protection).',
        ],
      },
      {
        title: 'Legal bases',
        body: [
          'Under the GDPR, we rely on one of four legal bases for processing your data: performance of a contract (orders and service), legitimate interest (security, fraud prevention, basic analytics), legal obligation (taxes, returns law) and consent (marketing emails, non-essential cookies). You can withdraw consent at any time without affecting earlier processing.',
        ],
      },
      {
        title: 'Who we share data with',
        body: [
          'We do not sell your data. We share it only with the processors below, and only to the extent each needs to do their job. Each is bound by a Data Processing Agreement.',
        ],
        bullets: [
          'Stripe (payments, Ireland) — billing and fraud detection.',
          'PostNL & DHL (carriers, EU) — name, address, parcel size.',
          'Postmark (transactional email, US — EU SCCs in place) — email and order metadata.',
          'Plausible (analytics, Germany) — anonymous, no cookies.',
          'Sentry (error monitoring, Germany) — limited technical data when something breaks.',
          'Our accountant and tax advisor — invoice records only.',
        ],
      },
      {
        title: 'How long we keep it',
        body: [
          'Order and invoice records are kept for 7 years to comply with Dutch tax law. Account data is kept while your account is active and deleted within 30 days of you closing it. Customer-care messages are kept for 24 months. Marketing-list data is kept until you unsubscribe.',
        ],
      },
      {
        title: 'Cookies',
        body: [
          'We use a small set of cookies. Strictly-necessary cookies (cart, session, language) are always on — without them the shop does not work. Analytics is cookie-free via Plausible. We do not use advertising or tracking cookies.',
        ],
      },
      {
        title: 'Your rights',
        body: [
          'You have the right to access, correct, delete, restrict or object to our processing of your personal data, and to data portability. Email privacy@nevertell-clothing.com and we will respond within 30 days. If we cannot resolve a complaint, you can contact the Dutch Data Protection Authority (Autoriteit Persoonsgegevens).',
        ],
      },
      {
        title: 'International transfers',
        body: [
          'Our infrastructure runs in the EU. The only processor outside the EU is Postmark (US), under Standard Contractual Clauses approved by the European Commission.',
        ],
      },
      {
        title: 'Changes to this policy',
        body: [
          'When we change this policy materially, we will email account holders and post a notice on the site at least 30 days before the change takes effect. Minor wording fixes are made without notice; the effective date at the top will always tell you the latest version.',
        ],
      },
    ],
    contactTitle: 'Questions',
    contactBody: 'Email us and a real human from our team will reply.',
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
    title: 'Privacybeleid',
    intro:
      'Dit beleid legt uit welke gegevens Nevertell verzamelt, waarom we ze verzamelen en welke rechten je hebt. We houden het kort en in begrijpelijke taal. Iets onduidelijk? Mail ons gewoon.',
    effectiveDate: 'Van kracht vanaf 1 mei 2026',
    tocTitle: 'Op deze pagina',
    sections: [
      {
        title: 'Wie we zijn',
        body: [
          'Never Explain Anything B.V. (“Nevertell”, “wij”, “ons”) is een Nederlandse onderneming gevestigd aan de Wethouder H.J. ten Raestraat 15, 7161 ZH Neede, ingeschreven bij de Kamer van Koophandel onder nummer 78492013. Wij zijn de verwerkingsverantwoordelijke voor de persoonsgegevens die we via nevertell-clothing.com verzamelen.',
        ],
      },
      {
        title: 'Wat we verzamelen',
        body: [
          'We verzamelen alleen wat we nodig hebben om de winkel te runnen, je bestellingen te leveren en onze dienst veilig te houden. De onderstaande categorieën dekken alles wat we over je bewaren.',
        ],
        bullets: [
          'Accountgegevens: naam, e-mailadres, wachtwoord (gehasht), taalvoorkeur.',
          'Bestelgegevens: artikelen, verzendadres, factuuradres, bestelgeschiedenis.',
          'Betaalgegevens: afgehandeld door onze betaalprovider — wij bewaren alleen de laatste vier cijfers en het merk van de kaart.',
          'Klantenservicegegevens: e-mails, WhatsApp-berichten en notities van ons supportteam.',
          'Gebruiksgegevens: bezochte pagina’s, apparaattype, benaderde locatie (op stadsniveau), bron van verwijzing.',
          'Cookiegegevens: zie de sectie Cookies hieronder.',
        ],
      },
      {
        title: 'Waarom we het gebruiken',
        body: [
          'We gebruiken je gegevens alleen voor de hier vermelde doeleinden, en niet langer dan nodig.',
        ],
        bullets: [
          'Om je bestelling uit te voeren en klantenservice te bieden.',
          'Om onze website te laten draaien, fraude te voorkomen en onze systemen veilig te houden.',
          'Om je transactionele e-mails te sturen (bevestiging, verzending, retour).',
          'Om je marketing-e-mails te sturen — alleen als je je hebt aangemeld, je kunt je altijd uitschrijven.',
          'Om aan onze wettelijke verplichtingen te voldoen (belastingen, boekhouding, consumentenrecht).',
        ],
      },
      {
        title: 'Wettelijke grondslagen',
        body: [
          'Onder de AVG baseren we ons op vier grondslagen: uitvoering van een overeenkomst (bestellingen en service), gerechtvaardigd belang (veiligheid, fraudepreventie, basisanalyse), wettelijke verplichting (belasting, retourwetgeving) en toestemming (marketingmails, niet-noodzakelijke cookies). Je kunt toestemming altijd intrekken zonder dat dit invloed heeft op eerdere verwerking.',
        ],
      },
      {
        title: 'Met wie we gegevens delen',
        body: [
          'We verkopen je gegevens niet. We delen ze alleen met onderstaande verwerkers, en alleen voor zover nodig voor hun taak. Met elk is een verwerkersovereenkomst gesloten.',
        ],
        bullets: [
          'Stripe (betalingen, Ierland) — facturatie en fraudedetectie.',
          'PostNL & DHL (vervoerders, EU) — naam, adres, pakketgrootte.',
          'Postmark (transactionele e-mail, VS — met EU SCC’s) — e-mailadres en bestelmetadata.',
          'Plausible (analytics, Duitsland) — anoniem, geen cookies.',
          'Sentry (foutmonitoring, Duitsland) — beperkte technische data als er iets stuk gaat.',
          'Onze accountant en belastingadviseur — uitsluitend factuurgegevens.',
        ],
      },
      {
        title: 'Hoe lang we het bewaren',
        body: [
          'Bestel- en factuurgegevens bewaren we 7 jaar conform de Nederlandse belastingwetgeving. Accountgegevens bewaren we zolang je account actief is en verwijderen we binnen 30 dagen na opheffing. Klantenservice-berichten bewaren we 24 maanden. Gegevens van marketinglijsten bewaren we totdat je je uitschrijft.',
        ],
      },
      {
        title: 'Cookies',
        body: [
          'We gebruiken een kleine set cookies. Strikt noodzakelijke cookies (winkelmand, sessie, taal) staan altijd aan — zonder werkt de winkel niet. Analytics is cookieloos via Plausible. We gebruiken geen advertentie- of trackingcookies.',
        ],
      },
      {
        title: 'Jouw rechten',
        body: [
          'Je hebt het recht om je persoonsgegevens in te zien, te corrigeren, te wissen, de verwerking te beperken of er bezwaar tegen te maken, en het recht op dataportabiliteit. Mail privacy@nevertell-clothing.com en we reageren binnen 30 dagen. Komen we er niet uit, dan kun je terecht bij de Autoriteit Persoonsgegevens.',
        ],
      },
      {
        title: 'Internationale doorgifte',
        body: [
          'Onze infrastructuur draait in de EU. De enige verwerker buiten de EU is Postmark (VS), onder door de Europese Commissie goedgekeurde Standard Contractual Clauses.',
        ],
      },
      {
        title: 'Wijzigingen in dit beleid',
        body: [
          'Bij materiële wijzigingen mailen we accounthouders en plaatsen we een melding op de site, ten minste 30 dagen voordat de wijziging ingaat. Kleine tekstuele aanpassingen doen we zonder melding; de ingangsdatum bovenaan vermeldt altijd de meest recente versie.',
        ],
      },
    ],
    contactTitle: 'Vragen',
    contactBody: 'Mail ons en een echte mens van ons team reageert.',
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

export default async function PrivacyPolicyPage() {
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
              {s.body.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
              {s.bullets && (
                <ul className="list-disc pl-5 space-y-1.5 pt-1">
                  {s.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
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
