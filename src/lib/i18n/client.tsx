'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import {
  formatPrice as fmtPrice,
  formatDate as fmtDate,
  getDictionary,
  type Dictionary,
  type Locale,
} from './dictionaries'

type LocaleContextValue = {
  locale: Locale
  t: Dictionary
  formatPrice: (amount: number) => string
  formatDate: (iso: string, long?: boolean) => string
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      t: getDictionary(locale),
      formatPrice: (amount) => fmtPrice(amount, locale),
      formatDate: (iso, long) => fmtDate(iso, locale, long),
    }),
    [locale]
  )
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider')
  return ctx
}
