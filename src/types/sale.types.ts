import type {
  ApiCustomer,
  PaginationMeta,
  SortOrder,
} from './customer.types'

export type PaidPaymentMethod = 'cash' | 'UPI' | 'bank transfer'
export type PaymentMethod = PaidPaymentMethod | 'due'

export interface Sale {
  id: string
  customerId: string
  saleDate: string
  quantityKg: number
  ratePerKg: number
  totalAmount: number
  paymentAmount?: number
  paymentMethod?: PaymentMethod
  paymentDate?: string | null
  notes?: string
  createdAt?: string
  updatedAt?: string
}

export interface NewSaleFormData {
  customerId: string
  saleDate?: string
  quantityKg: number
  ratePerKg: number
  paymentMethod: PaymentMethod
  paymentDate?: string
  notes?: string
}

export interface CreateSalePaymentPayload {
  amount?: number
  paymentMethod: PaymentMethod
  paymentDate?: string
}

export interface CreateSalePayload {
  customer: string
  quantity: number
  pricePerKg: number
  payment: CreateSalePaymentPayload
  saleDate?: string
  notes?: string
}

export interface UpdateSalePaymentPayload {
  amount?: number
  paymentMethod?: PaymentMethod
  paymentDate?: string
}

export interface UpdateSalePayload {
  customer?: string
  quantity?: number
  pricePerKg?: number
  payment?: UpdateSalePaymentPayload
  saleDate?: string
  notes?: string
}

export interface ApiSalePayment {
  amount: number
  paymentMethod: PaymentMethod
  paymentDate?: string | null
}

export interface ApiSale {
  _id: string
  customer: ApiCustomer | string
  quantity: number
  pricePerKg: number
  totalAmount: number
  payment: ApiSalePayment
  saleDate: string
  notes?: string
  createdAt?: string
  updatedAt?: string
  __v?: number
}

export interface SaleListParams {
  search?: string
  customer?: string
  paymentMethod?: PaymentMethod
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
  sortOrder?: SortOrder
}

export type DueSaleListParams = Omit<SaleListParams, 'paymentMethod'>

export interface SaleListPaginationMeta extends PaginationMeta {
  totalAmount?: number
}

export interface SaleListResponse {
  success: boolean
  data: ApiSale[]
  totalAmount?: number
  summary?: {
    totalAmount?: number
  }
  pagination: SaleListPaginationMeta
}
