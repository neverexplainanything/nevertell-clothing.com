'use client'

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from 'react'
import { Loader2, MapPin } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { searchAddresses, type AddressSuggestion } from '@/lib/address-suggestions'
import { useLocale } from '@/lib/i18n/client'

const DEBOUNCE_MS = 300
const MIN_QUERY_LENGTH = 3

type InputBaseProps = Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'onSelect'>

export type AddressAutocompleteProps = InputBaseProps & {
  value: string
  onChange: (value: string) => void
  onSelect: (suggestion: AddressSuggestion) => void
}

export function AddressAutocomplete({
  value,
  onChange,
  onSelect,
  onFocus,
  onBlur,
  onKeyDown,
  ...inputProps
}: AddressAutocompleteProps) {
  const { t } = useLocale()
  const labels = t.addressAutocomplete
  const listboxId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  // Skip the lookup the input value triggers right after picking a suggestion.
  const skipNextLookup = useRef(false)

  const [focused, setFocused] = useState(false)
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState(0)
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
  const [loading, setLoading] = useState(false)

  const query = value.trim()
  const showDropdown = focused && open && query.length >= MIN_QUERY_LENGTH

  // Debounced remote address lookup; stale in-flight requests are aborted.
  useEffect(() => {
    if (skipNextLookup.current) {
      skipNextLookup.current = false
      return
    }
    if (query.length < MIN_QUERY_LENGTH) {
      setSuggestions([])
      setLoading(false)
      return
    }

    const controller = new AbortController()
    setLoading(true)
    const timer = setTimeout(() => {
      searchAddresses(query, 6, controller.signal)
        .then((results) => {
          setSuggestions(results)
          setHighlighted(0)
        })
        .catch(() => {
          if (!controller.signal.aborted) setSuggestions([])
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false)
        })
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  // Close on outside click.
  useEffect(() => {
    if (!showDropdown) return
    function onDocMouseDown(e: MouseEvent) {
      if (!containerRef.current) return
      if (e.target instanceof Node && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocMouseDown)
    return () => document.removeEventListener('mousedown', onDocMouseDown)
  }, [showDropdown])

  const handleSelect = useCallback(
    (s: AddressSuggestion) => {
      skipNextLookup.current = true
      onSelect(s)
      onChange(s.line1)
      setOpen(false)
      setSuggestions([])
    },
    [onChange, onSelect]
  )

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented) return

    if (e.key === 'ArrowDown') {
      if (!open && suggestions.length) {
        setOpen(true)
        return
      }
      if (suggestions.length === 0) return
      e.preventDefault()
      setHighlighted((h) => (h + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      if (suggestions.length === 0) return
      e.preventDefault()
      setHighlighted((h) => (h - 1 + suggestions.length) % suggestions.length)
    } else if (e.key === 'Enter') {
      if (showDropdown && suggestions[highlighted]) {
        e.preventDefault()
        handleSelect(suggestions[highlighted])
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault()
        setOpen(false)
      }
    } else if (e.key === 'Tab') {
      setOpen(false)
    }
  }

  const hasResults = suggestions.length > 0
  const showEmpty = showDropdown && !loading && !hasResults

  return (
    <div ref={containerRef} className="relative">
      <Input
        {...inputProps}
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
        }}
        onFocus={(e) => {
          setFocused(true)
          setOpen(true)
          onFocus?.(e)
        }}
        onBlur={(e) => {
          setFocused(false)
          onBlur?.(e)
        }}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          showDropdown && hasResults ? `${listboxId}-opt-${highlighted}` : undefined
        }
      />

      {showDropdown && (
        <div className="absolute z-50 left-0 right-0 top-full mt-1 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg">
          {loading && !hasResults && (
            <div className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {labels.loadingLabel}
            </div>
          )}

          {showEmpty && (
            <div className="px-3 py-2.5 text-sm text-muted-foreground">{labels.noResultsLabel}</div>
          )}

          {hasResults && (
            <ul
              id={listboxId}
              role="listbox"
              aria-label={labels.suggestionsLabel}
              className="max-h-72 overflow-y-auto"
            >
              {suggestions.map((s, i) => {
                const isActive = i === highlighted
                return (
                  <li
                    key={`${s.line1}-${s.postalCode}-${s.city}-${i}`}
                    id={`${listboxId}-opt-${i}`}
                    role="option"
                    aria-selected={isActive}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setHighlighted(i)}
                    onClick={() => handleSelect(s)}
                    className={cn(
                      'flex cursor-pointer items-start gap-2.5 px-3 py-2 text-sm',
                      isActive ? 'bg-muted' : 'bg-transparent'
                    )}
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{s.line1}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {[s.postalCode, s.city].filter(Boolean).join(' ')}
                        {s.country ? `, ${s.country}` : ''}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {(hasResults || showEmpty) && (
            <div className="border-t px-3 py-1.5 text-[10px] text-muted-foreground">
              {labels.attribution}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
