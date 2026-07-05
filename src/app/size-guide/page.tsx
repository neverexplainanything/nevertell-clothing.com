import { Ruler } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import type { Locale } from '@/lib/i18n/dictionaries'

type SizeTable = {
  title: string
  caption: string
  cols: string[]
  rows: (string | number)[][]
}

type Content = {
  title: string
  intro: string
  howToMeasureTitle: string
  howToMeasureItems: { label: string; body: string }[]
  measurementsTitle: string
  measurementsLead: string
  tables: SizeTable[]
  footwearTitle: string
  footwearCaption: string
  footwearCols: string[]
  footwearRows: (string | number)[][]
  notesTitle: string
  notes: string[]
}

const CONTENT: Record<Locale, Content> = {
  en: {
    title: 'Size Guide',
    intro:
      'Our sizes are cut from a Northern European block and run true. When you are between sizes, size down for a tailored fit and up for a relaxed one.',
    howToMeasureTitle: 'How to measure',
    howToMeasureItems: [
      {
        label: 'Bust / Chest',
        body: 'Measure around the fullest part, keeping the tape level under the arms.',
      },
      {
        label: 'Waist',
        body: 'Measure around the narrowest part of your torso, about an inch above the navel.',
      },
      {
        label: 'Hip',
        body: 'Measure around the fullest part of your hips, with feet together.',
      },
      {
        label: 'Inseam',
        body: 'Measure from the top of the inner thigh down to the ankle bone.',
      },
    ],
    measurementsTitle: 'Body measurements',
    measurementsLead: 'All values in centimetres. Inch conversions available on request.',
    tables: [
      {
        title: "Women's apparel",
        caption: 'Tops, dresses and outerwear.',
        cols: ['Size', 'EU', 'UK', 'US', 'Bust', 'Waist', 'Hip'],
        rows: [
          ['XS', 34, 6, 2, '80–84', '62–66', '88–92'],
          ['S', 36, 8, 4, '84–88', '66–70', '92–96'],
          ['M', 38, 10, 6, '88–92', '70–74', '96–100'],
          ['L', 40, 12, 8, '92–98', '74–80', '100–106'],
          ['XL', 42, 14, 10, '98–104', '80–86', '106–112'],
        ],
      },
      {
        title: "Men's apparel",
        caption: 'Shirts, knitwear and outerwear.',
        cols: ['Size', 'EU', 'UK / US', 'Chest', 'Waist', 'Sleeve'],
        rows: [
          ['XS', 44, 'XS', '86–90', '72–76', '61'],
          ['S', 46, 'S', '90–94', '76–80', '62'],
          ['M', 48, 'M', '94–100', '80–86', '63'],
          ['L', 50, 'L', '100–106', '86–92', '64'],
          ['XL', 52, 'XL', '106–112', '92–98', '65'],
          ['XXL', 54, 'XXL', '112–118', '98–104', '66'],
        ],
      },
    ],
    footwearTitle: 'Footwear',
    footwearCaption: 'Unisex sizing. If you wear a half size, we recommend rounding up.',
    footwearCols: ['EU', 'UK', 'US (M)', 'US (W)', 'Foot length (cm)'],
    footwearRows: [
      [36, 3, '4', '5', 22.5],
      [37, 4, '5', '6', 23.0],
      [38, 5, '6', '7', 23.5],
      [39, 6, '7', '8', 24.5],
      [40, 6.5, '7.5', '8.5', 25.0],
      [41, 7, '8', '9', 25.5],
      [42, 8, '9', '10', 26.5],
      [43, 9, '10', '11', 27.0],
      [44, 10, '11', '12', 28.0],
      [45, 11, '12', '13', 29.0],
    ],
    notesTitle: 'Notes',
    notes: [
      'Measurements refer to body, not garment. Garment ease varies by silhouette.',
      'Knitwear and jersey pieces are designed with 2–4 cm of positive ease.',
      'Tailoring is cut close — if in doubt between two sizes, size up.',
      'Still unsure? Email hello@nevertell-clothing.com with your measurements and we will recommend a size.',
    ],
  },
  nl: {
    title: 'Maattabel',
    intro:
      'Onze maten zijn ontworpen op een Noord-Europees basisblok en vallen normaal. Twijfel je tussen twee maten? Kies de kleinere voor een getailleerde pasvorm en de grotere voor een relaxte fit.',
    howToMeasureTitle: 'Hoe meten',
    howToMeasureItems: [
      {
        label: 'Buste / borst',
        body: 'Meet rond het volste deel, met de meetlint horizontaal onder de armen.',
      },
      {
        label: 'Taille',
        body: 'Meet rond het smalste deel van je middel, ongeveer 2 cm boven de navel.',
      },
      {
        label: 'Heup',
        body: 'Meet rond het volste deel van je heupen, met de voeten tegen elkaar.',
      },
      {
        label: 'Binnenbeenlengte',
        body: 'Meet vanaf het bovenste deel van het binnenbeen tot aan de enkel.',
      },
    ],
    measurementsTitle: 'Lichaamsmaten',
    measurementsLead: 'Alle waarden in centimeters. Inch-conversie op aanvraag beschikbaar.',
    tables: [
      {
        title: 'Dames',
        caption: 'Tops, jurken en jassen.',
        cols: ['Maat', 'EU', 'UK', 'US', 'Buste', 'Taille', 'Heup'],
        rows: [
          ['XS', 34, 6, 2, '80–84', '62–66', '88–92'],
          ['S', 36, 8, 4, '84–88', '66–70', '92–96'],
          ['M', 38, 10, 6, '88–92', '70–74', '96–100'],
          ['L', 40, 12, 8, '92–98', '74–80', '100–106'],
          ['XL', 42, 14, 10, '98–104', '80–86', '106–112'],
        ],
      },
      {
        title: 'Heren',
        caption: 'Overhemden, gebreid en jassen.',
        cols: ['Maat', 'EU', 'UK / US', 'Borst', 'Taille', 'Mouw'],
        rows: [
          ['XS', 44, 'XS', '86–90', '72–76', '61'],
          ['S', 46, 'S', '90–94', '76–80', '62'],
          ['M', 48, 'M', '94–100', '80–86', '63'],
          ['L', 50, 'L', '100–106', '86–92', '64'],
          ['XL', 52, 'XL', '106–112', '92–98', '65'],
          ['XXL', 54, 'XXL', '112–118', '98–104', '66'],
        ],
      },
    ],
    footwearTitle: 'Schoenen',
    footwearCaption:
      'Unisex maatvoering. Heb je een halve maat? Wij raden aan een maat groter te nemen.',
    footwearCols: ['EU', 'UK', 'US (M)', 'US (W)', 'Voetlengte (cm)'],
    footwearRows: [
      [36, 3, '4', '5', 22.5],
      [37, 4, '5', '6', 23.0],
      [38, 5, '6', '7', 23.5],
      [39, 6, '7', '8', 24.5],
      [40, 6.5, '7.5', '8.5', 25.0],
      [41, 7, '8', '9', 25.5],
      [42, 8, '9', '10', 26.5],
      [43, 9, '10', '11', 27.0],
      [44, 10, '11', '12', 28.0],
      [45, 11, '12', '13', 29.0],
    ],
    notesTitle: 'Opmerkingen',
    notes: [
      'Maten verwijzen naar het lichaam, niet naar het kledingstuk. De pasvorm verschilt per silhouet.',
      'Gebreide en jersey items hebben 2–4 cm positieve speling.',
      'Tailoring valt strak — bij twijfel een maat groter nemen.',
      'Nog steeds twijfel? Mail hello@nevertell-clothing.com met je maten en we adviseren je graag.',
    ],
  },
}

