'use client'

import { useState, useEffect, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CheckCircle2, ArrowLeft } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { useLocale } from '@/lib/i18n/client'
import type { Dictionary } from '@/lib/i18n/dictionaries'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { AddressBookPanel } from '@/components/address-book-panel'

// ─── helpers ──────────────────────────────────────────────────────────────────

function extractMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = (err as { message: unknown }).message
    if (typeof msg === 'string') return msg
  }
  return fallback
}

function field(user: Record<string, unknown>, key: string): string {
  return typeof user[key] === 'string' ? (user[key] as string) : ''
}

// ─── sub-components ───────────────────────────────────────────────────────────

function SaveFeedback({ error, success, t }: { error: string; success: boolean; t: Dictionary }) {
  if (error) return <p className="text-xs text-destructive">{error}</p>
  if (success)
    return (
      <p className="text-xs text-green-600 flex items-center gap-1.5">
        <CheckCircle2 className="h-3.5 w-3.5" /> {t.profile.savedSuccessfully}
      </p>
    )
  return <span />
}

// ─── page ─────────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const { user, isLoading, updateUser, changePassword } = useAuth()
  const { t } = useLocale()
  const router = useRouter()

  // ── profile form ──
  const [pName, setPName] = useState('')
  const [pEmail, setPEmail] = useState('')
  const [pPhone, setPPhone] = useState('')
  const [pSaving, setPSaving] = useState(false)
  const [pError, setPError] = useState('')
  const [pSuccess, setPSuccess] = useState(false)

  // ── security form ──
  const [oldPw, setOldPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [sSaving, setSSaving] = useState(false)
  const [sError, setSError] = useState('')

  // ── password-changed flag (prevents redirect after logout-on-pw-change) ──
  const [pwChanged, setPwChanged] = useState(false)

  // Populate forms when user is available
  useEffect(() => {
    if (!user) return
    const u = user as unknown as Record<string, unknown>
    setPName(field(u, 'name'))
    setPEmail(field(u, 'email'))
    setPPhone(field(u, 'phone'))
  }, [user]) // intentionally re-sync when user record refreshes after a save

  // Redirect unauthenticated visitors (skip when password was just changed)
  useEffect(() => {
    if (!isLoading && !user && !pwChanged) {
      router.replace('/')
    }
  }, [isLoading, user, pwChanged, router])

  // ── handlers ──

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault()
    setPError('')
    setPSaving(true)
    try {
      await updateUser({ name: pName, email: pEmail, phone: pPhone })
      setPSuccess(true)
      setTimeout(() => setPSuccess(false), 4000)
    } catch (err) {
      setPError(extractMessage(err, t.profile.somethingWentWrong))
    } finally {
      setPSaving(false)
    }
  }

  async function handlePasswordSave(e: FormEvent) {
    e.preventDefault()
    setSError('')
    if (newPw !== confirmPw) {
      setSError(t.profile.passwordsDoNotMatch)
      return
    }
    setSSaving(true)
    try {
      // changePassword clears the auth store, so user will become null after this
      setPwChanged(true)
      await changePassword(oldPw, newPw)
    } catch (err) {
      setPwChanged(false)
      setSError(extractMessage(err, t.profile.somethingWentWrong))
    } finally {
      setSSaving(false)
    }
  }

  // ── render states ──

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 sm:px-6 py-10 max-w-3xl">
        <div className="animate-pulse space-y-3 mb-8">
          <div className="h-8 w-48 rounded-lg bg-muted" />
          <div className="h-4 w-64 rounded-lg bg-muted" />
        </div>
        <div className="animate-pulse h-64 rounded-xl bg-muted" />
      </div>
    )
  }

  // Password changed successfully — user is now logged out
  if (!user && pwChanged) {
    return (
      <div className="container mx-auto px-4 sm:px-6 py-24 max-w-md text-center">
        <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-green-600" />
        <h1 className="text-2xl font-semibold mb-2">{t.profile.passwordUpdatedTitle}</h1>
        <p className="text-muted-foreground mb-8">{t.profile.passwordUpdatedDesc}</p>
        <Button render={<Link href="/" />} size="lg">
          <ArrowLeft className="h-4 w-4" />
          {t.profile.backToHome}
        </Button>
      </div>
    )
  }

  if (!user) return null

  const displayName =
    (user.name as string | undefined) ||
    (user.email as string | undefined) ||
    t.profile.defaultDisplayName

  // ── main profile UI ──

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 max-w-3xl">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-3xl font-semibold">{t.profile.myAccountTitle}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{displayName}</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="w-full mb-6">
          <TabsTrigger value="profile" className="flex-1">
            {t.profile.profileTab}
          </TabsTrigger>
          <TabsTrigger value="addresses" className="flex-1">
            {t.profile.addressesTab}
          </TabsTrigger>
          <TabsTrigger value="security" className="flex-1">
            {t.profile.securityTab}
          </TabsTrigger>
        </TabsList>

        {/* ── Profile ── */}
        <TabsContent value="profile">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>{t.profile.personalInfo}</CardTitle>
              <CardDescription>{t.profile.personalInfoDesc}</CardDescription>
            </CardHeader>
            <form id="profile-form" onSubmit={handleProfileSave}>
              <CardContent className="flex flex-col gap-5 pt-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="p-name" className="text-xs font-medium text-muted-foreground">
                      {t.profile.fullName}
                    </label>
                    <Input
                      id="p-name"
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder={t.auth.yourName}
                      autoComplete="name"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="p-phone" className="text-xs font-medium text-muted-foreground">
                      {t.profile.phone}{' '}
                      <span className="font-normal opacity-60">{t.profile.optional}</span>
                    </label>
                    <Input
                      id="p-phone"
                      type="tel"
                      value={pPhone}
                      onChange={(e) => setPPhone(e.target.value)}
                      placeholder="+31 6 0000 0000"
                      autoComplete="tel"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="p-email" className="text-xs font-medium text-muted-foreground">
                    {t.auth.email}
                  </label>
                  <Input
                    id="p-email"
                    type="email"
                    value={pEmail}
                    onChange={(e) => setPEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                  />
                </div>
              </CardContent>
              <CardFooter className="justify-between">
                <SaveFeedback error={pError} success={pSuccess} t={t} />
                <Button type="submit" disabled={pSaving}>
                  {pSaving ? t.profile.saving : t.profile.saveChanges}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </TabsContent>

        {/* ── Address book ── */}
        <TabsContent value="addresses">
          <AddressBookPanel />
        </TabsContent>

        {/* ── Security ── */}
        <TabsContent value="security">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>{t.profile.changePassword}</CardTitle>
              <CardDescription>{t.profile.changePasswordDesc}</CardDescription>
            </CardHeader>
            <form id="security-form" onSubmit={handlePasswordSave}>
              <CardContent className="flex flex-col gap-5 pt-5">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="s-old" className="text-xs font-medium text-muted-foreground">
                    {t.profile.currentPassword}
                  </label>
                  <Input
                    id="s-old"
                    type="password"
                    value={oldPw}
                    onChange={(e) => setOldPw(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="s-new" className="text-xs font-medium text-muted-foreground">
                    {t.profile.newPassword}
                  </label>
                  <Input
                    id="s-new"
                    type="password"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="s-confirm" className="text-xs font-medium text-muted-foreground">
                    {t.profile.confirmNewPassword}
                  </label>
                  <Input
                    id="s-confirm"
                    type="password"
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
                {sError && <p className="text-xs text-destructive">{sError}</p>}
              </CardContent>
              <CardFooter className="justify-end">
                <Button type="submit" disabled={sSaving}>
                  {sSaving ? t.profile.changing : t.profile.changePassword}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
