import { Check, ChevronDown, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

export interface SelectOption {
  value: string
  label: string
  description?: string
}

interface FormSelectProps {
  label: string
  options: SelectOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  searchable?: boolean
  emptyMessage?: string
  required?: boolean
  error?: string
  helperText?: string
  disabled?: boolean
  className?: string
}

export function FormSelect({
  label,
  options,
  value,
  onChange,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  searchable = false,
  emptyMessage = 'No matching options',
  required = false,
  error,
  helperText,
  disabled = false,
  className = '',
}: FormSelectProps) {
  const triggerId = useId()
  const listboxId = useId()
  const errorId = `${triggerId}-error`
  const helperId = `${triggerId}-helper`

  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  )

  const filteredOptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!searchable || !query) return options

    return options.filter((option) => {
      const labelMatches = option.label.toLowerCase().includes(query)
      const descriptionMatches =
        option.description?.toLowerCase().includes(query) ?? false
      return labelMatches || descriptionMatches
    })
  }, [options, searchQuery, searchable])

  useEffect(() => {
    if (!isOpen) return

    if (searchable) {
      window.requestAnimationFrame(() => {
        searchInputRef.current?.focus()
      })
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
        setSearchQuery('')
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        setSearchQuery('')
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, searchable])

  const handleToggle = () => {
    if (disabled) return
    setIsOpen((prev) => {
      const next = !prev
      if (!next) setSearchQuery('')
      return next
    })
  }

  const handleSelect = (optionValue: string) => {
    onChange(optionValue)
    setIsOpen(false)
    setSearchQuery('')
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <label
        htmlFor={triggerId}
        className="mb-1.5 block text-sm font-medium text-charcoal"
      >
        {label}
        {required && (
          <span className="ml-0.5 text-red-600" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <button
        id={triggerId}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : helperText ? helperId : undefined}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-surface px-3.5 py-2.5 text-left text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-cream/60 disabled:opacity-65 ${
          error
            ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15'
            : isOpen
              ? 'border-forest ring-2 ring-forest/15'
              : 'border-border-warm hover:border-forest/40 focus:border-forest focus:ring-forest/15'
        }`}
      >
        <span
          className={`truncate ${
            selectedOption ? 'text-charcoal' : 'text-muted/70'
          }`}
        >
          {selectedOption ? (
            <>
              <span className="font-medium">{selectedOption.label}</span>
              {selectedOption.description && (
                <span className="ml-2 text-xs text-muted">
                  {selectedOption.description}
                </span>
              )}
            </>
          ) : (
            placeholder
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-forest' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-border-warm bg-surface shadow-lg">
          {searchable && (
            <div className="border-b border-border-warm p-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  autoComplete="off"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full rounded-lg border border-border-warm bg-cream/40 py-1.5 pr-3 pl-8 text-sm text-charcoal placeholder:text-muted/70 focus:border-forest focus:bg-surface focus:outline-none focus:ring-2 focus:ring-forest/15 [&::-webkit-search-cancel-button]:hidden"
                />
              </div>
            </div>
          )}

          <ul
            id={listboxId}
            role="listbox"
            aria-label={label}
            className="max-h-60 overflow-y-auto py-1"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3.5 py-4 text-center text-sm text-muted">
                {emptyMessage}
              </li>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = option.value === value
                return (
                  <li
                    key={option.value}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelect(option.value)}
                      className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm transition-colors ${
                        isSelected
                          ? 'bg-forest/8 font-medium text-forest'
                          : 'text-charcoal hover:bg-cream'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate">{option.label}</p>
                        {option.description && (
                          <p className="truncate text-xs font-normal text-muted">
                            {option.description}
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <Check
                          className="h-4 w-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}

      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="mt-1.5 text-xs text-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  )
}