export default async function SizeGuidePage() {
  const { locale, t } = await getLocaleAndDictionary()
  const c = CONTENT[locale]

  return (
    <div className="container mx-auto px-4 sm:px-6 py-16 max-w-4xl">
      <header className="mb-12">
        <h1 className="text-4xl font-semibold tracking-tight">{c.title}</h1>
        <p className="text-muted-foreground mt-3 max-w-2xl">{c.intro}</p>
      </header>

      <section className="mb-14">
        <div className="flex items-center gap-2 mb-5">
          <Ruler className="h-5 w-5" />
          <h2 className="text-xl font-semibold">{c.howToMeasureTitle}</h2>
        </div>
        <dl className="grid gap-4 sm:grid-cols-2">
          {c.howToMeasureItems.map((item) => (
            <div key={item.label} className="rounded-xl border p-5">
              <dt className="font-medium mb-1">{item.label}</dt>
              <dd className="text-sm text-muted-foreground">{item.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Separator className="my-10" />

      <section className="mb-14">
        <h2 className="text-xl font-semibold mb-1">{c.measurementsTitle}</h2>
        <p className="text-sm text-muted-foreground mb-6">{c.measurementsLead}</p>

        <div className="space-y-8">
          {c.tables.map((table) => (
            <div key={table.title}>
              <h3 className="font-medium mb-1">{table.title}</h3>
              <p className="text-xs text-muted-foreground mb-3">{table.caption}</p>
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr className="text-left">
                      {table.cols.map((col) => (
                        <th key={col} className="px-3 py-2.5 font-medium whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row, i) => (
                      <tr key={i} className={i > 0 ? 'border-t' : ''}>
                        {row.map((cell, j) => (
                          <td
                            key={j}
                            className={
                              j === 0
                                ? 'px-3 py-2.5 font-medium whitespace-nowrap'
                                : 'px-3 py-2.5 text-muted-foreground whitespace-nowrap'
                            }
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-14">
        <h2 className="text-xl font-semibold mb-1">{c.footwearTitle}</h2>
        <p className="text-xs text-muted-foreground mb-3">{c.footwearCaption}</p>
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr className="text-left">
                {c.footwearCols.map((col) => (
                  <th key={col} className="px-3 py-2.5 font-medium whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {c.footwearRows.map((row, i) => (
                <tr key={i} className={i > 0 ? 'border-t' : ''}>
                  {row.map((cell, j) => (
                    <td
                      key={j}
                      className={
                        j === 0
                          ? 'px-3 py-2.5 font-medium whitespace-nowrap'
                          : 'px-3 py-2.5 text-muted-foreground whitespace-nowrap'
                      }
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-3">{c.notesTitle}</h2>
        <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
          {c.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>

      <p className="mt-16 text-xs text-muted-foreground">
        {t.info.lastUpdated}: {locale === 'nl' ? '1 mei 2026' : 'May 1, 2026'}
      </p>
    </div>
  )
}
