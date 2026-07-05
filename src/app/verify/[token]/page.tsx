'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth-context'
import { useLocale } from '@/lib/i18n/client'

type Status = 'pending' | 'success' | 'error'

export default function VerifyPage() {
  const { token } = useParams<{ token: string }>()
  const { confirmVerification } = useAuth()
  const { t } = useLocale()
  const [status, setStatus] = useState<Status>('pending')
  // PocketBase verification tokens are one-shot — guard against StrictMode
  // double-invoking the effect, which would mark the second call as failed.
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current || !token) return
    ran.current = true
    confirmVerification(token)
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'))
  }, [token, confirmVerification])

  return (
    <div className="container mx-auto px-4 sm:px-6 py-16 max-w-md">
      <div className="rounded-xl border bg-card p-8 text-center">
        {status === 'pending' && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-muted-foreground" />
            <h1 className="mt-4 text-xl font-semibold">{t.verify.confirmingTitle}</h1>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h1 className="mt-4 text-xl font-semibold">{t.verify.confirmedTitle}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{t.verify.confirmedBody}</p>
            <Button className="mt-6 w-full" render={<Link href="/products" />}>
              {t.verify.continueShopping}
            </Button>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="mx-auto h-10 w-10 text-destructive" />
            <h1 className="mt-4 text-xl font-semibold">{t.verify.failedTitle}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{t.verify.failedBody}</p>
            <Button variant="outline" className="mt-6 w-full" render={<Link href="/" />}>
              {t.verify.backToHome}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
