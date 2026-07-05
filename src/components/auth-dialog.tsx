'use client'

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useAuth } from '@/lib/auth-context'
import { useLocale } from '@/lib/i18n/client'

interface AuthDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AuthDialog({ open, onOpenChange }: AuthDialogProps) {
  const { login, register, requestPasswordReset } = useAuth()
  const { t } = useLocale()

  const [view, setView] = useState<'tabs' | 'forgot'>('tabs')

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regError, setRegError] = useState('')
  const [regLoading, setRegLoading] = useState(false)

  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotError, setForgotError] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotSent, setForgotSent] = useState(false)

  async function handleForgot(e: FormEvent) {
    e.preventDefault()
    setForgotError('')
    setForgotLoading(true)
    try {
      await requestPasswordReset(forgotEmail)
      // Always show success — don't disclose whether the email is registered
      // (account-enumeration mitigation). PocketBase itself returns 204 either
      // way, so we just mirror that here.
      setForgotSent(true)
    } catch (err: unknown) {
      setForgotError(extractMessage(err, t.auth.somethingWentWrong))
    } finally {
      setForgotLoading(false)
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    setLoginError('')
    setLoginLoading(true)
    try {
      await login(loginEmail, loginPassword)
      onOpenChange(false)
      setLoginEmail('')
      setLoginPassword('')
    } catch (err: unknown) {
      setLoginError(extractMessage(err, t.auth.somethingWentWrong))
    } finally {
      setLoginLoading(false)
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault()
    setRegError('')
    setRegLoading(true)
    try {
      await register(regEmail, regPassword, regName)
      onOpenChange(false)
      setRegName('')
      setRegEmail('')
      setRegPassword('')
    } catch (err: unknown) {
      setRegError(extractMessage(err, t.auth.somethingWentWrong))
    } finally {
      setRegLoading(false)
    }
  }

  function handleOpenChange(next: boolean) {
    onOpenChange(next)
    if (!next) {
      // Reset the forgot-password screen when the dialog closes so re-opening
      // lands on the login tab.
      setView('tabs')
      setForgotEmail('')
      setForgotError('')
      setForgotSent(false)
    }
  }

  if (view === 'forgot') {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-sm" showCloseButton>
          <DialogHeader>
            <DialogTitle>{t.auth.forgotTitle}</DialogTitle>
          </DialogHeader>
          {forgotSent ? (
            <div className="space-y-4 pt-2">
              <p className="text-sm text-muted-foreground">{t.auth.forgotSent}</p>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setView('tabs')
                  setForgotSent(false)
                  setForgotEmail('')
                }}
              >
                {t.auth.backToSignIn}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleForgot} className="flex flex-col gap-3 pt-2">
              <p className="text-xs text-muted-foreground">{t.auth.forgotLead}</p>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="forgot-email" className="text-xs font-medium text-muted-foreground">
                  {t.auth.email}
                </label>
                <Input
                  id="forgot-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />
              </div>
              {forgotError && <p className="text-xs text-destructive">{forgotError}</p>}
              <Button type="submit" className="w-full mt-1" disabled={forgotLoading}>
                {forgotLoading ? t.auth.forgotSending : t.auth.forgotSubmit}
              </Button>
              <button
                type="button"
                onClick={() => setView('tabs')}
                className="text-xs text-muted-foreground hover:text-foreground self-center underline-offset-2 hover:underline"
              >
                {t.auth.backToSignIn}
              </button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-sm" showCloseButton>
        <DialogHeader>
          <DialogTitle>{t.auth.accountTitle}</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="login">
          <TabsList className="w-full">
            <TabsTrigger value="login" className="flex-1">
              {t.auth.signIn}
            </TabsTrigger>
            <TabsTrigger value="register" className="flex-1">
              {t.auth.register}
            </TabsTrigger>
          </TabsList>

          {/* ── Login ── */}
          <TabsContent value="login">
            <form onSubmit={handleLogin} className="flex flex-col gap-3 pt-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-email" className="text-xs font-medium text-muted-foreground">
                  {t.auth.email}
                </label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-password"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {t.auth.password}
                </label>
                <Input
                  id="login-password"
                  type="password"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />
              </div>
              {loginError && <p className="text-xs text-destructive">{loginError}</p>}
              <Button type="submit" className="w-full mt-1" disabled={loginLoading}>
                {loginLoading ? t.auth.signingIn : t.auth.signIn}
              </Button>
              <button
                type="button"
                onClick={() => setView('forgot')}
                className="text-xs text-muted-foreground hover:text-foreground self-center underline-offset-2 hover:underline"
              >
                {t.auth.forgotLink}
              </button>
            </form>
          </TabsContent>

          {/* ── Register ── */}
          <TabsContent value="register">
            <form onSubmit={handleRegister} className="flex flex-col gap-3 pt-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-name" className="text-xs font-medium text-muted-foreground">
                  {t.auth.name}
                </label>
                <Input
                  id="reg-name"
                  type="text"
                  placeholder={t.auth.yourName}
                  autoComplete="name"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-email" className="text-xs font-medium text-muted-foreground">
                  {t.auth.email}
                </label>
                <Input
                  id="reg-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-password" className="text-xs font-medium text-muted-foreground">
                  {t.auth.password}
                </label>
                <Input
                  id="reg-password"
                  type="password"
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                />
              </div>
              {regError && <p className="text-xs text-destructive">{regError}</p>}
              <Button type="submit" className="w-full mt-1" disabled={regLoading}>
                {regLoading ? t.auth.creatingAccount : t.auth.createAccount}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

function extractMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    // PocketBase ClientResponseError
    if ('message' in err && typeof (err as { message: unknown }).message === 'string') {
      return (err as { message: string }).message
    }
  }
  return fallback
}
