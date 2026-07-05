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
}

const CONTENT: Record<Locale, Content> = {
  en: {
    title: 'Terms of Service',
    intro:
      'These terms govern your use of nevertell-clothing.com and any purchase you make from us. They are written to be readable; if anything is unclear, get in touch before placing your order.',
    effectiveDate: 'Effective from May 1, 2026',
    tocTitle: 'On this page',
    sections: [
      {
        title: 'About these terms',
        body: [
          'These are the general terms and conditions of Never Explain Anything B.V., registered at Wethouder H.J. ten Raestraat 15, 7161 ZH Neede, KvK 78492013. By placing an order or creating an account you agree to these terms together with our Privacy Policy.',
          'Where these terms grant you fewer rights than mandatory Dutch consumer law (notably the Burgerlijk Wetboek and the Consumer Sales Act), the law takes precedence.',
        ],
      },
      {
        title: 'Ordering and the contract',
        body: [
          'A contract of sale is formed when we send you the order-confirmation email, not when you complete checkout. We may refuse or cancel an order — for example if an item is mispriced, out of stock, or if we suspect fraud — and will refund any payment in full.',
          'We aim to ship orders placed before 14:00 CET on the same business day. Shipping times listed on our Shipping page are estimates, not guarantees.',
        ],
      },
      {
        title: 'Prices and payment',
        body: [
          'All prices on the site include VAT and are listed in euros. Shipping fees are shown at checkout. We accept iDEAL, Bancontact, major cards, Apple Pay, Google Pay, PayPal and Klarna Pay in 3.',
          'If a price is clearly wrong (for example a €295 coat shown as €29.50), we may cancel the order even after confirmation and refund you in full.',
        ],
      },
      {
        title: 'Right of withdrawal',
        body: [
          'As a consumer in the EU you have 14 days from the day you receive your order to withdraw without giving a reason. In practice we give you 30 days — see our Shipping & Returns page for how to start a return.',
          'You are entitled to inspect and try items as you would in a physical shop. If the value of the goods is diminished because you went beyond this — for example wearing them outside — we may reduce the refund proportionately.',
        ],
        bullets: [
          'Items marked “Final sale” are excluded from the right of withdrawal.',
          'Underwear, swimwear and earrings cannot be returned once unsealed for hygiene reasons.',
          'Items must be returned with original tags and in a resaleable condition.',
        ],
      },
      {
        title: 'Warranty and conformity',
        body: [
          'Every garment must conform with the contract — be of the expected quality and free from defects. If a piece is faulty, contact us within a reasonable time and we will repair, replace or refund it free of charge. Our free in-house repair service applies for life on Nevertell pieces; it does not limit your statutory rights.',
        ],
      },
      {
        title: 'Discount codes and gift cards',
        body: [
          'Discount codes are single-use unless stated otherwise, cannot be combined with other offers, and have no cash value. We may invalidate a code if it is misused or shared publicly.',
          'Gift cards are valid for two years from the date of issue, can be used in part across multiple orders, and are not refundable for cash.',
        ],
      },
      {
        title: 'Your account',
        body: [
          'You are responsible for keeping your password safe and for any activity on your account. If you suspect unauthorised access, change your password and email us. You may close your account at any time from your profile page.',
        ],
      },
      {
        title: 'Acceptable use',
        body: [
          'You agree not to interfere with the site, attempt to access it through automated means without our written permission, or use it to infringe anyone’s rights. We may suspend accounts that breach these terms.',
        ],
      },
      {
        title: 'Intellectual property',
        body: [
          'All content on nevertell-clothing.com — including text, photography, illustrations, designs, software and logos — is owned by Nevertell or licensed to us. You may not reproduce or use it commercially without our written permission. The Nevertell name and logo are registered trademarks.',
        ],
      },
      {
        title: 'Liability',
        body: [
          'Nothing in these terms limits liability for fraud, willful misconduct, gross negligence, or death or personal injury caused by negligence. Subject to that, our total liability for any order is limited to the amount you paid for that order. We are not liable for indirect or consequential damages.',
        ],
      },
      {
        title: 'Changes to these terms',
        body: [
          'We may update these terms from time to time. The version that applies to your order is the one in force at the moment of purchase. Material changes will be announced on the site at least 30 days before they take effect.',
        ],
      },
      {
        title: 'Governing law and disputes',
        body: [
          'These terms are governed by Dutch law. Disputes will be brought before the competent court in Amsterdam, unless mandatory consumer law allows you to choose your local court.',
          'You can also use the European Commission’s online dispute resolution platform: ec.europa.eu/consumers/odr.',
        ],
      },
    ],
    contactTitle: 'Questions',
    contactBody:
      'Email our customer-care team — we usually reply within one business day, often within a few hours.',
    contactEmail: 'hello@nevertell-clothing.com',
  },
  nl: {
    title: 'Algemene voorwaarden',
    intro:
      'Deze voorwaarden regelen je gebruik van nevertell-clothing.com en elke aankoop die je bij ons doet. Ze zijn geschreven om leesbaar te zijn; iets onduidelijk? Neem dan contact op vóór je bestelt.',
    effectiveDate: 'Van kracht vanaf 1 mei 2026',
    tocTitle: 'Op deze pagina',
    sections: [
      {
        title: 'Over deze voorwaarden',
        body: [
          'Dit zijn de algemene voorwaarden van Never Explain Anything B.V., gevestigd aan de Wethouder H.J. ten Raestraat 15, 7161 ZH Neede, KvK 78492013. Door een bestelling te plaatsen of een account aan te maken, ga je akkoord met deze voorwaarden en ons privacybeleid.',
          'Waar deze voorwaarden je minder rechten geven dan het Nederlandse consumentenrecht (met name het Burgerlijk Wetboek en de Wet koop op afstand), gaat de wet voor.',
        ],
      },
      {
        title: 'Bestellen en de overeenkomst',
        body: [
          'Een koopovereenkomst komt tot stand op het moment dat wij je de orderbevestiging per e-mail sturen, niet bij het afronden van de bestelling. We kunnen een bestelling weigeren of annuleren — bijvoorbeeld bij een prijsfout, uitverkochte voorraad of vermoeden van fraude — en betalen elke betaling volledig terug.',
          'We streven ernaar bestellingen vóór 14:00 uur op werkdagen dezelfde dag te verzenden. Levertijden op onze verzendpagina zijn schattingen, geen garanties.',
        ],
      },
      {
        title: 'Prijzen en betaling',
        body: [
          'Alle prijzen op de site zijn inclusief btw en in euro’s. Verzendkosten worden bij het afrekenen getoond. We accepteren iDEAL, Bancontact, grote kaarten, Apple Pay, Google Pay, PayPal en Klarna Pay in 3.',
          'Bij een duidelijk verkeerde prijs (bijvoorbeeld een jas van €295 getoond als €29,50) kunnen we de bestelling ook na bevestiging annuleren en betalen we volledig terug.',
        ],
      },
      {
        title: 'Herroepingsrecht',
        body: [
          'Als consument in de EU heb je 14 dagen vanaf ontvangst om de overeenkomst zonder opgave van reden te herroepen. In de praktijk geven we je 30 dagen — zie onze pagina Verzending & retour voor hoe je een retour start.',
          'Je mag artikelen bekijken en passen zoals je in een fysieke winkel zou doen. Als de waarde minder wordt omdat je verder gaat dan dat — bijvoorbeeld door buiten te dragen — kunnen we de terugbetaling evenredig verlagen.',
        ],
        bullets: [
          'Artikelen aangemerkt als “Final sale” vallen niet onder het herroepingsrecht.',
          'Ondergoed, badkleding en oorbellen kunnen na openen niet retour om hygiënische redenen.',
          'Artikelen moeten met originele labels en in verkoopbare staat retour.',
        ],
      },
      {
        title: 'Garantie en conformiteit',
        body: [
          'Elk kledingstuk moet voldoen aan de overeenkomst — van de verwachte kwaliteit en vrij van gebreken. Is een stuk defect, neem dan binnen redelijke termijn contact op en we repareren, vervangen of vergoeden kosteloos. Onze gratis reparatieservice geldt levenslang op Nevertell-stukken; dat beperkt je wettelijke rechten niet.',
        ],
      },
      {
        title: 'Kortingscodes en cadeaubonnen',
        body: [
          'Kortingscodes zijn eenmalig tenzij anders vermeld, niet combineerbaar met andere aanbiedingen en hebben geen contante waarde. Wij kunnen een code ongeldig maken bij misbruik of openbare verspreiding.',
          'Cadeaubonnen zijn twee jaar geldig vanaf uitgifte, kunnen over meerdere bestellingen worden gebruikt en zijn niet inwisselbaar voor contant geld.',
        ],
      },
      {
        title: 'Je account',
        body: [
          'Je bent verantwoordelijk voor het veilig bewaren van je wachtwoord en voor activiteit op je account. Vermoed je ongeoorloofde toegang? Wijzig je wachtwoord en mail ons. Je kunt je account op elk moment opheffen vanaf je profielpagina.',
        ],
      },
      {
        title: 'Toegestaan gebruik',
        body: [
          'Je gaat ermee akkoord de site niet te verstoren, niet via geautomatiseerde middelen te benaderen zonder onze schriftelijke toestemming en hem niet te gebruiken om rechten van anderen te schenden. We kunnen accounts opschorten die deze voorwaarden schenden.',
        ],
      },
      {
        title: 'Intellectueel eigendom',
        body: [
          'Alle inhoud op nevertell-clothing.com — teksten, fotografie, illustraties, ontwerpen, software en logo’s — is eigendom van Nevertell of aan ons in licentie gegeven. Je mag deze niet zonder onze schriftelijke toestemming commercieel gebruiken of verveelvoudigen. De naam en het logo Nevertell zijn geregistreerde merken.',
        ],
      },
      {
        title: 'Aansprakelijkheid',
        body: [
          'Niets in deze voorwaarden beperkt aansprakelijkheid voor fraude, opzet, grove nalatigheid of dood of letsel door nalatigheid. Onder voorbehoud daarvan is onze totale aansprakelijkheid voor een bestelling beperkt tot het bedrag dat je voor die bestelling hebt betaald. We zijn niet aansprakelijk voor indirecte of gevolgschade.',
        ],
      },
      {
        title: 'Wijzigingen in deze voorwaarden',
        body: [
          'Wij kunnen deze voorwaarden van tijd tot tijd aanpassen. De versie die op jouw bestelling van toepassing is, is de versie die geldt op het moment van aankoop. Materiële wijzigingen worden ten minste 30 dagen vóór ingangsdatum op de site aangekondigd.',
        ],
      },
      {
        title: 'Toepasselijk recht en geschillen',
        body: [
          'Op deze voorwaarden is Nederlands recht van toepassing. Geschillen worden voorgelegd aan de bevoegde rechter te Amsterdam, tenzij het dwingend consumentenrecht je toestaat je eigen rechtbank te kiezen.',
          'Je kunt ook gebruikmaken van het ODR-platform van de Europese Commissie: ec.europa.eu/consumers/odr.',
        ],
      },
    ],
    contactTitle: 'Vragen',
    contactBody:
      'Mail onze klantenservice — we reageren meestal binnen één werkdag, vaak binnen een paar uur.',
    contactEmail: 'hello@nevertell-clothing.com',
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

export default async function TermsOfServicePage() {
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
      </section>

      <p className="mt-10 text-xs text-muted-foreground">
        {t.info.lastUpdated}: {locale === 'nl' ? '1 mei 2026' : 'May 1, 2026'}
      </p>
    </div>
  )
}
