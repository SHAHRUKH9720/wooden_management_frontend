import { calculateSaleTotal } from '../utils/calculations'
import type { ApiResponse, Customer } from '../types/customer.types'
import type {
  ApiSale,
  CreateSalePayload,
  DueSaleListParams,
  NewSaleFormData,
  Sale,
  SaleListParams,
  SaleListResponse,
  UpdateSalePayload,
} from '../types/sale.types'
import { API_BASE_URL } from './customerApi'

interface ApiErrorPayload {
  message?: string
  error?: string
}

function extractErrorMessage(
  body: ApiErrorPayload | null,
  fallback: string,
): string {
  if (body?.message) return body.message
  if (body?.error) return body.error
  return fallback
}

export function extractPopulatedCustomer(apiSale: ApiSale): Customer | undefined {
  if (typeof apiSale.customer === 'string') {
    return undefined
  }

  return {
    id: apiSale.customer._id,
    name: apiSale.customer.name,
    phone: apiSale.customer.phone,
    address: apiSale.customer.address,
    notes: apiSale.customer.notes,
    createdAt: apiSale.customer.createdAt ?? '',
    updatedAt: apiSale.customer.updatedAt,
  }
}

function toDateKey(isoDate?: string | null): string {
  if (!isoDate) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return ''
  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function dateInputToIso(dateInput?: string): string | undefined {
  const trimmed = dateInput?.trim()
  if (!trimmed) return undefined

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [year, month, day] = trimmed.split('-').map(Number)
    const now = new Date()
    return new Date(
      year,
      month - 1,
      day,
      now.getHours(),
      now.getMinutes(),
      now.getSeconds(),
    ).toISOString()
  }

  const parsed = new Date(trimmed)
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString()
}

export function buildSaleUpdatePayload(
  original: Sale,
  next: NewSaleFormData,
): UpdateSalePayload {
  const payload: UpdateSalePayload = {}

  if (next.customerId !== original.customerId) {
    payload.customer = next.customerId
  }

  const quantityChanged = next.quantityKg !== original.quantityKg
  const rateChanged = next.ratePerKg !== original.ratePerKg
  if (quantityChanged) {
    payload.quantity = next.quantityKg
  }
  if (rateChanged) {
    payload.pricePerKg = next.ratePerKg
  }

  const nextSaleDateKey = next.saleDate?.trim() ?? ''
  const originalSaleDateKey = toDateKey(original.saleDate)
  if (nextSaleDateKey && nextSaleDateKey !== originalSaleDateKey) {
    const saleDateIso = dateInputToIso(nextSaleDateKey)
    if (saleDateIso) {
      payload.saleDate = saleDateIso
    }
  }

  const paymentMethodChanged = next.paymentMethod !== original.paymentMethod
  const nextPaymentDateKey = next.paymentDate?.trim() ?? ''
  const originalPaymentDateKey = toDateKey(original.paymentDate)
  const paymentDateChanged =
    nextPaymentDateKey !== '' && nextPaymentDateKey !== originalPaymentDateKey

  // Handle "due" vs paid methods accurately for the backend API contract.
  if (next.paymentMethod === 'due') {
    if (paymentMethodChanged) {
      payload.payment = { paymentMethod: 'due' }
    }
  } else if (
    quantityChanged ||
    rateChanged ||
    paymentMethodChanged ||
    paymentDateChanged
  ) {
    const paymentDateIso = paymentDateChanged
      ? dateInputToIso(nextPaymentDateKey)
      : undefined
    const convertingFromDue = original.paymentMethod === 'due'

    payload.payment =
      convertingFromDue && !quantityChanged && !rateChanged && !paymentDateChanged
        ? { paymentMethod: next.paymentMethod }
        : {
          amount: calculateSaleTotal(next.quantityKg, next.ratePerKg),
          paymentMethod: next.paymentMethod,
          ...(paymentDateIso ? { paymentDate: paymentDateIso } : {}),
        }
  }

  const trimmedNotes = (next.notes ?? '').trim()
  const originalNotes = (original.notes ?? '').trim()
  if (trimmedNotes !== originalNotes) {
    payload.notes = trimmedNotes
  }

  return payload
}

