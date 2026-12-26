import type { PaymentMethod } from './sale.types'

export interface Customer {
  id: string
  name: string
  phone: string
  address?: string
  notes?: string
  createdAt: string
  updatedAt?: string
}

export interface CustomerFormData {
  name: string
  phone: string
  notes?: string
}

export interface CreateCustomerPayload {
  name: string
  phone: string
  address?: string
  notes?: string
}

export interface UpdateCustomerPayload {
  name?: string
  phone?: string
  address?: string
  notes?: string
}

export interface CustomerPurchaseSummary {
  totalPurchases?: number
  totalWeightKg?: number
  totalAmount?: number
  totalPaid?: number
  totalDue?: number
  lastPurchaseDate?: string | null
}

export interface CustomerPurchaseHistoryItem {
  _id?: string
  saleId?: string
  id?: string
  saleDate: string
  quantity?: number
  quantityKg?: number
  woodQuantityKg?: number
  pricePerKg?: number
  ratePerKg?: number
  totalAmount: number
  paymentMethod?: PaymentMethod
  paymentAmount?: number
  paymentDate?: string | null
  payment?: {
    amount?: number
    paymentMethod?: PaymentMethod
    paymentDate?: string | null
  }
  notes?: string
}

export interface ApiCustomer {
  _id: string
  name: string
  phone: string
  address?: string
  notes?: string
  createdAt: string
  updatedAt: string
  __v?: number
  purchaseSummary?: CustomerPurchaseSummary
  purchaseHistory?: CustomerPurchaseHistoryItem[]
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
}

export type SortOrder = 'asc' | 'desc'

export interface PaginationMeta {
  totalRecords: number
  currentPage: number
  totalPages: number
  limit: number
}

export interface CustomerListParams {
  search?: string
  page?: number
  limit?: number
  sortOrder?: SortOrder
}

export interface CustomerListResponse {
  success: boolean
  data: ApiCustomer[]
  pagination: PaginationMeta
}

export interface CustomerSummary extends Customer {
  totalPurchases: number
  totalWeightKg: number
  totalAmount: number
  lastPurchaseDate: string | null
}
