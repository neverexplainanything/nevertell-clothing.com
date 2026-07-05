'use client'

import { Input } from '@/components/ui/input'
import { subdivisionsFor } from '@/lib/countries'
import { useLocale } from '@/lib/i18n/client'

// Matches the styling of the country <select> in the address forms so the
// state/province field looks identical whether it renders as a picker or not.
const selectClassName =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

/**
 * State / province input that renders a <select> for countries with a known
 * subdivision list (see SUBDIVISIONS in countries.ts) and falls back to a
 * free-text field for every other country.
 */
export function StateProvinceField({
  id,
  value,
  country,
  onValueChange,
  autoComplete,
  required,
  placeholder,
}: {
  id?: string
  value: string
  country: string
  onValueChange: (value: string) => void
  autoComplete?: string
  required?: boolean
  placeholder?: string
}) {
  const { t } = useLocale()
  const options = subdivisionsFor(country)

  if (!options) {
    return (
      <Input
        id={id}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        autoComplete={autoComplete}
        required={required}
        placeholder={placeholder}
      />
    )
  }

  // Keep a saved value that predates the list (or came from autocomplete in a
  // different spelling) so switching to a picker never silently drops it.
  const showCustom = value !== '' && !options.includes(value)

  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      autoComplete={autoComplete}
      required={required}
      className={selectClassName}
    >
      <option value="">{t.profile.selectStateProvince}</option>
      {showCustom && <option value={value}>{value}</option>}
      {options.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  )
}
