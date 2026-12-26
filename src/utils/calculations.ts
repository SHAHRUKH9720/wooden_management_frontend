import type { Customer, CustomerSummary } from '../types/customer.types'
import type { Sale } from '../types/sale.types'

export function calculateSaleTotal(quantityKg: number, ratePerKg: number): number {
  return Math.round(quantityKg * ratePerKg * 100) / 100
}

export function calculateCustomerSummary(
  customer: Customer,
  sales: Sale[],
): CustomerSummary {
  const customerSales = sales.filter((sale) => sale.customerId === customer.id)

  let totalWeightKg = 0
  let totalAmount = 0
  let lastPurchaseDate: string | null = null

  for (const sale of customerSales) {
    totalWeightKg += sale.quantityKg
    totalAmount += sale.totalAmount
    if (!lastPurchaseDate || sale.saleDate > lastPurchaseDate) {
      lastPurchaseDate = sale.saleDate
    }
  }

  return {
    ...customer,
    totalPurchases: customerSales.length,
    totalWeightKg: Math.round(totalWeightKg * 100) / 100,
    totalAmount: Math.round(totalAmount * 100) / 100,
    lastPurchaseDate,
  }
}

export function buildCustomerSummaries(
  customers: Customer[],
  sales: Sale[],
): CustomerSummary[] {
  return customers.map((customer) => calculateCustomerSummary(customer, sales))
}

export function getNextCustomerId(customers: Customer[]): string {
  const maxNumber = customers.reduce((max, customer) => {
    const match = customer.id.match(/(\d+)$/)
    const parsed = match ? Number(match[1]) : 0
    return parsed > max ? parsed : max
  }, 0)

  return `CUST-${String(maxNumber + 1).padStart(3, '0')}`
}

export function getNextSaleId(sales: Sale[]): string {
  const maxNumber = sales.reduce((max, sale) => {
    const match = sale.id.match(/(\d+)$/)
    const parsed = match ? Number(match[1]) : 0
    return parsed > max ? parsed : max
  }, 0)

  return `SAL-${String(maxNumber + 1).padStart(4, '0')}`
}

export function normalizePhone(value: string): string {
  return value.replace(/\D/g, '')
}
