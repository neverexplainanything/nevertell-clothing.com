'use client'

import { useState } from 'react'
import Link from 'next/link'
import { User, LogOut, Settings, Package, Heart, BellRing, LayoutDashboard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { AuthDialog } from '@/components/auth-dialog'
import { useAuth } from '@/lib/auth-context'
import { useLocale } from '@/lib/i18n/client'

export function UserMenu() {
  const { user, isLoading, logout } = useAuth()
  const { t } = useLocale()
  const [dialogOpen, setDialogOpen] = useState(false)

  // Don't flash the sign-in button while we're hydrating auth state from localStorage
  if (isLoading) {
    return <div className="size-8" />
  }

  if (!user) {
    return (
      <>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t.auth.signInAriaLabel}
          onClick={() => setDialogOpen(true)}
        >
          <User className="h-5 w-5" />
        </Button>
        <AuthDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      </>
    )
  }

  const displayName: string =
    (user.name as string | undefined) || (user.email as string | undefined) || t.auth.accountTitle

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={t.auth.accountMenuAriaLabel} />}
      >
        <User className="h-5 w-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{displayName}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem render={<Link href="/profile" />}>
            <Settings />
            {t.userMenu.myAccount}
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href="/wishlist" />}>
            <Heart />
            {t.userMenu.myWishlist}
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href="/orders" />}>
            <Package />
            {t.userMenu.myOrders}
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href="/restock-alerts" />}>
            <BellRing />
            {t.userMenu.myRestockAlerts}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        {user.isAdmin ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem render={<Link href="/admin" />}>
                <LayoutDashboard />
                Admin
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={logout}>
          <LogOut />
          {t.userMenu.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
