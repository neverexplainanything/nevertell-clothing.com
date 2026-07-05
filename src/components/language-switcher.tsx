'use client'

import { useTransition } from 'react'
import { Globe, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { setLocale } from '@/lib/i18n/actions'
import { useLocale } from '@/lib/i18n/client'
import { LOCALES, type Locale } from '@/lib/i18n/dictionaries'

export function LanguageSwitcher() {
  const { locale, t } = useLocale()
  const [pending, startTransition] = useTransition()

  function select(next: Locale) {
    if (next === locale) return
    startTransition(() => setLocale(next))
  }

  const labels: Record<Locale, string> = {
    en: t.language.english,
    nl: t.language.dutch,
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={t.language.switchLanguage}
            disabled={pending}
          />
        }
      >
        <Globe className="h-5 w-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {LOCALES.map((code) => (
          <DropdownMenuItem
            key={code}
            onClick={() => select(code)}
            className="justify-between gap-6"
          >
            <span>{labels[code]}</span>
            {locale === code && <Check className="h-4 w-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
