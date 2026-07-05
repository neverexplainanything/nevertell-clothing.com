'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { isLocale } from './dictionaries'
import { LOCALE_COOKIE } from './server'

const ONE_YEAR = 60 * 60 * 24 * 365

export async function setLocale(next: string) {
  if (!isLocale(next)) return
  const store = await cookies()
  store.set(LOCALE_COOKIE, next, {
    path: '/',
    maxAge: ONE_YEAR,
    sameSite: 'lax',
  })
  revalidatePath('/', 'layout')
}
