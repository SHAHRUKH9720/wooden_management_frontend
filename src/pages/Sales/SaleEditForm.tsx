import { AlertCircle, Calculator, Loader2, Save } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { FormInput } from '../../components/common/FormInput'
import { FormSelect } from '../../components/common/FormSelect'
import type { SelectOption } from '../../components/common/FormSelect'
import { PAYMENT_METHODS } from '../../constants/payment'
import type { Customer } from '../../types/customer.types'
import type { NewSaleFormData, PaymentMethod, Sale } from '../../types/sale.types'
import { calculateSaleTotal } from '../../utils/calculations'
import { formatCurrency, formatWeight } from '../../utils/currency'

function toDateInputValue(isoDate?: string | null): string {
  if (!isoDate) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return ''
  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

interface SaleEditFormProps {
  sale: Sale
  customers: Customer[]
  fallbackCustomer?: Customer
  onSubmit: (data: NewSaleFormData) => Promise<void>
  onCancel: () => void
}

interface FormErrors {
  customerId?: string
  quantityKg?: string
  ratePerKg?: string
  paymentMethod?: string
}

export function SaleEditForm({
  sale,
  customers,
  fallbackCustomer,
  onSubmit,
  onCancel,
}: SaleEditFormProps) {
  const notesId = useId()

  const [customerId, setCustomerId] = useState(sale.customerId)
  const [quantityInput, setQuantityInput] = useState(String(sale.quantityKg))
  const [rateInput, setRateInput] = useState(String(sale.ratePerKg))
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>(
    sale.paymentMethod ?? '',
  )
  const [saleDate, setSaleDate] = useState(() => toDateInputValue(sale.saleDate))
  const [paymentDate, setPaymentDate] = useState(() =>
    toDateInputValue(sale.paymentDate),
  )
  const [notes, setNotes] = useState(sale.notes ?? '')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isDue = paymentMethod === 'due'

  const customerOptions = useMemo<SelectOption[]>(() => {
    const merged = [...customers]
    if (
      fallbackCustomer &&
      !merged.some((item) => item.id === fallbackCustomer.id)
    ) {
      merged.unshift(fallbackCustomer)
    }

    return merged.map((customer) => ({
      value: customer.id,
      label: customer.name,
      description: customer.phone,
    }))
  }, [customers, fallbackCustomer])

  const parsedQuantity = Number(quantityInput)
  const parsedRate = Number(rateInput)
  const hasValidNumbers =
    quantityInput.trim() !== '' &&
    rateInput.trim() !== '' &&
    Number.isFinite(parsedQuantity) &&
    Number.isFinite(parsedRate) &&
    parsedQuantity > 0 &&
    parsedRate > 0

  const totalAmount = hasValidNumbers
    ? calculateSaleTotal(parsedQuantity, parsedRate)
    : 0

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {}

    if (!customerId) {
      nextErrors.customerId = 'Please select a customer.'
    }

    const qty = Number(quantityInput)
    if (!quantityInput.trim()) {
      nextErrors.quantityKg = 'Wood quantity is required.'
    } else if (!Number.isFinite(qty) || qty <= 0) {
      nextErrors.quantityKg = 'Quantity must be a positive number.'
    }

    const rate = Number(rateInput)
    if (!rateInput.trim()) {
      nextErrors.ratePerKg = 'Rate per KG is required.'
    } else if (!Number.isFinite(rate) || rate <= 0) {
      nextErrors.ratePerKg = 'Rate per KG must be a positive number.'
    }

    if (!paymentMethod) {
      nextErrors.paymentMethod = 'Please select a payment method.'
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

    if (!paymentMethod) return

    setSubmitError(null)
    setIsSubmitting(true)

    try {
      await onSubmit({
        customerId,
        quantityKg: Math.round(Number(quantityInput) * 100) / 100,
        ratePerKg: Math.round(Number(rateInput) * 100) / 100,
        paymentMethod,
        saleDate: saleDate || undefined,
        paymentDate: isDue ? undefined : paymentDate || undefined,
        notes: notes.trim(),
      })
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to update sale. Please try again.'
      setSubmitError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-4">
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <FormSelect
        label="Customer"
        options={customerOptions}
        value={customerId}
        onChange={(nextValue) => {
          setCustomerId(nextValue)
          if (errors.customerId) {
            setErrors((prev) => ({ ...prev, customerId: undefined }))
          }
        }}
        placeholder="Choose a customer..."
        searchPlaceholder="Search by name or phone..."
        searchable
        required
        disabled={isSubmitting}
        error={errors.customerId}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormInput
          label="Wood Quantity (KG)"
          type="number"
          min="0.01"
          step="any"
          inputMode="decimal"
          value={quantityInput}
          onChange={(event) => {
            setQuantityInput(event.target.value)
            if (errors.quantityKg) {
              setErrors((prev) => ({ ...prev, quantityKg: undefined }))
            }
          }}
          required
          disabled={isSubmitting}
          error={errors.quantityKg}
        />

        <FormInput
          label="Rate per KG (₹)"
          type="number"
          min="0.01"
          step="any"
          inputMode="decimal"
          value={rateInput}
          onChange={(event) => {
            setRateInput(event.target.value)
            if (errors.ratePerKg) {
              setErrors((prev) => ({ ...prev, ratePerKg: undefined }))
            }
          }}
          required
          disabled={isSubmitting}
          error={errors.ratePerKg}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormSelect
          label="Payment Method"
          options={PAYMENT_METHODS}
          value={paymentMethod}
          onChange={(nextValue) => {
            setPaymentMethod(nextValue as PaymentMethod)
            if (nextValue === 'due') {
              setPaymentDate('')
            }
            if (errors.paymentMethod) {
              setErrors((prev) => ({ ...prev, paymentMethod: undefined }))
            }
          }}
          placeholder="Select payment method..."
          required
          disabled={isSubmitting}
          error={errors.paymentMethod}
        />

        <FormInput
          label="Sale Date"
          type="date"
          value={saleDate}
          onChange={(event) => setSaleDate(event.target.value)}
          disabled={isSubmitting}
        />
      </div>

      {!isDue && (
        <FormInput
          label="Payment Date"
          type="date"
          value={paymentDate}
          onChange={(event) => setPaymentDate(event.target.value)}
          disabled={isSubmitting}
          helperText="Optional"
        />
      )}

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor={notesId} className="text-sm font-medium text-charcoal">
            Notes
          </label>
          <span className="text-xs text-muted">Optional</span>
        </div>
        <textarea
          id={notesId}
          rows={2}
          autoComplete="off"
          disabled={isSubmitting}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="e.g. Grade A teak logs"
          className="w-full resize-none rounded-lg border border-border-warm bg-surface px-3.5 py-2.5 text-sm text-charcoal placeholder:text-muted/70 transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15 disabled:cursor-not-allowed disabled:bg-cream/60 disabled:opacity-65"
        />
      </div>

      <div
        className={`rounded-lg border p-3.5 ${isDue
            ? 'border-amber-200 bg-amber-50/70'
            : 'border-border-warm bg-cream/65'
          }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <Calculator className="h-3.5 w-3.5 text-wood" aria-hidden="true" />
            {isDue ? 'Total Bill (Due)' : 'Updated Payment Amount'}
          </span>
          <span
            className={`text-base font-semibold tabular-nums ${isDue ? 'text-amber-800' : 'text-forest'
              }`}
          >
            {formatCurrency(totalAmount)}
          </span>
        </div>
        {hasValidNumbers && (
          <p className="mt-0.5 text-right text-[11px] tabular-nums text-muted">
            {isDue
              ? 'Recorded with ₹0 paid now'
              : `${formatWeight(parsedQuantity)} × ${formatCurrency(parsedRate)} / KG`}
          </p>
        )}
      </div>

      <div className="sticky -bottom-4 z-10 -mx-4 flex items-center gap-2.5 border-t border-border-warm bg-surface px-4 py-3 sm:static sm:m-0 sm:justify-end sm:bg-transparent sm:px-0 sm:pt-4 sm:pb-0">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="inline-flex flex-1 items-center justify-center rounded-lg border border-border-warm bg-surface px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30 sm:flex-none"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 sm:flex-none"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {isSubmitting ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  )
}
