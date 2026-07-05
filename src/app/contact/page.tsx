import { Mail, MessageCircle, Clock } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { ContactForm } from '@/components/contact-form'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import { getStoreSettings } from '@/lib/api'
import type { Locale } from '@/lib/i18n/dictionaries'

// The contact value (email / phone) for each channel comes from store
// settings; only the label and helper copy are locale-specific here.
type ChannelKind = 'care' | 'press' | 'whatsapp'

type Content = {
  title: string
  intro: string
  formTitle: string
  formLead: string
  nameLabel: string
  emailLabel: string
  subjectLabel: string
  messageLabel: string
  messagePlaceholder: string
  submit: string
  submitting: string
  formNote: string
  successTitle: string
  successBody: string
  errorInvalid: string
  errorGeneric: string
  channelsTitle: string
  channels: { kind: ChannelKind; label: string; detail: string }[]
  hoursTitle: string
  hours: { day: string; time: string }[]
}

const CONTENT: Record<Locale, Content> = {
  en: {
    title: 'Contact Us',
    intro:
      'Questions about an order, sizing or a piece you have in mind? Our small team reads every message.',
    formTitle: 'Send a message',
    formLead: 'We reply within one business day, usually within a few hours.',
    nameLabel: 'Name',
    emailLabel: 'Email',
    subjectLabel: 'Subject',
    messageLabel: 'Message',
    messagePlaceholder: 'How can we help?',
    submit: 'Send message',
    submitting: 'Sending…',
    formNote: 'By submitting you agree to our privacy policy.',
    successTitle: 'Message sent',
    successBody: 'Thanks — we’ll get back to you shortly.',
    errorInvalid: 'Please fill in every field with valid details.',
    errorGeneric: 'Couldn’t send your message. Please try again in a moment.',
    channelsTitle: 'Other ways to reach us',
    channels: [
      {
        kind: 'care',
        label: 'Customer care',
        detail: 'For orders, returns and product questions.',
      },
      {
        kind: 'press',
        label: 'Wholesale & press',
        detail: 'Press kits, lookbooks and stockist enquiries.',
      },
      {
        kind: 'whatsapp',
        label: 'WhatsApp',
        detail: 'Quick questions, Mon–Fri 09:00–18:00 CET.',
      },
    ],
    hoursTitle: 'Customer care hours',
    hours: [
      { day: 'Monday – Friday', time: '09:00 – 18:00 CET' },
      { day: 'Saturday', time: '10:00 – 16:00 CET' },
      { day: 'Sunday', time: 'Closed' },
    ],
  },
  nl: {
    title: 'Contact',
    intro:
      'Vragen over een bestelling, maatvoering of een stuk dat je op het oog hebt? Ons kleine team leest elk bericht.',
    formTitle: 'Stuur een bericht',
    formLead: 'We reageren binnen één werkdag, meestal binnen een paar uur.',
    nameLabel: 'Naam',
    emailLabel: 'E-mailadres',
    subjectLabel: 'Onderwerp',
    messageLabel: 'Bericht',
    messagePlaceholder: 'Hoe kunnen we helpen?',
    submit: 'Verstuur',
    submitting: 'Bezig met versturen…',
    formNote: 'Door te versturen ga je akkoord met ons privacybeleid.',
    successTitle: 'Bericht verzonden',
    successBody: 'Bedankt — we nemen zo snel mogelijk contact met je op.',
    errorInvalid: 'Vul alle velden met geldige gegevens in.',
    errorGeneric: 'Versturen lukte niet. Probeer het zo opnieuw.',
    channelsTitle: 'Andere manieren om ons te bereiken',
    channels: [
      {
        kind: 'care',
        label: 'Klantenservice',
        detail: 'Voor bestellingen, retouren en productvragen.',
      },
      {
        kind: 'press',
        label: 'Wholesale & pers',
        detail: 'Persmappen, lookbooks en verkooppunten.',
      },
      {
        kind: 'whatsapp',
        label: 'WhatsApp',
        detail: 'Korte vragen, ma–vr 09:00–18:00 uur.',
      },
    ],
    hoursTitle: 'Openingstijden klantenservice',
    hours: [
      { day: 'Maandag – vrijdag', time: '09:00 – 18:00 uur' },
      { day: 'Zaterdag', time: '10:00 – 16:00 uur' },
      { day: 'Zondag', time: 'Gesloten' },
    ],
  },
}

export default async function ContactPage() {
  const { locale } = await getLocaleAndDictionary()
  const c = CONTENT[locale]
  const settings = await getStoreSettings()
  const channelValue: Record<ChannelKind, string> = {
    care: settings.supportEmail,
    press: settings.pressContactEmail,
    whatsapp: settings.whatsappNumber,
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-16 max-w-5xl">
      <header className="mb-12 max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight">{c.title}</h1>
        <p className="text-muted-foreground mt-3">{c.intro}</p>
      </header>

      <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="text-xl font-semibold mb-1">{c.formTitle}</h2>
          <p className="text-sm text-muted-foreground mb-6">{c.formLead}</p>

          <ContactForm
            labels={{
              formTitle: c.formTitle,
              nameLabel: c.nameLabel,
              emailLabel: c.emailLabel,
              subjectLabel: c.subjectLabel,
              messageLabel: c.messageLabel,
              messagePlaceholder: c.messagePlaceholder,
              submit: c.submit,
              submitting: c.submitting,
              formNote: c.formNote,
              successTitle: c.successTitle,
              successBody: c.successBody,
              errorInvalid: c.errorInvalid,
              errorGeneric: c.errorGeneric,
            }}
          />
        </section>

        <aside className="space-y-10">
          <section>
            <h2 className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
              {c.channelsTitle}
            </h2>
            <ul className="space-y-5">
              {c.channels
                .filter((ch) => channelValue[ch.kind])
                .map((ch) => (
                  <li key={ch.kind} className="flex gap-3">
                    {ch.kind === 'whatsapp' ? (
                      <MessageCircle className="h-4 w-4 mt-1 text-muted-foreground" />
                    ) : (
                      <Mail className="h-4 w-4 mt-1 text-muted-foreground" />
                    )}
                    <div>
                      <p className="text-xs text-muted-foreground">{ch.label}</p>
                      <p className="font-medium">{channelValue[ch.kind]}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{ch.detail}</p>
                    </div>
                  </li>
                ))}
            </ul>
          </section>

          <Separator />

          <section>
            <h2 className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
              <Clock className="h-3.5 w-3.5" />
              {c.hoursTitle}
            </h2>
            <ul className="space-y-1.5 text-sm">
              {c.hours.map((h) => (
                <li key={h.day} className="flex justify-between gap-4">
                  <span>{h.day}</span>
                  <span className="text-muted-foreground">{h.time}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
