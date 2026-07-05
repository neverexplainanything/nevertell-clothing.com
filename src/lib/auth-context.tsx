'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { getSupabaseBrowserClient } from './supabase/client'

// Shape of the signed-in user exposed to the app. Merges the Supabase auth user
// (id, email, verified) with its `profiles` row (name, admin, theme, early
// access, cart). Indexable so existing consumers that read denormalised fields
// keep type-checking.
export type AuthUser = {
  id: string
  email: string
  name: string
  phone: string
  verified: boolean
  isAdmin: boolean
  theme: string
  earlyAccess: boolean
  earlyAccessApproved: boolean
  cart: unknown
  [key: string]: unknown
}

type AuthContextType = {
  user: AuthUser | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name: string) => Promise<void>
  logout: () => void
  updateUser: (data: Record<string, unknown>) => Promise<void>
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>
  requestPasswordReset: (email: string) => Promise<void>
  confirmPasswordReset: (token: string, password: string) => Promise<void>
  requestVerification: (email: string) => Promise<void>
  confirmVerification: (token: string) => Promise<void>
  refreshAuth: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

type ProfileRow = {
  name: string | null
  phone: string | null
  is_admin: boolean | null
  theme: string | null
  early_access: boolean | null
  early_access_approved: boolean | null
  cart: unknown
}

const origin = () => (typeof window !== 'undefined' ? window.location.origin : '')

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = getSupabaseBrowserClient()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  // Guards against a stale profile fetch resolving after a newer auth event.
  const loadSeq = useRef(0)

  const loadFromSession = useCallback(
    async (session: Session | null) => {
      const seq = ++loadSeq.current
      if (!session?.user) {
        if (seq === loadSeq.current) setUser(null)
        return
      }
      const authUser = session.user
      // The profiles row is auto-created by the on_auth_user_created trigger;
      // fall back to sensible defaults if it hasn't propagated yet.
      const { data: profile } = await supabase
        .from('profiles')
        .select('name, phone, is_admin, theme, early_access, early_access_approved, cart')
        .eq('id', authUser.id)
        .maybeSingle<ProfileRow>()

      if (seq !== loadSeq.current) return
      setUser({
        id: authUser.id,
        email: authUser.email ?? '',
        name: profile?.name ?? '',
        phone: profile?.phone ?? '',
        verified: !!authUser.email_confirmed_at,
        isAdmin: !!profile?.is_admin,
        theme: profile?.theme ?? 'system',
        earlyAccess: !!profile?.early_access,
        earlyAccessApproved: !!profile?.early_access_approved,
        cart: profile?.cart ?? null,
      })
    },
    [supabase]
  )

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      loadFromSession(data.session).finally(() => {
        if (active) setIsLoading(false)
      })
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      loadFromSession(session)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [supabase, loadFromSession])

  const login = useCallback(
    async (email: string, password: string) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    },
    [supabase]
  )

  const register = useCallback(
    async (email: string, password: string, name: string) => {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name }, emailRedirectTo: `${origin()}/auth/confirm` },
      })
      if (error) throw error
    },
    [supabase]
  )

  const logout = useCallback(() => {
    supabase.auth.signOut()
  }, [supabase])

  const refreshAuth = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    await loadFromSession(data.session)
  }, [supabase, loadFromSession])

  const updateUser = useCallback(
    async (data: Record<string, unknown>) => {
      const authUser = (await supabase.auth.getUser()).data.user
      if (!authUser) throw new Error('Not signed in')

      // Email lives on the auth user; changing it triggers Supabase's email-change
      // confirmation flow.
      if (typeof data.email === 'string' && data.email && data.email !== authUser.email) {
        const { error } = await supabase.auth.updateUser({ email: data.email })
        if (error) throw error
      }

      // Map the camelCase keys the UI sends to profiles columns.
      const patch: Record<string, unknown> = {}
      if ('name' in data) patch.name = data.name
      if ('phone' in data) patch.phone = data.phone
      if ('theme' in data) patch.theme = data.theme
      if ('cart' in data) patch.cart = data.cart
      if ('earlyAccess' in data) patch.early_access = data.earlyAccess
      if (Object.keys(patch).length > 0) {
        const { error } = await supabase.from('profiles').update(patch).eq('id', authUser.id)
        if (error) throw error
      }

      await refreshAuth()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [supabase]
  )

  const changePassword = useCallback(
    async (oldPassword: string, newPassword: string) => {
      const email = (await supabase.auth.getUser()).data.user?.email
      if (!email) throw new Error('Not signed in')
      // Supabase doesn't verify the current password on updateUser, so re-auth
      // first to enforce it (and surface a clear error on a wrong old password).
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email,
        password: oldPassword,
      })
      if (reauthError) throw reauthError
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
    },
    [supabase]
  )

  const requestPasswordReset = useCallback(
    async (email: string) => {
      // The recovery email links to /auth/confirm (see the route handler + the
      // supabase/templates/recovery.html template), which verifies the OTP and
      // forwards to the set-new-password page.
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin()}/auth/confirm`,
      })
      if (error) throw error
    },
    [supabase]
  )

  const confirmPasswordReset = useCallback(
    async (_token: string, password: string) => {
      // By the time this runs the recovery session is already active (established
      // by /auth/confirm), so we just set the new password. The token param is
      // unused — kept for API compatibility with the previous PocketBase flow.
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      await supabase.auth.signOut()
    },
    [supabase]
  )

  const requestVerification = useCallback(
    async (email: string) => {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: `${origin()}/auth/confirm` },
      })
      if (error) throw error
    },
    [supabase]
  )

  const confirmVerification = useCallback(
    async (_token: string) => {
      // The email was already confirmed by /auth/confirm's verifyOtp. Confirm the
      // session reflects that (a bad/expired link leaves no verified session) and
      // refresh the in-context user so verified=true.
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser()
      if (!authUser?.email_confirmed_at) throw new Error('Email not verified')
      await refreshAuth()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [supabase]
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        updateUser,
        changePassword,
        requestPasswordReset,
        confirmPasswordReset,
        requestVerification,
        confirmVerification,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
