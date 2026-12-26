import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  Phone,
  Scale,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  PAYMENT_METHOD_LABELS,
  getPaymentBadgeClassName,
} from '../../constants/payment'
import type { Customer } from '../../types/customer.types'
import type { Sale } from '../../types/sale.types'
import { formatCurrency, formatWeight } from '../../utils/currency'
import { formatDate } from '../../utils/date'

interface SaleDetailsProps {
  sale: Sale
  customer: Customer | undefined
  onClose: () => void
  onMarkAsPaid?: () => void
}

export function SaleDetails({
  sale,
  customer,
  onClose,
  onMarkAsPaid,
}: SaleDetailsProps) {
  const isDue = sale.paymentMethod === 'due'
  const paidAmount = isDue ? (sale.paymentAmount ?? 0) : sale.totalAmount
  const paymentDateText = sale.paymentDate
    ? formatDate(sale.paymentDate)
    : isDue
      ? 'Pending'
      : '—'

  return (
    <div className="space-y-5">
      {/* Header summary */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
          isDue
            ? 'border-amber-200 bg-amber-50/70'
            : 'border-border-warm bg-cream/60'
        }`}
      >
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {isDue ? 'Total Bill Amount (Unpaid)' : 'Total Amount'}
          </p>
          <p className="mt-0.5 text-2xl font-semibold tracking-tight tabular-nums text-charcoal">
            {formatCurrency(sale.totalAmount)}
          </p>
          {isDue && (
            <p className="mt-1 text-xs font-medium tabular-nums text-amber-800">
              Paid: {formatCurrency(paidAmount)} · Due:{' '}
              {formatCurrency(Math.max(0, sale.totalAmount - paidAmount))}
            </p>
          )}
        </div>

        {isDue ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-100/80 px-3 py-1 text-xs font-medium text-amber-800">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Payment Due
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-forest/10 px-3 py-1 text-xs font-medium text-forest">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Paid in Full
          </span>
        )}
      </div>

      {/* Sale breakdown */}
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-border-warm p-3.5">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <CalendarDays className="h-3.5 w-3.5 text-wood" aria-hidden="true" />
            Sale Date
          </dt>
          <dd className="mt-1 text-sm font-semibold text-charcoal">
            {formatDate(sale.saleDate)}
          </dd>
        </div>

        <div className="rounded-lg border border-border-warm p-3.5">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <Scale className="h-3.5 w-3.5 text-wood" aria-hidden="true" />
            Quantity (KG)
          </dt>
          <dd className="mt-1 text-sm font-semibold tabular-nums text-charcoal">
            {formatWeight(sale.quantityKg)}
          </dd>
        </div>

        <div className="rounded-lg border border-border-warm p-3.5">
          <dt className="text-xs font-medium text-muted">Rate per KG</dt>
          <dd className="mt-1 text-sm font-semibold tabular-nums text-charcoal">
            {formatCurrency(sale.ratePerKg)} / KG
          </dd>
        </div>

        <div className="rounded-lg border border-border-warm p-3.5">
          <dt className="text-xs font-medium text-muted">Calculation</dt>
          <dd className="mt-1 text-sm font-medium tabular-nums text-charcoal">
            {formatWeight(sale.quantityKg)} × {formatCurrency(sale.ratePerKg)}
          </dd>
        </div>

        {sale.paymentMethod && (
          <div className="rounded-lg border border-border-warm p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <CreditCard className="h-3.5 w-3.5 text-wood" aria-hidden="true" />
              Payment Method
            </dt>
            <dd className="mt-1.5">
              <span
                className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${getPaymentBadgeClassName(sale.paymentMethod)}`}
              >
                {PAYMENT_METHOD_LABELS[sale.paymentMethod]}
              </span>
            </dd>
          </div>
        )}

        <div className="rounded-lg border border-border-warm p-3.5">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <CalendarDays className="h-3.5 w-3.5 text-wood" aria-hidden="true" />
            Payment Date
          </dt>
          <dd
            className={`mt-1 text-sm font-semibold ${
              isDue && !sale.paymentDate ? 'text-amber-700' : 'text-charcoal'
            }`}
          >
            {paymentDateText}
          </dd>
        </div>
      </dl>

      {sale.notes && (
        <div className="rounded-lg border border-border-warm bg-cream/45 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            <FileText className="h-3.5 w-3.5 text-wood" aria-hidden="true" />
            Notes
          </p>
          <p className="mt-1 text-sm text-charcoal">{sale.notes}</p>
        </div>
      )}

      {/* Customer card */}
      <div className="rounded-lg border border-border-warm bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            <UserRound className="h-3.5 w-3.5 text-wood" aria-hidden="true" />
            Customer
          </h3>
          {customer && (
            <Link
              to={`/customers/${customer.id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1 text-xs font-medium text-forest transition-colors hover:underline"
            >
              View Profile
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>

        {customer ? (
          <div className="mt-2.5 space-y-1.5 text-sm">
            <p className="font-semibold text-charcoal">{customer.name}</p>
            <p className="flex items-center gap-1.5 text-muted">
              <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{customer.phone}</span>
            </p>
            {customer.address && (
              <p className="flex items-start gap-1.5 text-muted">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{customer.address}</span>
              </p>
            )}
            {customer.notes && (
              <p className="flex items-start gap-1.5 text-muted">
                <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{customer.notes}</span>
              </p>
            )}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">
            Customer ID: <span className="font-mono">{sale.customerId}</span>
          </p>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex flex-col-reverse gap-2.5 border-t border-border-warm pt-4 sm:flex-row sm:justify-end">
        {isDue && onMarkAsPaid && (
          <button
            type="button"
            onClick={onMarkAsPaid}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-forest-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Mark as Paid
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center justify-center rounded-lg border border-border-warm bg-surface px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-cream focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
        >
          Close
        </button>
      </div>
    </div>
  )
}
