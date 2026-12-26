import type { PaidPaymentMethod, PaymentMethod } from '../types/sale.types'

export interface PaymentMethodOption<T extends PaymentMethod = PaymentMethod> {
  value: T
  label: string
}

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'bank transfer', label: 'Bank Transfer' },
  { value: 'due', label: 'Due' },
]

export const PAID_PAYMENT_METHODS: PaymentMethodOption<PaidPaymentMethod>[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'bank transfer', label: 'Bank Transfer' },
]

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  UPI: 'UPI',
  'bank transfer': 'Bank Transfer',
  due: 'Due',
}

export function getPaymentBadgeClassName(method: PaymentMethod): string {
  return method === 'due'
    ? 'border border-amber-200 bg-amber-50 text-amber-800'
    : 'bg-cream text-charcoal'
}
