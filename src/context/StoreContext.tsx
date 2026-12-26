import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  createCustomer,
  deleteCustomer,
  fetchCustomers,
  mapApiCustomer,
  updateCustomer,
} from '../services/customerApi'
import {
  createSale,
  dateInputToIso,
  deleteSale,
  fetchSales,
  mapApiSale,
  updateSale,
} from '../services/saleApi'
import type {
  CreateCustomerPayload,
  Customer,
  CustomerFormData,
  UpdateCustomerPayload,
} from '../types/customer.types'
import type {
  CreateSalePayload,
  NewSaleFormData,
  Sale,
  UpdateSalePayload,
} from '../types/sale.types'
import { calculateSaleTotal } from '../utils/calculations'
import { StoreContext } from './store-context'
import type { StoreContextValue } from './store-context'

interface StoreProviderProps {
  children: ReactNode
}

export function StoreProvider({ children }: StoreProviderProps) {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [sales, setSales] = useState<Sale[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)

  useEffect(() => {
    const controller = new AbortController()

    Promise.allSettled([
      fetchCustomers({ page: 1, limit: 100, sortOrder: 'desc' }, controller.signal),
      fetchSales({ page: 1, limit: 100, sortOrder: 'desc' }, controller.signal),
    ])
      .then(([customersResult, salesResult]) => {
        if (controller.signal.aborted) return

        if (customersResult.status === 'fulfilled') {
          setCustomers(customersResult.value.data.map(mapApiCustomer))
        } else {
          setCustomers([])
        }

        if (salesResult.status === 'fulfilled') {
          setSales(salesResult.value.data.map(mapApiSale))
        } else {
          setSales([])
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [])

  const addCustomer = useCallback(
    async (data: CustomerFormData): Promise<Customer> => {
      const payload: CreateCustomerPayload = {
        name: data.name.trim(),
        phone: data.phone.trim(),
      }

      const trimmedNotes = data.notes?.trim()
      if (trimmedNotes) {
        payload.notes = trimmedNotes
      }

      const response = await createCustomer(payload)
      const newCustomer = mapApiCustomer(response.data)

      setCustomers((prev) => [newCustomer, ...prev])
      return newCustomer
    },
    [],
  )

  const editCustomer = useCallback(
    async (id: string, payload: UpdateCustomerPayload): Promise<Customer> => {
      const response = await updateCustomer(id, payload)
      const updatedCustomer = mapApiCustomer(response.data)

      setCustomers((prev) =>
        prev.map((customer) =>
          customer.id === updatedCustomer.id ? updatedCustomer : customer,
        ),
      )
      return updatedCustomer
    },
    [],
  )

  const removeCustomer = useCallback(async (id: string): Promise<void> => {
    await deleteCustomer(id)
    setCustomers((prev) => prev.filter((customer) => customer.id !== id))
  }, [])

  const addSale = useCallback(
    async (data: NewSaleFormData): Promise<Sale> => {
      const computedAmount = calculateSaleTotal(data.quantityKg, data.ratePerKg)
      const saleDateIso = dateInputToIso(data.saleDate)
      const isDue = data.paymentMethod === 'due'
      const paymentDateIso = isDue ? undefined : dateInputToIso(data.paymentDate)
      const trimmedNotes = data.notes?.trim()

      // For "due", send only { paymentMethod: "due" } so backend sets amount: 0 and paymentDate: null.
      // For paid methods, send amount = quantity * pricePerKg (never send totalAmount).
      const payload: CreateSalePayload = {
        customer: data.customerId,
        quantity: data.quantityKg,
        pricePerKg: data.ratePerKg,
        payment: isDue
          ? { paymentMethod: 'due' }
          : {
              amount: computedAmount,
              paymentMethod: data.paymentMethod,
              ...(paymentDateIso ? { paymentDate: paymentDateIso } : {}),
            },
        ...(saleDateIso ? { saleDate: saleDateIso } : {}),
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      }

      const response = await createSale(payload)
      const newSale = mapApiSale(response.data)

      setSales((prev) => [newSale, ...prev])
      return newSale
    },
    [],
  )

  const editSale = useCallback(
    async (id: string, payload: UpdateSalePayload): Promise<Sale> => {
      const response = await updateSale(id, payload)
      const updatedSale = mapApiSale(response.data)

      setSales((prev) =>
        prev.map((sale) => (sale.id === updatedSale.id ? updatedSale : sale)),
      )
      return updatedSale
    },
    [],
  )

  const removeSale = useCallback(async (id: string): Promise<void> => {
    await deleteSale(id)
    setSales((prev) => prev.filter((sale) => sale.id !== id))
  }, [])

  const value = useMemo<StoreContextValue>(
    () => ({
      customers,
      sales,
      isLoading,
      addCustomer,
      editCustomer,
      removeCustomer,
      addSale,
      editSale,
      removeSale,
    }),
    [
      customers,
      sales,
      isLoading,
      addCustomer,
      editCustomer,
      removeCustomer,
      addSale,
      editSale,
      removeSale,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