export function mapApiSale(apiSale: ApiSale): Sale {
  const customerId =
    typeof apiSale.customer === 'string'
      ? apiSale.customer
      : apiSale.customer._id

  return {
    id: apiSale._id,
    customerId,
    saleDate: apiSale.saleDate,
    quantityKg: apiSale.quantity,
    ratePerKg: apiSale.pricePerKg,
    totalAmount: apiSale.totalAmount,
    paymentAmount: apiSale.payment?.amount,
    paymentMethod: apiSale.payment?.paymentMethod,
    paymentDate: apiSale.payment?.paymentDate ?? null,
    notes: apiSale.notes,
    createdAt: apiSale.createdAt,
    updatedAt: apiSale.updatedAt,
  }
}

  function buildSaleListQuery(params: SaleListParams): URLSearchParams {
    const query = new URLSearchParams()

    const trimmedSearch = params.search?.trim()
    if (trimmedSearch) {
      query.set('search', trimmedSearch)
    }

    if (params.customer) {
      query.set('customer', params.customer)
    }

    if (params.paymentMethod) {
      query.set('paymentMethod', params.paymentMethod)
    }

    if (params.startDate) {
      query.set('startDate', params.startDate)
    }

    if (params.endDate) {
      query.set('endDate', params.endDate)
    }

    const page = params.page ?? 1
    query.set('page', String(Math.max(1, page)))

    const limit = Math.min(100, Math.max(1, params.limit ?? 10))
    query.set('limit', String(limit))

    const sortOrder = params.sortOrder ?? 'desc'
    query.set('sortOrder', sortOrder)

    return query
  }

  async function fetchSaleListEndpoint(
    endpoint: '/api/sales' | '/api/sales/due',
    params: SaleListParams,
    label: string,
    signal?: AbortSignal,
  ): Promise<SaleListResponse> {
    const query = buildSaleListQuery(params)

    let response: Response
    try {
        response = await fetch(`${API_BASE_URL}${endpoint}?${query.toString()}`, {
          method: 'GET',
          signal,
        })
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          throw error
        }
        throw new Error(
          `Unable to reach the server at ${API_BASE_URL}. Please make sure the backend is running.`,
        )
      }

      let body: SaleListResponse | ApiErrorPayload | null = null
      try {
        body = (await response.json()) as SaleListResponse | ApiErrorPayload
      } catch {
        body = null
      }

      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            body as ApiErrorPayload | null,
            `Failed to load ${label} (HTTP ${response.status}).`,
          ),
        )
      }

      if (
        !body ||
        !('success' in body) ||
        !body.success ||
        !Array.isArray(body.data) ||
        !body.pagination
      ) {
        throw new Error(
          extractErrorMessage(
            body as ApiErrorPayload | null,
            `Unexpected response from server while loading ${label}.`,
          ),
        )
      }

      return body
    }

export async function fetchSales(
      params: SaleListParams = {},
      signal?: AbortSignal,
    ): Promise<SaleListResponse> {
      return fetchSaleListEndpoint('/api/sales', params, 'sales', signal)
    }

    export async function fetchDueSales(
      params: DueSaleListParams = {},
      signal?: AbortSignal,
    ): Promise<SaleListResponse> {
      return fetchSaleListEndpoint('/api/sales/due', params, 'due sales', signal)
    }

    export async function createSale(
      payload: CreateSalePayload,
    ): Promise<ApiResponse<ApiSale>> {
      let response: Response

      try {
        response = await fetch(`${API_BASE_URL}/api/sales`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        })
      } catch {
        throw new Error(
          `Unable to reach the server at ${API_BASE_URL}. Please make sure the backend is running.`,
        )
      }

      let body: ApiResponse<ApiSale> | ApiErrorPayload | null = null
      try {
        body = (await response.json()) as ApiResponse<ApiSale> | ApiErrorPayload
      } catch {
        body = null
      }

      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            body as ApiErrorPayload | null,
            `Failed to create sale (HTTP ${response.status}).`,
          ),
        )
      }

      if (!body || !('success' in body) || !body.success || !body.data) {
        throw new Error(
          extractErrorMessage(
            body as ApiErrorPayload | null,
            'Unexpected response from server while creating sale.',
          ),
        )
      }

      return body
    }

    export async function updateSale(
      id: string,
      payload: UpdateSalePayload,
    ): Promise<ApiResponse<ApiSale>> {
      if (Object.keys(payload).length === 0) {
        throw new Error('Provide at least one field to update.')
      }

      let response: Response

      try {
        response = await fetch(
          `${API_BASE_URL}/api/sales/${encodeURIComponent(id)}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          },
        )
      } catch {
        throw new Error(
          `Unable to reach the server at ${API_BASE_URL}. Please make sure the backend is running.`,
        )
      }

      let body: ApiResponse<ApiSale> | ApiErrorPayload | null = null
      try {
        body = (await response.json()) as ApiResponse<ApiSale> | ApiErrorPayload
      } catch {
        body = null
      }

      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            body as ApiErrorPayload | null,
            response.status === 404
              ? 'Sale not found.'
              : `Failed to update sale (HTTP ${response.status}).`,
          ),
        )
      }

      if (!body || !('success' in body) || !body.success || !body.data) {
        throw new Error(
          extractErrorMessage(
            body as ApiErrorPayload | null,
            'Unexpected response from server while updating sale.',
          ),
        )
      }

      return body
    }

    export async function deleteSale(
      id: string,
    ): Promise<{ success: boolean; message: string }> {
      let response: Response

      try {
        response = await fetch(
          `${API_BASE_URL}/api/sales/${encodeURIComponent(id)}`,
          {
            method: 'DELETE',
          },
        )
      } catch {
        throw new Error(
          `Unable to reach the server at ${API_BASE_URL}. Please make sure the backend is running.`,
        )
      }

      if (response.status === 204) {
        return { success: true, message: 'Sale deleted successfully' }
      }

      let body: { success?: boolean; message?: string; error?: string } | null =
        null
      try {
        body = (await response.json()) as {
          success?: boolean
          message?: string
          error?: string
        }
      } catch {
        body = null
      }

      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            body,
            response.status === 404
              ? 'Sale not found.'
              : `Failed to delete sale (HTTP ${response.status}).`,
          ),
        )
      }

      if (body && body.success === false) {
        throw new Error(extractErrorMessage(body, 'Failed to delete sale.'))
      }

      return {
        success: true,
        message: body?.message ?? 'Sale deleted successfully',
      }
    }
