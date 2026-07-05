import Link from 'next/link'
import { Leaf, Hammer, Recycle, FileCheck, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import type { Locale } from '@/lib/i18n/dictionaries'

type Content = {
  eyebrow: string
  title: string
  intro: string
  pillarsTitle: string
  pillars: { title: string; body: string }[]
  materialsTitle: string
  materialsLead: string
  materials: { name: string; share: string; note: string }[]
  supplyChainTitle: string
  supplyChainLead: string
  suppliers: { region: string; what: string; since: string }[]
  goalsTitle: string
  goals: { year: string; commitment: string; status: string }[]
  reportTitle: string
  reportBody: string
  reportCta: string
}

const CONTENT: Record<Locale, Content> = {
  en: {
    eyebrow: 'Sustainability',
    title: 'Slower fashion, in plain language.',
    intro:
      'We publish every fibre, every supplier, and every number behind our footprint. If we are still figuring something out, we say so.',
    pillarsTitle: 'Four commitments',
    pillars: [
      {
        title: 'Better materials',
        body: '92% of our fibres are certified organic, recycled or regenerative. We stopped using conventional cotton in 2023.',
      },
      {
        title: 'Made well',
        body: 'All garments are made in workshops that pay above-living wages, certified by Fair Wear Foundation.',
      },
      {
        title: 'Repair, don’t replace',
        body: 'Free repairs for life on every Nevertell piece. In 2025 we repaired 3,140 garments instead of replacing them.',
      },
      {
        title: 'Take it back',
        body: 'Send any worn-out Nevertell piece back and we recycle it into new yarn — for €25 store credit.',
      },
    ],
    materialsTitle: 'Material breakdown',
    materialsLead: 'Share of total fibre weight used across our 2025 collections.',
    materials: [
      { name: 'GOTS organic cotton', share: '34%', note: 'Knit and woven; Portugal and Türkiye.' },
      { name: 'RWS-certified merino', share: '21%', note: 'Single-origin flocks in Patagonia.' },
      { name: 'Recycled wool', share: '14%', note: 'Pre-consumer cutting waste; Prato, Italy.' },
      {
        name: 'TENCEL™ Lyocell',
        share: '12%',
        note: 'Closed-loop cellulosic, sourced in Austria.',
      },
      { name: 'Regenerative linen', share: '11%', note: 'Belgian and French flax, dew-retted.' },
      { name: 'Other (under 5% each)', share: '8%', note: 'Silk, recycled polyamide, plant dyes.' },
    ],
    supplyChainTitle: 'Where things are made',
    supplyChainLead:
      'We work with eleven long-term partners. No subcontracting, no surprise suppliers.',
    suppliers: [
      { region: 'Vila Nova de Famalicão, Portugal', what: 'Knitwear and jersey', since: '2019' },
      { region: 'Biella, Italy', what: 'Tailoring and outerwear', since: '2020' },
      { region: 'Innsbruck, Austria', what: 'Lyocell mill', since: '2021' },
      { region: 'Kortrijk, Belgium', what: 'Linen weaving', since: '2022' },
      { region: 'Esquel, Argentina', what: 'Merino wool', since: '2022' },
      { region: 'Prato, Italy', what: 'Wool recycling', since: '2023' },
    ],
    goalsTitle: 'Goals on the table',
    goals: [
      {
        year: '2026',
        commitment: 'Eliminate all virgin plastic from packaging.',
        status: 'On track',
      },
      {
        year: '2027',
        commitment: 'Disclose Scope 3 emissions audited by an independent body.',
        status: 'In progress',
      },
      {
        year: '2028',
        commitment: 'Cut absolute emissions by 42% against our 2022 baseline.',
        status: 'In progress',
      },
      {
        year: '2030',
        commitment: 'Every piece traceable to fibre origin via a public ID.',
        status: 'Planned',
      },
    ],
    reportTitle: 'The full report',
    reportBody:
      'Our annual impact report is 48 pages long, includes the bits we got wrong, and is downloadable as a PDF.',
    reportCta: 'Read the 2025 report',
  },
  nl: {
    eyebrow: 'Duurzaamheid',
    title: 'Langzamere mode, in gewone taal.',
    intro:
      'We publiceren elke vezel, elke leverancier en elk getal achter onze voetafdruk. Wat we nog uitzoeken, vertellen we ook.',
    pillarsTitle: 'Vier toezeggingen',
    pillars: [
      {
        title: 'Betere materialen',
        body: '92% van onze vezels is gecertificeerd biologisch, gerecycled of regeneratief. Conventionele katoen gebruiken we sinds 2023 niet meer.',
      },
      {
        title: 'Goed gemaakt',
        body: 'Alle kleding wordt gemaakt in werkplaatsen die meer dan een leefbaar loon betalen, gecertificeerd door Fair Wear Foundation.',
      },
      {
        title: 'Repareren, niet vervangen',
        body: 'Gratis reparaties voor het leven op elk Nevertell-stuk. In 2025 hebben we 3.140 stukken gerepareerd in plaats van vervangen.',
      },
      {
        title: 'Inname',
        body: 'Stuur een versleten Nevertell-stuk terug en wij recyclen het tot nieuw garen — voor €25 winkelkrediet.',
      },
    ],
    materialsTitle: 'Materialenoverzicht',
    materialsLead: 'Aandeel in het totaal vezelgewicht van onze 2025-collecties.',
    materials: [
      {
        name: 'GOTS biologisch katoen',
        share: '34%',
        note: 'Gebreid en geweven; Portugal en Turkije.',
      },
      {
        name: 'RWS-gecertificeerd merino',
        share: '21%',
        note: 'Single-origin kuddes in Patagonië.',
      },
      { name: 'Gerecyclede wol', share: '14%', note: 'Pre-consumer knipafval; Prato, Italië.' },
      { name: 'TENCEL™ Lyocell', share: '12%', note: 'Closed-loop cellulose, uit Oostenrijk.' },
      { name: 'Regeneratief linnen', share: '11%', note: 'Belgisch en Frans vlas, dauw-geroot.' },
      {
        name: 'Overig (elk onder 5%)',
        share: '8%',
        note: 'Zijde, gerecycled polyamide, plantaardige verf.',
      },
    ],
    supplyChainTitle: 'Waar het gemaakt wordt',
    supplyChainLead:
      'We werken met elf vaste partners. Geen onderaanneming, geen verrassings-leveranciers.',
    suppliers: [
      { region: 'Vila Nova de Famalicão, Portugal', what: 'Gebreid en jersey', since: '2019' },
      { region: 'Biella, Italië', what: 'Tailoring en outerwear', since: '2020' },
      { region: 'Innsbruck, Oostenrijk', what: 'Lyocell-fabriek', since: '2021' },
      { region: 'Kortrijk, België', what: 'Linnen weverij', since: '2022' },
      { region: 'Esquel, Argentinië', what: 'Merino wol', since: '2022' },
      { region: 'Prato, Italië', what: 'Wolrecycling', since: '2023' },
    ],
    goalsTitle: 'Doelen op tafel',
    goals: [
      {
        year: '2026',
        commitment: 'Alle nieuw plastic uit onze verpakkingen halen.',
        status: 'Op schema',
      },
      {
        year: '2027',
        commitment: 'Scope 3-emissies publiceren, geaudit door een onafhankelijke partij.',
        status: 'In uitvoering',
      },
      {
        year: '2028',
        commitment: 'Absolute uitstoot met 42% verminderen t.o.v. de basislijn 2022.',
        status: 'In uitvoering',
      },
      {
        year: '2030',
        commitment: 'Elk stuk traceerbaar tot de vezel via een publiek ID.',
        status: 'Gepland',
      },
    ],
    reportTitle: 'Het volledige rapport',
    reportBody:
      'Ons jaarlijkse impactrapport telt 48 pagina’s, inclusief wat we hebben fout gedaan, en is als PDF te downloaden.',
    reportCta: 'Lees het 2025-rapport',
  },
}

const PILLAR_ICONS = [Leaf, Hammer, Recycle, FileCheck]

export default async function SustainabilityPage() {
  const { locale } = await getLocaleAndDictionary()
  const c = CONTENT[locale]

  return (
    <div>
      <section className="container mx-auto px-4 sm:px-6 pt-16 pb-12 max-w-4xl">
        <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
          {c.eyebrow}
        </p>
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-tight">
          {c.title}
        </h1>
        <p className="text-lg text-muted-foreground mt-5 max-w-2xl">{c.intro}</p>
      </section>

      <section className="container mx-auto px-4 sm:px-6 py-12 max-w-5xl">
        <h2 className="text-2xl font-semibold mb-8">{c.pillarsTitle}</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          {c.pillars.map((p, i) => {
            const Icon = PILLAR_ICONS[i] ?? Leaf
            return (
              <div key={p.title} className="rounded-xl border p-6">
                <Icon className="h-5 w-5 mb-4" />
                <h3 className="font-medium mb-2">{p.title}</h3>
                <p className="text-sm text-muted-foreground">{p.body}</p>
              </div>
            )
          })}
        </div>
      </section>

      <Separator className="container mx-auto" />

      <section className="container mx-auto px-4 sm:px-6 py-16 max-w-4xl">
        <h2 className="text-2xl font-semibold mb-1">{c.materialsTitle}</h2>
        <p className="text-sm text-muted-foreground mb-8">{c.materialsLead}</p>
        <ul className="divide-y rounded-xl border">
          {c.materials.map((m) => (
            <li key={m.name} className="flex items-center gap-4 px-5 py-4">
              <div className="flex-1 min-w-0">
                <p className="font-medium">{m.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{m.note}</p>
              </div>
              <span className="text-sm tabular-nums font-medium">{m.share}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-muted/40">
        <div className="container mx-auto px-4 sm:px-6 py-16 max-w-4xl">
          <h2 className="text-2xl font-semibold mb-1">{c.supplyChainTitle}</h2>
          <p className="text-sm text-muted-foreground mb-8">{c.supplyChainLead}</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {c.suppliers.map((s) => (
              <li
                key={s.region}
                className="rounded-xl border bg-background p-5 flex flex-col gap-1.5"
              >
                <p className="font-medium">{s.region}</p>
                <p className="text-sm text-muted-foreground">{s.what}</p>
                <p className="text-xs text-muted-foreground mt-auto pt-2">
                  {locale === 'nl' ? 'Partner sinds' : 'Partner since'} {s.since}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container mx-auto px-4 sm:px-6 py-16 max-w-4xl">
        <h2 className="text-2xl font-semibold mb-8">{c.goalsTitle}</h2>
        <ol className="space-y-4">
          {c.goals.map((g) => (
            <li key={g.year} className="grid grid-cols-[5rem_1fr_auto] gap-4 items-start py-3">
              <span className="text-2xl font-semibold tabular-nums">{g.year}</span>
              <p className="text-sm text-muted-foreground">{g.commitment}</p>
              <span className="text-xs uppercase tracking-widest text-muted-foreground">
                {g.status}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-foreground text-background py-20 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-semibold mb-3">{c.reportTitle}</h2>
          <p className="text-background/70 mb-8">{c.reportBody}</p>
          <Button
            variant="outline"
            render={<Link href="/contact" />}
            className="bg-transparent border-background/40 text-background hover:bg-background/10 rounded-full px-8"
          >
            {c.reportCta} <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </section>
    </div>
  )
}
