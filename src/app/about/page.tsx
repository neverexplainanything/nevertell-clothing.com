import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import type { Locale } from '@/lib/i18n/dictionaries'

type Content = {
  eyebrow: string
  title: string
  intro: string
  storyTitle: string
  storyBody: string[]
  valuesTitle: string
  values: { title: string; body: string }[]
  numbersTitle: string
  numbers: { value: string; label: string }[]
  teamTitle: string
  teamBody: string
  teamMembers: { name: string; role: string }[]
  ctaTitle: string
  ctaBody: string
  ctaButton: string
}

const CONTENT: Record<Locale, Content> = {
  en: {
    eyebrow: 'About',
    title: 'Quiet clothes. Built to outlast the noise.',
    intro:
      'Nevertell was founded in Amsterdam in 2019 around a simple idea: the best clothes don’t need to explain themselves.',
    storyTitle: 'Our story',
    storyBody: [
      'We started in a single room above a bookshop on the Prinsengracht, sketching a small run of merino sweaters because we couldn’t find ones we liked. We sold the first 80 to friends, friends of friends, and a handful of strangers who happened to walk past the studio.',
      'Six years later we’re still small on purpose. We design in Amsterdam, we make in workshops we’ve known for years, and we release two collections a year — not eight, not twelve. Every piece earns its place.',
      'We don’t chase trends, we don’t do logos, and we don’t mark anything down for the sake of it. We’d rather make one good coat than a season of disposable ones.',
    ],
    valuesTitle: 'What we believe',
    values: [
      {
        title: 'Less, but better',
        body: 'Fewer styles, made in smaller runs from materials we can defend. If we cannot stand behind it, we do not sell it.',
      },
      {
        title: 'Quiet design',
        body: 'No logos. Clean lines. The kind of pieces that get better the longer you live with them.',
      },
      {
        title: 'Made to last',
        body: 'Reinforced seams, tested yarns and a free repair service. We back every piece with a five-year promise.',
      },
      {
        title: 'Honest pricing',
        body: 'We publish the full cost breakdown of every piece — fabric, labour, freight, margin. No mystery markup.',
      },
    ],
    numbersTitle: 'A few numbers',
    numbers: [
      { value: '2019', label: 'Founded in Amsterdam' },
      { value: '32', label: 'People on the team' },
      { value: '11', label: 'Long-term suppliers' },
      { value: '94%', label: 'Customers who return' },
    ],
    teamTitle: 'The team',
    teamBody:
      'We are designers, pattern-cutters, customer-care leads and warehouse hands. The same names you talk to today were here a year ago, and most of them five years ago.',
    teamMembers: [
      { name: 'Iris van der Meer', role: 'Founder & Creative Director' },
      { name: 'Daan Pieters', role: 'Co-founder & Operations' },
      { name: 'Maya Reinders', role: 'Head of Design' },
      { name: 'Tomás Oliveira', role: 'Head of Production' },
      { name: 'Saskia Joosten', role: 'Customer Care Lead' },
      { name: 'Jules Bakker', role: 'Studio Manager' },
    ],
    ctaTitle: 'See it for yourself',
    ctaBody: 'Start with the latest pieces — designed in Amsterdam, delivered to your door.',
    ctaButton: 'Shop the collection',
  },
  nl: {
    eyebrow: 'Over ons',
    title: 'Stille kleding. Gemaakt om de ruis te overleven.',
    intro:
      'Nevertell werd in 2019 opgericht in Amsterdam met een simpel idee: de beste kleding hoeft zichzelf niet uit te leggen.',
    storyTitle: 'Ons verhaal',
    storyBody: [
      'We begonnen in één kamer boven een boekwinkel aan de Prinsengracht, met schetsen voor een kleine oplage merino truien — omdat we ze nergens vonden zoals we ze wilden. De eerste 80 verkochten we aan vrienden, vrienden van vrienden en een handvol mensen die toevallig langsliepen.',
      'Zes jaar later zijn we nog steeds klein, en met opzet. We ontwerpen in Amsterdam, we produceren in werkplaatsen die we al jaren kennen en we brengen twee collecties per jaar uit — geen acht, geen twaalf. Elk stuk moet zijn plek verdienen.',
      'We jagen geen trends na, gebruiken geen logo’s en zetten niets in de uitverkoop om het maar te verkopen. Liever één goede jas dan een seizoen vol wegwerpkleding.',
    ],
    valuesTitle: 'Waar we in geloven',
    values: [
      {
        title: 'Minder, maar beter',
        body: 'Minder modellen, kleinere oplages, materialen die we kunnen verantwoorden. Wat we niet kunnen verdedigen, verkopen we niet.',
      },
      {
        title: 'Stille ontwerpen',
        body: 'Geen logo’s. Strakke lijnen. Stukken die mooier worden naarmate je ze langer draagt.',
      },
      {
        title: 'Om lang mee te gaan',
        body: 'Versterkte naden, geteste garens en een gratis reparatieservice. Elk stuk komt met een vijfjarige belofte.',
      },
      {
        title: 'Eerlijke prijzen',
        body: 'We publiceren de volledige kostprijs van elk stuk — stof, arbeid, transport, marge. Geen mysterie-opslag.',
      },
    ],
    numbersTitle: 'Een paar cijfers',
    numbers: [
      { value: '2019', label: 'Opgericht in Amsterdam' },
      { value: '32', label: 'Mensen in het team' },
      { value: '11', label: 'Vaste leveranciers' },
      { value: '94%', label: 'Klanten die terugkomen' },
    ],
    teamTitle: 'Het team',
    teamBody:
      'We zijn ontwerpers, patroontekenaars, klantenservice-medewerkers en magazijnmensen. De namen die je vandaag spreekt waren er een jaar geleden ook, en de meesten al vijf jaar.',
    teamMembers: [
      { name: 'Iris van der Meer', role: 'Oprichter & Creatief Directeur' },
      { name: 'Daan Pieters', role: 'Mede-oprichter & Operations' },
      { name: 'Maya Reinders', role: 'Hoofd Ontwerp' },
      { name: 'Tomás Oliveira', role: 'Hoofd Productie' },
      { name: 'Saskia Joosten', role: 'Lead Klantenservice' },
      { name: 'Jules Bakker', role: 'Studio Manager' },
    ],
    ctaTitle: 'Kijk zelf',
    ctaBody: 'Begin met de nieuwste stukken — ontworpen in Amsterdam, bij jou thuisbezorgd.',
    ctaButton: 'Bekijk de collectie',
  },
}

