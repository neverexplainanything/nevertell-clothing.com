'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AuthDialog } from '@/components/auth-dialog'
import { useAuth } from '@/lib/auth-context'
import { unlockSite, getSiteLockContent } from '@/lib/api'
import { SITE_ACCESS_COOKIE, DEFAULT_LOCK_HEADING, DEFAULT_LOCK_MESSAGE } from '@/lib/site-lock'

// Where to send the visitor once they're through the gate. Only same-origin
// paths are honoured (no protocol-relative "//evil.com" open redirect).
function safeNext(): string {
  if (typeof window === 'undefined') return '/'
  const next = new URLSearchParams(window.location.search).get('next')
  if (next && next.startsWith('/') && !next.startsWith('//')) return next
  return '/'
}

export default function LockedPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [heading, setHeading] = useState(DEFAULT_LOCK_HEADING)
  const [message, setMessage] = useState(DEFAULT_LOCK_MESSAGE)

  // Admins bypass the gate (site_gate checks is_admin), so once one signs in
  // via the dialog below, send them straight through.
  useEffect(() => {
    if (user?.isAdmin) router.replace(safeNext())
  }, [user?.isAdmin, router])

  // Custom teaser copy set in the admin panel; empty fields keep the defaults.
  useEffect(() => {
    let cancelled = false
    getSiteLockContent().then((c) => {
      if (cancelled) return
      if (c.heading.trim()) setHeading(c.heading)
      if (c.message.trim()) setMessage(c.message)
    })
    return () => {
      cancelled = true
    }
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const token = await unlockSite(password)
      if (!token) {
        setError('Incorrect password.')
        return
      }
      const secure = window.location.protocol === 'https:' ? '; secure' : ''
      // 30 days, lax so it rides along on top-level navigations.
      document.cookie = `${SITE_ACCESS_COOKIE}=${token}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax${secure}`
      router.replace(safeNext())
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Lock className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-semibold">{heading}</h1>
          <p className="whitespace-pre-line text-sm text-muted-foreground">{message}</p>
        </div>

        <form onSubmit={submit} className="space-y-3 text-left">
          <Input
            type="password"
            autoFocus
            autoComplete="off"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading || !password}>
            {loading ? 'Checking…' : 'Enter'}
          </Button>
        </form>

        <button
          type="button"
          onClick={() => setAuthOpen(true)}
          className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Admin sign in
        </button>
      </div>

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} />
    </div>
  )
}
