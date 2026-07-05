import { Truck, RotateCcw, Clock, Package } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import type { Locale } from '@/lib/i18n/dictionaries'

type Content = {
  title: string
  intro: string
  shippingTitle: string
  shippingLead: string
  zoneCol: string
  timeCol: string
  priceCol: string
  rows: { zone: string; time: string; price: string }[]
  freeShippingNote: string
  returnsTitle: string
  returnsLead: string
  returnSteps: { title: string; body: string }[]
  exceptionsTitle: string
  exceptions: string[]
  refundsTitle: string
  refundsBody: string
}

const CONTENT: Record<Locale, Content> = {
  en: {
    title: 'Shipping & Returns',
    intro: 'Free standard shipping on all orders. Free returns within 30 days, no questions asked.',
    shippingTitle: 'Shipping',
    shippingLead:
      'Orders placed before 14:00 CET ship the same business day from our warehouse in Amsterdam.',
    zoneCol: 'Destination',
    timeCol: 'Delivery time',
    priceCol: 'Cost',
    rows: [
      { zone: 'Netherlands', time: '1–2 business days', price: 'Free' },
      { zone: 'Belgium, Germany, Luxembourg', time: '2–3 business days', price: 'Free' },
      { zone: 'Rest of EU', time: '3–5 business days', price: 'Free over €100, otherwise €8' },
      { zone: 'United Kingdom', time: '4–6 business days', price: '€15 (duties at delivery)' },
      { zone: 'United States & Canada', time: '5–8 business days', price: '€25 (DDP)' },
      { zone: 'Rest of world', time: '7–14 business days', price: 'Calculated at checkout' },
    ],
    freeShippingNote:
      'All orders are sent with a tracking number. You will receive an email with the link as soon as your parcel leaves the warehouse.',
    returnsTitle: 'Returns',
    returnsLead:
      'Not the right fit? You have 30 days from delivery to send items back for a full refund.',
    returnSteps: [
      {
        title: 'Start a return',
        body: 'Sign in to your account, open the order, and select the items you want to return.',
      },
      {
        title: 'Print the label',
        body: 'We email a prepaid return label within minutes. Returns from within the EU are free.',
      },
      {
        title: 'Drop it off',
        body: 'Hand the parcel to your local courier. Keep the receipt until we confirm the refund.',
      },
      {
        title: 'Get refunded',
        body: 'Refunds are processed within 5 business days of our warehouse receiving the return.',
      },
    ],
    exceptionsTitle: 'What cannot be returned',
    exceptions: [
      'Final sale items, clearly marked at checkout.',
      'Underwear, swimwear, and earrings for hygiene reasons.',
      'Items returned without their original tags or damaged outside of normal try-on.',
    ],
    refundsTitle: 'Refunds & exchanges',
    refundsBody:
      'Refunds are issued to the original payment method. We do not offer direct exchanges — place a new order for the size or colour you want and return the original separately.',
  },
  nl: {
    title: 'Verzending & retour',
    intro:
      'Gratis standaardverzending op alle bestellingen. Gratis retourneren binnen 30 dagen, zonder vragen.',
    shippingTitle: 'Verzending',
    shippingLead:
      'Bestellingen vóór 14:00 uur worden dezelfde werkdag verzonden vanuit ons magazijn in Amsterdam.',
    zoneCol: 'Bestemming',
    timeCol: 'Levertijd',
    priceCol: 'Kosten',
    rows: [
      { zone: 'Nederland', time: '1–2 werkdagen', price: 'Gratis' },
      { zone: 'België, Duitsland, Luxemburg', time: '2–3 werkdagen', price: 'Gratis' },
      { zone: 'Overig EU', time: '3–5 werkdagen', price: 'Gratis boven €100, anders €8' },
      { zone: 'Verenigd Koninkrijk', time: '4–6 werkdagen', price: '€15 (heffingen bij levering)' },
      { zone: 'VS & Canada', time: '5–8 werkdagen', price: '€25 (DDP)' },
      { zone: 'Rest van de wereld', time: '7–14 werkdagen', price: 'Berekend bij afrekenen' },
    ],
    freeShippingNote:
      'Alle bestellingen worden verzonden met een track & trace. Je ontvangt een e-mail met de link zodra je pakket het magazijn verlaat.',
    returnsTitle: 'Retourneren',
    returnsLead:
      'Niet de juiste pasvorm? Je hebt 30 dagen vanaf levering om artikelen terug te sturen voor een volledige terugbetaling.',
    returnSteps: [
      {
        title: 'Start een retour',
        body: 'Meld je aan, open de bestelling en selecteer de artikelen die je wilt retourneren.',
      },
      {
        title: 'Print het label',
        body: 'We mailen binnen enkele minuten een gefrankeerd retourlabel. Retouren binnen de EU zijn gratis.',
      },
      {
        title: 'Lever af',
        body: 'Geef het pakket af bij je lokale koerier. Bewaar het bewijs tot we de terugbetaling bevestigen.',
      },
      {
        title: 'Ontvang je geld',
        body: 'Terugbetalingen worden binnen 5 werkdagen na ontvangst in ons magazijn verwerkt.',
      },
    ],
    exceptionsTitle: 'Wat kan niet retour',
    exceptions: [
      'Final sale artikelen, duidelijk gemarkeerd bij het afrekenen.',
      'Ondergoed, badkleding en oorbellen om hygiënische redenen.',
      'Artikelen zonder originele labels of beschadigd buiten normaal passen.',
    ],
    refundsTitle: 'Terugbetalingen & omruilen',
    refundsBody:
      'Terugbetalingen gaan terug naar de oorspronkelijke betaalmethode. We bieden geen directe omruil — plaats een nieuwe bestelling voor de gewenste maat of kleur en retourneer het origineel apart.',
  },
}

