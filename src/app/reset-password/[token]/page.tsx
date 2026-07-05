'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth-context'
import { useLocale } from '@/lib/i18n/client'

type Status = 'form' | 'submitting' | 'success' | 'error'

export default function ResetPasswordPage() {
  const { token } = useParams<{ token: string }>()
  const { confirmPasswordReset } = useAuth()
  const { t } = useLocale()
  const labels = t.auth

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [status, setStatus] = useState<Status>('form')
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError(labels.resetTooShort)
      return
    }
    if (password !== confirm) {
      setError(labels.resetMismatch)
      return
    }

    setStatus('submitting')
    try {
      await confirmPasswordReset(token, password)
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="container mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-xl border bg-card p-8">
        {status === 'success' ? (
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h1 className="mt-4 text-xl font-semibold">{labels.resetSuccessTitle}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{labels.resetSuccessBody}</p>
            <Button className="mt-6 w-full" render={<Link href="/" />}>
              {labels.resetGoToSignIn}
            </Button>
          </div>
        ) : status === 'error' ? (
          <div className="text-center">
            <XCircle className="mx-auto h-10 w-10 text-destructive" />
            <h1 className="mt-4 text-xl font-semibold">{labels.resetFailedTitle}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{labels.resetFailedBody}</p>
            <Button variant="outline" className="mt-6 w-full" render={<Link href="/" />}>
              {t.info.backToHome}
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <header>
              <h1 className="text-xl font-semibold">{labels.resetTitle}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{labels.resetLead}</p>
            </header>

            <div className="space-y-1.5">
              <label htmlFor="new-password" className="text-xs font-medium text-muted-foreground">
                {labels.resetNewPassword}
              </label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-password"
                className="text-xs font-medium text-muted-foreground"
              >
                {labels.resetConfirmPassword}
              </label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" className="w-full" disabled={status === 'submitting'}>
              {status === 'submitting' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {labels.resetSubmitting}
                </>
              ) : (
                labels.resetSubmit
              )}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
