import Image from 'next/image'
import Link from 'next/link'
import { Separator } from '@/components/ui/separator'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import type { Locale } from '@/lib/i18n/dictionaries'

type Content = {
  eyebrow: string
  title: string
  subtitle: string
  body: string[]
  kickerTitle: string
  kickerLines: string[]
  backLabel: string
}

const CONTENT: Record<Locale, Content> = {
  en: {
    eyebrow: 'The Mark',
    title: 'The Nevertell',
    subtitle: 'Not fox. Not wolf. Not deer.',
    body: [
      'In old Northern European folklore, there was a creature no one could agree on. Some said fox. Some said wolf. Some said they never saw it clearly enough to tell.',
      'It moved quietly through forests and cities alike. It left no trace. It was always precisely dressed for the weather. No one knew its name. No one asked. It never explained itself.',
      'We named our brand after it.',
      'Nevertell is not a fox. Not a wolf. Not a deer. It is a Northern creature of uncertain origin — part of no taxonomy, loyal to no category. Ask someone who has seen it what it looks like and they will pause, tilt their head, and say: I’m not quite sure.',
      'That uncertainty is not a weakness. It is the whole point.',
      'Our clothes work the same way. You will not find our name on the outside. What you will find, if you look closely, is a small blue tag at the side seam — and on the inside of the collar, in quiet letters: Never Explain Anything.',
      'The creature on our mark is The Nevertell. It has antlers that are not quite antlers, ears that are not quite ears, a body that is not quite wolf and not quite fox. It has been seen in the forests north of Amsterdam. It has been seen in the streets of Utrecht.',
      'No one has ever caught it. No one has ever explained it. Wear it. That is enough.',
    ],
    kickerTitle: 'The Nevertell',
    kickerLines: [
      'Not fox. Not wolf. Not deer.',
      'A Northern creature of uncertain origin.',
      'Seen in the forests north of Amsterdam.',
      'Seen in the streets of Utrecht.',
      'Never caught. Never explained.',
    ],
    backLabel: 'Back to home',
  },
  nl: {
    eyebrow: 'Het merkteken',
    title: 'The Nevertell',
    subtitle: 'Geen vos. Geen wolf. Geen hert.',
    body: [
      'In oude Noord-Europese volksverhalen leefde een wezen waarover niemand het eens kon worden. Sommigen zeiden vos. Sommigen zeiden wolf. Sommigen zeiden dat ze het nooit duidelijk genoeg hadden gezien om het te benoemen.',
      'Het bewoog zich stil door bossen en steden. Het liet geen sporen na. Het was altijd precies gekleed op het weer. Niemand kende zijn naam. Niemand vroeg ernaar. Het verklaarde zichzelf nooit.',
      'We hebben ons merk ernaar vernoemd.',
      'Nevertell is geen vos. Geen wolf. Geen hert. Het is een Noords wezen van onzekere afkomst — buiten elke taxonomie, trouw aan geen enkele categorie. Vraag iemand die het heeft gezien hoe het eruitziet en hij zal even stil zijn, zijn hoofd schuin houden en zeggen: ik weet het niet helemaal zeker.',
      'Die onzekerheid is geen zwakte. Dat is juist het hele idee.',
      'Onze kleding werkt op dezelfde manier. Onze naam staat niet aan de buitenkant. Wat je wél vindt, als je goed kijkt, is een klein blauw label in de zijnaad — en aan de binnenkant van de kraag, in stille letters: Never Explain Anything.',
      'Het wezen op ons merkteken is The Nevertell. Het heeft geweien die niet helemaal geweien zijn, oren die niet helemaal oren zijn, een lichaam dat niet helemaal wolf en niet helemaal vos is. Het is gezien in de bossen ten noorden van Amsterdam. Het is gezien in de straten van Utrecht.',
      'Niemand heeft het ooit gevangen. Niemand heeft het ooit verklaard. Draag het. Dat is genoeg.',
    ],
    kickerTitle: 'The Nevertell',
    kickerLines: [
      'Geen vos. Geen wolf. Geen hert.',
      'Een Noords wezen van onzekere afkomst.',
      'Gezien in de bossen ten noorden van Amsterdam.',
      'Gezien in de straten van Utrecht.',
      'Nooit gevangen. Nooit verklaard.',
    ],
    backLabel: 'Terug naar home',
  },
}

export const metadata = {
  title: 'The Nevertell',
  description:
    'Not fox. Not wolf. Not deer. A Northern creature of uncertain origin — and the mark on every Nevertell piece.',
}

export default async function TheNevertellPage() {
  const { locale } = await getLocaleAndDictionary()
  const c = CONTENT[locale]

  return (
    <article className="container mx-auto px-4 sm:px-6 py-20 sm:py-28 max-w-2xl">
      <div className="flex flex-col items-center text-center">
        <Image
          src="/icon-mark.png"
          alt=""
          width={224}
          height={224}
          priority
          className="h-40 w-40 object-contain sm:h-56 sm:w-56"
        />
        <span className="sr-only">The Nevertell</span>

        <p className="mt-10 text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {c.eyebrow}
        </p>
        <h1 className="mt-3 text-3xl sm:text-4xl font-medium tracking-tight">{c.title}</h1>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground">{c.subtitle}</p>
      </div>

      <div className="mt-16 space-y-6 text-base leading-relaxed text-foreground/90">
        {c.body.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>

      <Separator className="my-16" />

      <div className="text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{c.kickerTitle}</p>
        <div className="mt-6 space-y-2 text-sm sm:text-base">
          {c.kickerLines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      </div>

      <div className="mt-20 text-center">
        <Link
          href="/"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          ← {c.backLabel}
        </Link>
      </div>
    </article>
  )
}
