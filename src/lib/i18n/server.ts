import { cookies } from 'next/headers'
import { DEFAULT_LOCALE, type Locale, isLocale, getDictionary } from './dictionaries'

export const LOCALE_COOKIE = 'locale'

export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value
  return isLocale(value) ? value : DEFAULT_LOCALE
}

export async function getLocaleAndDictionary() {
  const locale = await getLocale()
  return { locale, t: getDictionary(locale) }
}
