import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Save,
} from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { FormInput } from '../../components/common/FormInput'
import { FormSelect } from '../../components/common/FormSelect'
import type { SelectOption } from '../../components/common/FormSelect'
import { PageHeader } from '../../components/common/PageHeader'
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '../../constants/payment'
import { useStore } from '../../hooks/useStore'
import type { PaymentMethod } from '../../types/sale.types'
import { calculateSaleTotal } from '../../utils/calculations'
import { formatCurrency, formatWeight } from '../../utils/currency'
import { formatDate, getTodayIsoDate } from '../../utils/date'

interface FormErrors {
  customerId?: string
  quantityKg?: string
  ratePerKg?: string
  paymentMethod?: string
}

export function NewSale() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { customers, addSale } = useStore()
  const notesId = useId()

  const preselectedCustomerId = searchParams.get('customerId') ?? ''
  const validInitialCustomerId = customers.some(
    (customer) => customer.id === preselectedCustomerId,
  )
    ? preselectedCustomerId
    : ''

  const [customerId, setCustomerId] = useState(validInitialCustomerId)
  const [saleDate, setSaleDate] = useState(() => getTodayIsoDate())
  const [quantityInput, setQuantityInput] = useState('')
  const [rateInput, setRateInput] = useState('10')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('')
  const [paymentDate, setPaymentDate] = useState('')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isDue = paymentMethod === 'due'

  const customerOptions = useMemo<SelectOption[]>(
    () =>
      customers.map((customer) => ({
        value: customer.id,
        label: customer.name,
        description: customer.phone,
      })),
    [customers],
  )

  const selectedCustomer = useMemo(
    () => customers.find((customer) => customer.id === customerId),
    [customers, customerId],
  )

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
      nextErrors.customerId = 'Please select a customer for this sale.'
    } else if (!customers.some((customer) => customer.id === customerId)) {
      nextErrors.customerId = 'Selected customer is no longer available.'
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
      const createdSale = await addSale({
        customerId,
        saleDate: saleDate || undefined,
        quantityKg: Math.round(Number(quantityInput) * 100) / 100,
        ratePerKg: Math.round(Number(rateInput) * 100) / 100,
        paymentMethod,
        paymentDate: isDue ? undefined : paymentDate || undefined,
        notes: notes.trim() || undefined,
      })

      const buyerName = selectedCustomer?.name ?? 'customer'

      navigate('/sales', {
        state: {
          successMessage: isDue
            ? `Due sale recorded for ${buyerName} (${formatCurrency(createdSale.totalAmount)} pending).`
            : `Sale created for ${buyerName} (${formatCurrency(createdSale.totalAmount)}).`,
        },
      })
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to create sale. Please try again.'
      setSubmitError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="space-y-6">
      <div className="space-y-3">
        <Link
          to="/sales"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-forest"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Sales
        </Link>

        <PageHeader
          title="New Sale"
          description="Record a wood sale by weight with automatic total calculation."
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          noValidate
          autoComplete="off"
          className="space-y-5 rounded-xl border border-border-warm bg-surface p-5 shadow-xs sm:p-6 lg:col-span-2"
        >
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{submitError}</span>
            </div>
          )}

          <FormSelect
            label="Select Customer"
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
            emptyMessage="No matching customers found."
            required
            disabled={isSubmitting}
            error={errors.customerId}
            helperText="Every sale belongs to exactly one customer."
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
              placeholder="e.g. 250"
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
              placeholder="e.g. 50"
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
              helperText="Optional — defaults to today."
            />
          </div>

          {!isDue && (
            <FormInput
              label="Payment Date"
              type="date"
              value={paymentDate}
              onChange={(event) => setPaymentDate(event.target.value)}
              disabled={isSubmitting}
              helperText="Optional — leave blank if paid on the sale date."
            />
          )}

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
              autoComplete="off"
              disabled={isSubmitting}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="e.g. Grade A teak logs"
              className="w-full resize-none rounded-lg border border-border-warm bg-surface px-3.5 py-2.5 text-sm text-charcoal placeholder:text-muted/70 transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15 disabled:cursor-not-allowed disabled:bg-cream/60 disabled:opacity-65"
            />
          </div>

          {/* Calculated Total / Due display */}
          <div
            className={`rounded-xl border p-4 ${
              isDue
                ? 'border-amber-200 bg-amber-50/70'
                : 'border-border-warm bg-cream/65'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-charcoal">
                {isDue ? (
                  <Clock className="h-4 w-4 text-amber-700" aria-hidden="true" />
                ) : (
                  <Calculator className="h-4 w-4 text-wood" aria-hidden="true" />
                )}
                <span>
                  {isDue ? 'Total Bill Amount (Due)' : 'Total Amount & Payment (₹)'}
                </span>
              </div>
              <span className="text-xs font-medium text-muted">
                {isDue
                  ? 'Recorded with ₹0 paid now'
                  : 'Computed by server as Quantity × Rate'}
              </span>
            </div>

            <p
              aria-live="polite"
              className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${
                isDue ? 'text-amber-800' : 'text-forest'
              }`}
            >
              {formatCurrency(totalAmount)}
            </p>
            {hasValidNumbers && (
              <p className="mt-1 text-xs tabular-nums text-muted">
                {formatWeight(parsedQuantity)} × {formatCurrency(parsedRate)} per KG
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-border-warm pt-5 sm:flex-row sm:justify-end">
            <Link
              to="/sales"
              className={`inline-flex items-center justify-center rounded-lg border border-border-warm bg-surface px-5 py-2.5 text-sm font-medium text-charcoal transition-colors hover:bg-cream focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30 ${
                isSubmitting ? 'pointer-events-none opacity-60' : ''
              }`}
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-forest px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              {isSubmitting ? 'Saving...' : 'Save Sale'}
            </button>
          </div>
        </form>

        {/* Live Summary Card */}
        <aside className="space-y-4 lg:col-span-1">
          <div className="sticky top-24 rounded-xl border border-border-warm bg-surface p-5 shadow-xs sm:p-6">
            <h2 className="text-base font-semibold tracking-tight text-charcoal">
              Sale Summary
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Review transaction details before saving.
            </p>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Customer</dt>
                <dd className="text-right font-medium text-charcoal">
                  {selectedCustomer ? selectedCustomer.name : 'Not selected'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Sale Date</dt>
                <dd className="font-medium text-charcoal">
                  {saleDate ? formatDate(saleDate) : 'Today'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Quantity</dt>
                <dd className="font-medium tabular-nums text-charcoal">
                  {Number.isFinite(parsedQuantity) && parsedQuantity > 0
                    ? formatWeight(parsedQuantity)
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Rate per KG</dt>
                <dd className="font-medium tabular-nums text-charcoal">
                  {Number.isFinite(parsedRate) && parsedRate > 0
                    ? `${formatCurrency(parsedRate)} / KG`
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Payment Method</dt>
                <dd className="font-medium text-charcoal">
                  {paymentMethod ? PAYMENT_METHOD_LABELS[paymentMethod] : '—'}
                </dd>
              </div>
              {!isDue && paymentDate && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Payment Date</dt>
                  <dd className="font-medium text-charcoal">
                    {formatDate(paymentDate)}
                  </dd>
                </div>
              )}

              <div className="border-t border-border-warm pt-3">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="font-medium text-charcoal">
                    {isDue ? 'Due Bill Amount' : 'Payment Amount'}
                  </dt>
                  <dd
                    className={`text-lg font-semibold tabular-nums ${
                      isDue ? 'text-amber-800' : 'text-forest'
                    }`}
                  >
                    {formatCurrency(totalAmount)}
                  </dd>
                </div>
              </div>
            </dl>

            {isDue ? (
              <div className="mt-5 space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-800">
                <p className="flex items-center gap-1.5 font-semibold">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Marked as Due (Unpaid)
                </p>
                <p className="flex items-start gap-1.5 text-amber-800/90">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Saved with payment amount ₹0 and no payment date. You can
                    mark it as paid later from the Sales page.
                  </span>
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-2 rounded-lg border border-forest/15 bg-forest/5 p-3.5 text-xs leading-relaxed text-forest">
                <p className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Single Full Payment
                </p>
                <p className="flex items-start gap-1.5 text-forest/85">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Payment amount automatically matches quantity × rate per KG.
                  </span>
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
