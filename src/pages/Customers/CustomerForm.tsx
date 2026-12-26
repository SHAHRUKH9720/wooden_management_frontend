import { AlertCircle, Loader2 } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { FormInput } from '../../components/common/FormInput'
import type { CustomerFormData } from '../../types/customer.types'
import { normalizePhone } from '../../utils/calculations'

interface CustomerFormProps {
  onSubmit: (data: CustomerFormData) => Promise<void>
  onCancel: () => void
  initialValues?: CustomerFormData
  existingPhones?: string[]
  submitLabel?: string
}

interface FormErrors {
  name?: string
  phone?: string
}

export function CustomerForm({
  onSubmit,
  onCancel,
  initialValues,
  existingPhones = [],
  submitLabel = 'Save Customer',
}: CustomerFormProps) {
  const notesId = useId()

  const [name, setName] = useState(initialValues?.name ?? '')
  const [phone, setPhone] = useState(initialValues?.phone ?? '')
  const [notes, setNotes] = useState(initialValues?.notes ?? '')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {}
    const trimmedName = name.trim()
    const trimmedPhone = phone.trim()
    const phoneDigits = normalizePhone(trimmedPhone)

    if (!trimmedName) {
      nextErrors.name = 'Customer name is required.'
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Name must be at least 2 characters.'
    }

    if (!trimmedPhone) {
      nextErrors.phone = 'Phone number is required.'
    } else if (phoneDigits.length < 10) {
      nextErrors.phone = 'Enter a valid phone number with at least 10 digits.'
    } else {
      const lastTenDigits = phoneDigits.slice(-10)
      const isDuplicate = existingPhones.some(
        (existing) => normalizePhone(existing).slice(-10) === lastTenDigits,
      )
      if (isDuplicate) {
        nextErrors.phone = 'A customer with this phone number already exists.'
      }
    }

    return nextErrors
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setSubmitError(null)
    setIsSubmitting(true)

    try {
      const trimmedNotes = notes.trim()
      await onSubmit({
        name: name.trim(),
        phone: phone.trim(),
        notes: trimmedNotes,
      })
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to create customer. Please try again.'
      setSubmitError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <FormInput
        label="Customer Name"
        value={name}
        onChange={(event) => {
          setName(event.target.value)
          if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }))
        }}
        placeholder="e.g. Ravi Traders"
        required
        disabled={isSubmitting}
        error={errors.name}
        autoFocus
      />

      <FormInput
        label="Phone Number"
        type="tel"
        value={phone}
        onChange={(event) => {
          setPhone(event.target.value)
          if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }))
        }}
        placeholder="e.g. +91 9876543210"
        required
        disabled={isSubmitting}
        error={errors.phone}
      />

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor={notesId}
            className="text-sm font-medium text-charcoal"
          >
            Notes
          </label>
          <span className="text-xs text-muted">Optional</span>
        </div>
        <textarea
          id={notesId}
          rows={3}
          disabled={isSubmitting}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="e.g. Prefers teak wood"
          className="w-full resize-none rounded-lg border border-border-warm bg-surface px-3.5 py-2.5 text-sm text-charcoal placeholder:text-muted/70 transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15 disabled:cursor-not-allowed disabled:bg-cream/60 disabled:opacity-65"
        />
      </div>

      <div className="flex flex-col-reverse gap-2.5 border-t border-border-warm pt-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="inline-flex items-center justify-center rounded-lg border border-border-warm bg-surface px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
        >
          {isSubmitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
