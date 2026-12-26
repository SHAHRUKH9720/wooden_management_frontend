import { createContext } from 'react'
import type {
  Customer,
  CustomerFormData,
  UpdateCustomerPayload,
} from '../types/customer.types'
import type {
  NewSaleFormData,
  Sale,
  UpdateSalePayload,
} from '../types/sale.types'

export interface StoreContextValue {
  customers: Customer[]
  sales: Sale[]
  isLoading: boolean
  addCustomer: (data: CustomerFormData) => Promise<Customer>
  editCustomer: (id: string, payload: UpdateCustomerPayload) => Promise<Customer>
  removeCustomer: (id: string) => Promise<void>
  addSale: (data: NewSaleFormData) => Promise<Sale>
  editSale: (id: string, payload: UpdateSalePayload) => Promise<Sale>
  removeSale: (id: string) => Promise<void>
}

export const StoreContext = createContext<StoreContextValue | undefined>(
  undefined,
)
