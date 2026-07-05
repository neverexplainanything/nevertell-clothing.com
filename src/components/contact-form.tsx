'use client'

import { useState, type FormEvent } from 'react'
import { Check, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { submitContactMessage } from '@/lib/api'

type Labels = {
  formTitle: string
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
}

export function ContactForm({ labels }: { labels: Labels }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const result = await submitContactMessage({ name, email, subject, message })
    setBusy(false)
    if (result.ok) {
      setDone(true)
      setName('')
      setEmail('')
      setSubject('')
      setMessage('')
      return
    }
    setError(result.reason === 'invalid' ? labels.errorInvalid : labels.errorGeneric)
  }

  if (done) {
    return (
      <div className="rounded-lg border border-dashed bg-muted/30 p-6 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-background">
          <Check className="h-5 w-5" />
        </div>
        <p className="font-medium">{labels.successTitle}</p>
        <p className="mt-1 text-sm text-muted-foreground">{labels.successBody}</p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" aria-label={labels.formTitle}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="contact-name" className="text-sm font-medium">
            {labels.nameLabel}
          </label>
          <Input
            id="contact-name"
            name="name"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="contact-email" className="text-sm font-medium">
            {labels.emailLabel}
          </label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="contact-subject" className="text-sm font-medium">
          {labels.subjectLabel}
        </label>
        <Input
          id="contact-subject"
          name="subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          maxLength={200}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="contact-message" className="text-sm font-medium">
          {labels.messageLabel}
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={6}
          maxLength={4000}
          placeholder={labels.messagePlaceholder}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">{labels.formNote}</p>
        <Button type="submit" disabled={busy}>
          <Send className="h-4 w-4" />
          {busy ? labels.submitting : labels.submit}
        </Button>
      </div>
    </form>
  )
}