export default async function AboutPage() {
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

      <section
        className="relative h-[40vh] sm:h-[55vh] bg-cover bg-center"
        style={{ backgroundImage: 'url(https://picsum.photos/seed/about-hero/1600/900)' }}
        aria-hidden
      />

      <section className="container mx-auto px-4 sm:px-6 py-16 max-w-3xl">
        <h2 className="text-2xl font-semibold mb-6">{c.storyTitle}</h2>
        <div className="space-y-5 text-muted-foreground">
          {c.storyBody.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>

      <Separator className="container mx-auto" />

      <section className="container mx-auto px-4 sm:px-6 py-16 max-w-4xl">
        <h2 className="text-2xl font-semibold mb-8">{c.valuesTitle}</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          {c.values.map((v) => (
            <div key={v.title} className="rounded-xl border p-6">
              <h3 className="font-medium mb-2">{v.title}</h3>
              <p className="text-sm text-muted-foreground">{v.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-muted/40">
        <div className="container mx-auto px-4 sm:px-6 py-16 max-w-4xl">
          <h2 className="text-2xl font-semibold mb-8">{c.numbersTitle}</h2>
          <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {c.numbers.map((n) => (
              <div key={n.label}>
                <dt className="text-3xl sm:text-4xl font-semibold tracking-tight">{n.value}</dt>
                <dd className="text-xs text-muted-foreground mt-1.5 uppercase tracking-widest">
                  {n.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container mx-auto px-4 sm:px-6 py-16 max-w-4xl">
        <h2 className="text-2xl font-semibold mb-3">{c.teamTitle}</h2>
        <p className="text-muted-foreground max-w-2xl mb-8">{c.teamBody}</p>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {c.teamMembers.map((m) => (
            <li key={m.name} className="rounded-xl border p-5">
              <p className="font-medium">{m.name}</p>
              <p className="text-sm text-muted-foreground">{m.role}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-foreground text-background py-20 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-semibold mb-3">{c.ctaTitle}</h2>
          <p className="text-background/70 mb-8">{c.ctaBody}</p>
          <Button
            variant="outline"
            render={<Link href="/products" />}
            className="bg-transparent border-background/40 text-background hover:bg-background/10 rounded-full px-8"
          >
            {c.ctaButton} <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </section>
    </div>
  )
}
