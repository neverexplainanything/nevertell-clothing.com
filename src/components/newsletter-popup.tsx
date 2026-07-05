'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Check, Copy, Mail, Sparkles, Tag, X } from 'lucide-react'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useLocale } from '@/lib/i18n/client'
import { getWelcomeOffer, type WelcomeOffer } from '@/lib/api'

const STORAGE_KEY = 'nv_newsletter_v2'
const SHOW_DELAY_MS = 1500
// Bot protection: a genuine visitor needs at least this long to read the
// dialog and type an email. Anything faster is treated as automated.
const MIN_FILL_MS = 1500

// Routes where the popup would interrupt the user mid-task.
const SUPPRESSED_PREFIXES = ['/cart', '/checkout', '/orders']

type StoredState = 'dismissed' | 'subscribed'

function readStored(): StoredState | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'dismissed' || value === 'subscribed' ? value : null
  } catch {
    return null
  }
}

function writeStored(value: StoredState) {
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // ignore — Safari private mode etc.
  }
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function NewsletterPopup() {
  const pathname = usePathname()
  const { t } = useLocale()
  const labels = t.newsletter

  const [pillVisible, setPillVisible] = useState(false)
  const [footerInView, setFooterInView] = useState(false)
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const [copied, setCopied] = useState(false)
  const [offer, setOffer] = useState<WelcomeOffer | null>(null)

  // Fetch the welcome offer once on mount so the popup copy can render the
  // actual percent before the user submits. Failure falls back to 10 — the
  // copy stays readable even if the backend is unreachable.
  useEffect(() => {
    let cancelled = false
    getWelcomeOffer().then((result) => {
      if (!cancelled && result) setOffer(result)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const percent = offer?.discountPercent ?? 10
  const fillPercent = (template: string) => template.replace('{percent}', String(percent))

  // Bot protection. `honeypot` is a hidden field humans never see; `openedAt`
  // records when the dialog opened so we can reject instant submissions.
  const [honeypot, setHoneypot] = useState('')
  const openedAt = useRef(0)

  const suppressed = SUPPRESSED_PREFIXES.some((p) => pathname?.startsWith(p))

  useEffect(() => {
    if (suppressed) return
    if (readStored()) return

    const timer = setTimeout(() => {
      if (readStored()) return
      setPillVisible(true)
    }, SHOW_DELAY_MS)

    return () => clearTimeout(timer)
  }, [suppressed])

  useEffect(() => {
    const footer = document.querySelector('footer')
    if (!footer) return
    const observer = new IntersectionObserver(([entry]) => setFooterInView(entry.isIntersecting))
    observer.observe(footer)
    return () => observer.disconnect()
  }, [pathname])

  function dismissPill() {
    setPillVisible(false)
    writeStored('dismissed')
  }

  function openDialog() {
    openedAt.current = Date.now()
    setOpen(true)
  }

  function handleOpenChange(next: boolean) {
    if (next) openedAt.current = Date.now()
    setOpen(next)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    // Bot protection: a filled honeypot or a near-instant submission means
    // automated input. Fail silently — don't reveal the trap, don't hand out
    // a code — and stop showing the popup to this client.
    const tooFast = Date.now() - openedAt.current < MIN_FILL_MS
    if (honeypot.trim() !== '' || tooFast) {
      setOpen(false)
      setPillVisible(false)
      writeStored('dismissed')
      return
    }

    if (!isValidEmail(email)) {
      setError(labels.invalidEmail)
      return
    }
    setSubmitting(true)
    // The signup itself is a demo no-op. The welcome offer is fetched on
    // mount; refresh it here in case it changed in the meantime.
    const refreshed = await getWelcomeOffer()
    if (refreshed) setOffer(refreshed)
    setSubscribed(true)
    setSubmitting(false)
    setPillVisible(false)
    writeStored('subscribed')
  }

  async function copyCode() {
    if (!offer) return
    try {
      await navigator.clipboard.writeText(offer.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // clipboard may be blocked; ignore
    }
  }

  return (
    <>
      {pillVisible && !suppressed && !open && !footerInView && (
        <div className="fixed bottom-4 right-4 z-40 flex items-stretch rounded-full bg-accent text-accent-foreground shadow-lg ring-1 ring-accent/20 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <button
            type="button"
            onClick={openDialog}
            className="flex items-center gap-2 rounded-l-full py-2.5 pr-3 pl-4 text-sm font-medium transition-opacity hover:opacity-90"
          >
            <Tag className="h-4 w-4" />
            {fillPercent(labels.pillLabel)}
          </button>
          <button
            type="button"
            onClick={dismissPill}
            aria-label={labels.close}
            className="flex items-center justify-center rounded-r-full border-l border-accent-foreground/20 py-2.5 pr-3 pl-2 transition-opacity hover:opacity-90"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-md">
          {!subscribed ? (
            <div className="flex flex-col">
              <div className="bg-foreground text-background px-6 pt-8 pb-6">
                <p className="text-xs font-medium uppercase tracking-widest opacity-70 mb-3">
                  {labels.eyebrow}
                </p>
                <DialogTitle className="text-2xl sm:text-3xl font-semibold leading-tight">
                  {fillPercent(labels.title)}
                </DialogTitle>
                <DialogDescription className="mt-2 text-sm text-background/70">
                  {labels.body}
                </DialogDescription>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-6">
                {/* Honeypot — hidden from real users; bots that auto-fill
                    every field reveal themselves here. */}
                <input
                  type="text"
                  name="company"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="absolute left-[-9999px] h-0 w-0 opacity-0"
                />
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="nl-email" className="sr-only">
                    Email
                  </label>
                  <Input
                    id="nl-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    required
                    placeholder={labels.emailPlaceholder}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10"
                  />
                </div>
                {error && <p className="text-xs text-destructive">{error}</p>}
                <Button type="submit" size="lg" disabled={submitting}>
                  <Mail className="h-4 w-4" />
                  {submitting ? labels.subscribing : labels.subscribe}
                </Button>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  {labels.consentIntro}{' '}
                  <Link
                    href="/privacy"
                    className="underline underline-offset-2 hover:text-foreground"
                  >
                    {labels.consentLink}
                  </Link>
                  .
                </p>
                <DialogClose
                  render={
                    <button
                      type="button"
                      className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline self-center mt-1"
                    />
                  }
                >
                  {labels.noThanks}
                </DialogClose>
              </form>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-foreground text-background mb-4">
                <Sparkles className="h-5 w-5" />
              </div>
              <DialogTitle className="text-xl font-semibold mb-2">
                {labels.successTitle}
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground max-w-sm">
                {fillPercent(labels.successBody)}
              </DialogDescription>

              {offer ? (
                <button
                  type="button"
                  onClick={copyCode}
                  aria-label={labels.copyCode}
                  className="mt-6 flex w-full items-center justify-between gap-3 rounded-xl border-2 border-dashed bg-muted/40 px-5 py-4 transition-colors hover:bg-muted/70"
                >
                  <span className="font-mono text-lg font-semibold tracking-widest">
                    {offer.code}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        {labels.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        {labels.copyCode}
                      </>
                    )}
                  </span>
                </button>
              ) : (
                <p className="mt-6 w-full rounded-xl border-2 border-dashed bg-muted/40 px-5 py-4 text-sm text-muted-foreground">
                  {labels.codeUnavailable}
                </p>
              )}

              <DialogClose render={<Button size="lg" className="w-full mt-5" />}>
                {labels.keepShopping}
              </DialogClose>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