export default async function ShippingReturnsPage() {
  const { locale, t } = await getLocaleAndDictionary()
  const c = CONTENT[locale]

  return (
    <div className="container mx-auto px-4 sm:px-6 py-16 max-w-3xl">
      <header className="mb-12">
        <h1 className="text-4xl font-semibold tracking-tight">{c.title}</h1>
        <p className="text-muted-foreground mt-3">{c.intro}</p>
      </header>

      <section className="mb-14">
        <div className="flex items-center gap-2 mb-3">
          <Truck className="h-5 w-5" />
          <h2 className="text-xl font-semibold">{c.shippingTitle}</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-6">{c.shippingLead}</p>

        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr className="text-left">
                <th className="px-4 py-3 font-medium">{c.zoneCol}</th>
                <th className="px-4 py-3 font-medium">{c.timeCol}</th>
                <th className="px-4 py-3 font-medium">{c.priceCol}</th>
              </tr>
            </thead>
            <tbody>
              {c.rows.map((row, i) => (
                <tr key={row.zone} className={i > 0 ? 'border-t' : ''}>
                  <td className="px-4 py-3">{row.zone}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.time}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-muted-foreground flex items-start gap-2">
          <Clock className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          {c.freeShippingNote}
        </p>
      </section>

      <Separator className="my-10" />

      <section className="mb-14">
        <div className="flex items-center gap-2 mb-3">
          <RotateCcw className="h-5 w-5" />
          <h2 className="text-xl font-semibold">{c.returnsTitle}</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-6">{c.returnsLead}</p>

        <ol className="grid gap-4 sm:grid-cols-2">
          {c.returnSteps.map((step, i) => (
            <li key={step.title} className="rounded-xl border p-5">
              <div className="text-xs font-medium text-muted-foreground mb-2">
                {String(i + 1).padStart(2, '0')}
              </div>
              <h3 className="font-medium mb-1">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mb-14">
        <div className="flex items-center gap-2 mb-3">
          <Package className="h-5 w-5" />
          <h2 className="text-xl font-semibold">{c.exceptionsTitle}</h2>
        </div>
        <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
          {c.exceptions.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-3">{c.refundsTitle}</h2>
        <p className="text-sm text-muted-foreground">{c.refundsBody}</p>
      </section>

      <p className="mt-16 text-xs text-muted-foreground">
        {t.info.lastUpdated}: {locale === 'nl' ? '1 mei 2026' : 'May 1, 2026'}
      </p>
    </div>
  )
}
