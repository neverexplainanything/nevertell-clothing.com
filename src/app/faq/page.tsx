import Link from 'next/link'
import { Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import type { Locale } from '@/lib/i18n/dictionaries'

type FaqGroup = {
  title: string
  items: { q: string; a: string }[]
}

type Content = {
  title: string
  intro: string
  groups: FaqGroup[]
  stillStuckTitle: string
  stillStuckBody: string
  contactCta: string
}

const CONTENT: Record<Locale, Content> = {
  en: {
    title: 'Frequently Asked Questions',
    intro:
      'A short answer to the questions that come up most often. Can’t find yours? Get in touch.',
    groups: [
      {
        title: 'Orders & payment',
        items: [
          {
            q: 'What payment methods do you accept?',
            a: 'All major credit and debit cards, iDEAL, Klarna and Revolut Pay.',
          },
          {
            q: 'Can I change or cancel my order after placing it?',
            a: 'You have one hour from the moment you place an order to change or cancel it. After that the warehouse has likely already picked the parcel and we cannot intercept it.',
          },
          {
            q: 'Will I be charged duties or customs fees?',
            a: 'Orders within the EU never carry extra fees. UK, US and Canadian orders ship DDP, which means duties are settled before delivery. Other destinations may be subject to local duties on arrival.',
          },
          {
            q: 'Do you offer gift wrapping?',
            a: 'Yes — a recycled-paper gift box can be added during checkout for €5. Each box comes with a hand-written note if you provide one.',
          },
        ],
      },
      {
        title: 'Shipping',
        items: [
          {
            q: 'When will my order ship?',
            a: 'Orders placed before 14:00 CET on a business day ship the same day. Orders placed later, or on weekends, ship on the next business day.',
          },
          {
            q: 'How do I track my parcel?',
            a: 'You will receive an email with the tracking link when the parcel leaves the warehouse. You can also follow it from your account under My Orders.',
          },
          {
            q: 'Do you ship to PO boxes or pickup points?',
            a: 'We ship to home and work addresses. Pickup-point delivery is available within the Netherlands, Belgium and Germany at checkout.',
          },
        ],
      },
      {
        title: 'Returns & exchanges',
        items: [
          {
            q: 'What is your return policy?',
            a: 'You have 30 days from delivery to return unworn items with original tags. Returns from within the EU are free; we deduct €10 from refunds for returns from outside the EU.',
          },
          {
            q: 'Do you offer exchanges?',
            a: 'We don’t do direct exchanges — please place a new order for the size or colour you want, and return the original separately. This way you don’t lose stock to someone else.',
          },
          {
            q: 'When will I get my refund?',
            a: 'Refunds are issued within 5 business days of our warehouse receiving the return. Bank processing can add up to 3 more business days.',
          },
        ],
      },
      {
        title: 'Product & care',
        items: [
          {
            q: 'Where are your clothes made?',
            a: 'Our knitwear is made in Portugal, tailoring in northern Italy, and jersey in a family-run mill in Tirol. Every supplier is listed in our Sustainability report.',
          },
          {
            q: 'How should I care for my pieces?',
            a: 'Every garment carries a care label with the specifics. As a rule: wash cold, line dry and resist the dryer. Knits keep their shape best when stored folded.',
          },
          {
            q: 'Do you repair or recycle worn pieces?',
            a: 'Yes — we run a free in-house repair service for Nevertell pieces. Items that can’t be saved are recycled into new yarn through our partnership with Re-Mada.',
          },
        ],
      },
      {
        title: 'Account',
        items: [
          {
            q: 'Do I need an account to place an order?',
            a: 'No, you can check out as a guest. An account makes returns and order tracking faster, and gives you early access to new collections.',
          },
          {
            q: 'I forgot my password. What now?',
            a: 'Click “Sign In”, then “Forgot password” and we will email a reset link valid for 60 minutes.',
          },
        ],
      },
    ],
    stillStuckTitle: 'Still stuck?',
    stillStuckBody:
      'Our customer-care team replies within one business day, usually faster. Monday to Friday, 09:00–18:00 CET.',
    contactCta: 'Contact us',
  },
  nl: {
    title: 'Veelgestelde vragen',
    intro:
      'Korte antwoorden op de vragen die het meest gesteld worden. Staat de jouwe er niet bij? Neem gerust contact op.',
    groups: [
      {
        title: 'Bestellingen & betalen',
        items: [
          {
            q: 'Welke betaalmethoden accepteren jullie?',
            a: 'Alle grote credit- en betaalkaarten, iDEAL, Klarna en Revolut Pay.',
          },
          {
            q: 'Kan ik mijn bestelling wijzigen of annuleren?',
            a: 'Je hebt één uur vanaf het moment van bestellen om te wijzigen of annuleren. Daarna heeft het magazijn het pakket meestal al verwerkt.',
          },
          {
            q: 'Moet ik invoerrechten of douanekosten betalen?',
            a: 'Bestellingen binnen de EU hebben nooit extra kosten. Bestellingen naar het VK, de VS en Canada gaan DDP — de heffingen zijn vooraf voldaan. Voor andere bestemmingen kunnen lokale heffingen gelden.',
          },
          {
            q: 'Bieden jullie cadeauverpakking?',
            a: 'Ja — een cadeaudoos van gerecycled papier kan tijdens het afrekenen worden toegevoegd voor €5. Op verzoek voegen we een handgeschreven kaartje toe.',
          },
        ],
      },
      {
        title: 'Verzending',
        items: [
          {
            q: 'Wanneer wordt mijn bestelling verzonden?',
            a: 'Bestellingen vóór 14:00 uur op een werkdag worden dezelfde dag verzonden. Daarna of in het weekend volgt verzending de volgende werkdag.',
          },
          {
            q: 'Hoe volg ik mijn pakket?',
            a: 'Je ontvangt een e-mail met de track & trace zodra het pakket het magazijn verlaat. Volgen kan ook in je account onder Mijn bestellingen.',
          },
          {
            q: 'Verzenden jullie naar postbussen of afhaalpunten?',
            a: 'We verzenden naar huis- en werkadressen. Verzending naar een afhaalpunt is beschikbaar in Nederland, België en Duitsland.',
          },
        ],
      },
      {
        title: 'Retour & omruilen',
        items: [
          {
            q: 'Wat is jullie retourbeleid?',
            a: 'Je hebt 30 dagen vanaf levering om ongedragen artikelen met originele labels te retourneren. Retouren binnen de EU zijn gratis; voor retouren van buiten de EU houden we €10 in op de terugbetaling.',
          },
          {
            q: 'Kan ik omruilen?',
            a: 'We doen geen directe omruil — bestel het gewenste artikel opnieuw en retourneer het origineel apart. Zo loopt voorraad niet mis.',
          },
          {
            q: 'Wanneer ontvang ik mijn geld terug?',
            a: 'Terugbetalingen worden binnen 5 werkdagen na ontvangst in het magazijn verwerkt. Banken kunnen er 3 extra werkdagen overheen doen.',
          },
        ],
      },
      {
        title: 'Product & verzorging',
        items: [
          {
            q: 'Waar worden jullie kleding gemaakt?',
            a: 'Onze gebreide stukken komen uit Portugal, tailoring uit Noord-Italië en jersey uit een familiebedrijf in Tirol. Alle leveranciers staan in ons duurzaamheidsrapport.',
          },
          {
            q: 'Hoe verzorg ik mijn stukken het beste?',
            a: 'Elk artikel heeft een waslabel met specifieke instructies. Algemeen: koud wassen, hangend drogen en vermijd de droger. Gebreide stukken bewaren hun vorm het best als ze gevouwen worden bewaard.',
          },
          {
            q: 'Repareren of recyclen jullie versleten kleding?',
            a: 'Ja — we hebben een gratis reparatieservice voor Nevertell-stukken. Wat niet meer te redden is, recyclen we tot nieuwe garens via onze samenwerking met Re-Mada.',
          },
        ],
      },
      {
        title: 'Account',
        items: [
          {
            q: 'Heb ik een account nodig om te bestellen?',
            a: 'Nee, je kunt afrekenen als gast. Een account maakt retourneren en volgen sneller en geeft je toegang tot previews van nieuwe collecties.',
          },
          {
            q: 'Ik ben mijn wachtwoord vergeten. Wat nu?',
            a: 'Klik op “Aanmelden” en daarna op “Wachtwoord vergeten”. We mailen je een resetlink die 60 minuten geldig is.',
          },
        ],
      },
    ],
    stillStuckTitle: 'Toch nog vragen?',
    stillStuckBody:
      'Onze klantenservice reageert binnen één werkdag, meestal sneller. Maandag tot vrijdag, 09:00–18:00 uur.',
    contactCta: 'Neem contact op',
  },
}

export default async function FaqPage() {
  const { locale } = await getLocaleAndDictionary()
  const c = CONTENT[locale]

  return (
    <div className="container mx-auto px-4 sm:px-6 py-16 max-w-3xl">
      <header className="mb-12">
        <h1 className="text-4xl font-semibold tracking-tight">{c.title}</h1>
        <p className="text-muted-foreground mt-3 max-w-2xl">{c.intro}</p>
      </header>

      <div className="space-y-12">
        {c.groups.map((group) => (
          <section key={group.title}>
            <h2 className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
              {group.title}
            </h2>
            <div className="divide-y rounded-xl border">
              {group.items.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 p-5 font-medium hover:bg-muted/40">
                    <span>{item.q}</span>
                    <span
                      aria-hidden
                      className="mt-0.5 text-muted-foreground transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <div className="px-5 pb-5 text-sm text-muted-foreground">{item.a}</div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <Separator className="my-12" />

      <section className="rounded-xl bg-muted/50 p-8 text-center">
        <Mail className="h-6 w-6 mx-auto mb-3 text-muted-foreground" />
        <h2 className="text-xl font-semibold mb-2">{c.stillStuckTitle}</h2>
        <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">{c.stillStuckBody}</p>
        <Button render={<Link href="/contact" />}>{c.contactCta}</Button>
      </section>
    </div>
  )
}
