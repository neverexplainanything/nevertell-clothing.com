import type { Locale } from './i18n/dictionaries'

// FAQ entries are kept in their own module (not in dictionaries.ts) because
// the multilingual answer strings would dwarf the rest of the dictionary.
// Each entry carries lowercase, locale-specific keyword tokens used by the
// rule-based matcher in chatbot.tsx — no NLP, just token overlap counts.

export type FaqEntry = {
  id: string
  keywords: Record<Locale, string[]>
  question: Record<Locale, string>
  answer: Record<Locale, string>
}

export const FAQS: FaqEntry[] = [
  {
    id: 'shipping',
    keywords: {
      en: ['shipping', 'delivery', 'ship', 'arrive', 'how long', 'when will', 'tracking', 'send'],
      nl: ['verzending', 'leveren', 'levering', 'bezorgen', 'bezorging', 'wanneer', 'track'],
    },
    question: {
      en: 'How long does shipping take?',
      nl: 'Hoe lang duurt de verzending?',
    },
    answer: {
      en: 'Standard delivery within the EU takes 2–4 business days and is free on every order. Outside the EU, expect 5–10 business days. You’ll receive a tracking link by email as soon as your order ships.',
      nl: 'Standaardlevering binnen de EU duurt 2–4 werkdagen en is gratis bij elke bestelling. Buiten de EU duurt het 5–10 werkdagen. Je ontvangt per e-mail een trackinglink zodra je bestelling onderweg is.',
    },
  },
  {
    id: 'returns',
    keywords: {
      en: ['return', 'refund', 'send back', 'exchange', 'unhappy', 'policy', 'money back'],
      nl: ['retour', 'retourneren', 'terugsturen', 'geld terug', 'omruilen', 'ruilen'],
    },
    question: {
      en: 'What is your return policy?',
      nl: 'Wat is jullie retourbeleid?',
    },
    answer: {
      en: 'Free returns within 30 days of delivery, as long as items are unworn with tags attached. Start a return from your account under My Orders, or contact us if you need help.',
      nl: 'Gratis retour binnen 30 dagen na levering, zolang de items ongedragen zijn en de labels nog vastzitten. Start een retour vanuit je account onder Mijn bestellingen, of neem contact met ons op als je hulp nodig hebt.',
    },
  },
  {
    id: 'sizing',
    keywords: {
      en: [
        'size',
        'sizing',
        'fit',
        'fits',
        'measurement',
        'measurements',
        'small',
        'large',
        'true to size',
        'guide',
      ],
      nl: ['maat', 'maten', 'pasvorm', 'past', 'klein', 'groot', 'maattabel', 'maatgids'],
    },
    question: {
      en: 'How do I find the right size?',
      nl: 'Hoe vind ik de juiste maat?',
    },
    answer: {
      en: 'Our pieces generally run true to size. Check the Size Guide page for measurements per garment. If you’re between sizes, we recommend sizing up for outerwear and down for knitwear.',
      nl: 'Onze items vallen meestal normaal. Bekijk de pagina Maatgids voor metingen per item. Twijfel je tussen twee maten? Voor outerwear adviseren we de grotere maat te kiezen, voor breigoed de kleinere.',
    },
  },
  {
    id: 'payment',
    keywords: {
      en: [
        'payment',
        'pay',
        'paying',
        'card',
        'visa',
        'mastercard',
        'ideal',
        'klarna',
        'revolut',
        'methods',
      ],
      nl: ['betaling', 'betalen', 'betaal', 'kaart', 'ideal', 'klarna', 'revolut', 'betaalmethode'],
    },
    question: {
      en: 'What payment methods do you accept?',
      nl: 'Welke betaalmethodes accepteren jullie?',
    },
    answer: {
      en: 'We accept all major credit and debit cards, iDEAL, Klarna, and Revolut Pay at checkout.',
      nl: 'We accepteren alle gangbare credit- en betaalkaarten, iDEAL, Klarna en Revolut Pay bij het afrekenen.',
    },
  },
  {
    id: 'order-status',
    keywords: {
      en: ['order', 'status', 'where is', 'my order', 'track order', 'find my'],
      nl: ['bestelling', 'status', 'waar is', 'mijn bestelling', 'volg'],
    },
    question: {
      en: 'How do I check my order status?',
      nl: 'Hoe controleer ik de status van mijn bestelling?',
    },
    answer: {
      en: 'Sign in and visit My Orders — every order shows its current status (pending, processing, shipped, delivered). You’ll also get an email each time the status changes.',
      nl: 'Meld je aan en ga naar Mijn bestellingen — bij elke bestelling zie je de huidige status (in afwachting, in behandeling, verzonden, geleverd). Je krijgt ook bij elke statuswijziging een e-mail.',
    },
  },
  {
    id: 'discount',
    keywords: {
      en: ['discount', 'code', 'coupon', 'promo', 'sale', 'offer', 'voucher', 'welcome10'],
      nl: ['korting', 'code', 'aanbieding', 'kortingscode', 'voucher'],
    },
    question: {
      en: 'Do you offer discounts?',
      nl: 'Hebben jullie kortingen?',
    },
    answer: {
      en: 'New subscribers get 10% off their first order with the code WELCOME10 — pop your email into the newsletter form to receive it. Seasonal sales are announced via email and the notifications bell.',
      nl: 'Nieuwe abonnees krijgen 10% korting op hun eerste bestelling met de code WELCOME10 — voer je e-mailadres in via het nieuwsbriefformulier om de code te ontvangen. Seizoenssales kondigen we aan via e-mail en de meldingenbel.',
    },
  },
  {
    id: 'account',
    keywords: {
      en: ['account', 'sign in', 'log in', 'login', 'register', 'password', 'reset', 'forgot'],
      nl: ['account', 'inloggen', 'aanmelden', 'registreren', 'wachtwoord', 'vergeten'],
    },
    question: {
      en: 'How do I create or manage my account?',
      nl: 'Hoe maak of beheer ik mijn account?',
    },
    answer: {
      en: 'Click the person icon in the header to register or sign in. Inside the account menu you can update your details, change your password, view orders, and manage your wishlist.',
      nl: 'Klik op het persoonicoon in de header om je te registreren of aan te melden. In het accountmenu kun je je gegevens bijwerken, je wachtwoord wijzigen, bestellingen bekijken en je verlanglijst beheren.',
    },
  },
  {
    id: 'materials',
    keywords: {
      en: ['material', 'fabric', 'made of', 'made from', 'composition', 'sustainable', 'organic'],
      nl: ['materiaal', 'stof', 'gemaakt van', 'samenstelling', 'duurzaam', 'biologisch'],
    },
    question: {
      en: 'What are your products made of?',
      nl: 'Waar zijn jullie producten van gemaakt?',
    },
    answer: {
      en: 'Each product page lists its exact composition under Product Details. We use natural fibres — organic cotton, linen, wool — wherever the design allows, and prioritise recycled blends elsewhere.',
      nl: 'Op elke productpagina vind je de exacte samenstelling onder Productdetails. We gebruiken zoveel mogelijk natuurlijke vezels — biologisch katoen, linnen, wol — en kiezen voor gerecyclede mengsels waar dat past.',
    },
  },
  {
    id: 'contact',
    keywords: {
      en: ['contact', 'support', 'help', 'reach', 'email', 'speak', 'human', 'agent'],
      nl: ['contact', 'support', 'hulp', 'bereiken', 'mens', 'medewerker'],
    },
    question: {
      en: 'How can I contact a human?',
      nl: 'Hoe bereik ik een medewerker?',
    },
    answer: {
      en: 'Head to the Contact page for our email and response times — we typically reply within one business day, Monday to Friday.',
      nl: 'Ga naar de Contactpagina voor ons e-mailadres en reactietijden — we reageren meestal binnen één werkdag, van maandag tot en met vrijdag.',
    },
  },
]

// Match a user query against the FAQ keyword set. Returns the best-matching
// entry by raw token overlap, or null if nothing matches at all. Ties resolve
// to the earlier entry in declaration order, which lets us prioritise
// high-volume topics by ordering them first.
export function matchFaq(rawInput: string, locale: Locale): FaqEntry | null {
  const normalized = rawInput.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ')
  if (!normalized.trim()) return null

  let best: { entry: FaqEntry; score: number } | null = null
  for (const entry of FAQS) {
    const keywords = entry.keywords[locale]
    let score = 0
    for (const kw of keywords) {
      if (normalized.includes(kw)) {
        // Longer keywords are more specific, so weight them slightly higher.
        score += kw.length
      }
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { entry, score }
    }
  }
  return best?.entry ?? null
}
