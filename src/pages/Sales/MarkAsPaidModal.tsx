import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Modal } from '../../components/common/Modal'
import { PAID_PAYMENT_METHODS } from '../../constants/payment'
import type { PaidPaymentMethod } from '../../types/sale.types'
import { formatCurrency } from '../../utils/currency'

interface MarkAsPaidModalProps {
  isOpen: boolean
  saleLabel: string
  customerName?: string
  totalAmount: number
  onConfirm: (paymentMethod: PaidPaymentMethod) => Promise<void>
  onClose: () => void
}

export function MarkAsPaidModal({
  isOpen,
  saleLabel,
  customerName,
  totalAmount,
  onConfirm,
  onClose,
}: MarkAsPaidModalProps) {
  const [selectedMethod, setSelectedMethod] =
    useState<PaidPaymentMethod>('cash')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      await onConfirm(selectedMethod)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to mark sale as paid. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => {} : onClose}
      title={`Mark ${saleLabel} as Paid`}
      description={
        customerName
          ? `Select how ${customerName} paid this bill.`
          : 'Select the payment method received for this due sale.'
      }
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-border-warm bg-cream/60 px-4 py-3">
          <span className="text-sm font-medium text-muted">Amount to Collect</span>
          <span className="text-lg font-semibold tabular-nums text-forest">
            {formatCurrency(totalAmount)}
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
        )}

        <fieldset className="space-y-2" disabled={isSubmitting}>
          <legend className="mb-1.5 text-sm font-medium text-charcoal">
            Payment Method
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {PAID_PAYMENT_METHODS.map(({ value, label }) => {
              const isSelected = selectedMethod === value
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setSelectedMethod(value)}
                  aria-pressed={isSelected}
                  className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30 ${
                    isSelected
                      ? 'border-forest bg-forest/8 text-forest'
                      : 'border-border-warm bg-surface text-charcoal hover:bg-cream'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </fieldset>

        <p className="text-xs text-muted">
          The server will automatically record the full bill amount and today&apos;s payment date.
        </p>

        <div className="flex flex-col-reverse gap-2.5 border-t border-border-warm pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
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
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            )}
            {isSubmitting ? 'Updating...' : 'Confirm Paid'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
