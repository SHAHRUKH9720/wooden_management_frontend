import type {
  ApiCustomer,
  ApiResponse,
  CreateCustomerPayload,
  Customer,
  CustomerFormData,
  CustomerListParams,
  CustomerListResponse,
  UpdateCustomerPayload,
} from '../types/customer.types'

// const DEFAULT_API_BASE_URL = 'http://localhost:5000'
const DEFAULT_API_BASE_URL =  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';


export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '')

interface ApiErrorPayload {
  message?: string
  error?: string
}

export function mapApiCustomer(apiCustomer: ApiCustomer): Customer {
  return {
    id: apiCustomer._id,
    name: apiCustomer.name,
    phone: apiCustomer.phone,
    address: apiCustomer.address,
    notes: apiCustomer.notes,
    createdAt: apiCustomer.createdAt,
    updatedAt: apiCustomer.updatedAt,
  }
}

export function buildCustomerUpdatePayload(
  original: Customer,
  next: CustomerFormData,
): UpdateCustomerPayload {
  const payload: UpdateCustomerPayload = {}
  const trimmedName = next.name.trim()
  const trimmedPhone = next.phone.trim()
  const trimmedNotes = (next.notes ?? '').trim()
  const originalNotes = (original.notes ?? '').trim()

  if (trimmedName !== original.name) {
    payload.name = trimmedName
  }
  if (trimmedPhone !== original.phone) {
    payload.phone = trimmedPhone
  }
  if (trimmedNotes !== originalNotes) {
    payload.notes = trimmedNotes
  }

  return payload
}

function extractErrorMessage(
  body: ApiErrorPayload | null,
  fallback: string,
): string {
  if (body?.message) return body.message
  if (body?.error) return body.error
  return fallback
}

export async function fetchCustomers(
  params: CustomerListParams = {},
  signal?: AbortSignal,
): Promise<CustomerListResponse> {
  const query = new URLSearchParams()

  const trimmedSearch = params.search?.trim()
  if (trimmedSearch) {
    query.set('search', trimmedSearch)
  }

  const page = params.page ?? 1
  query.set('page', String(Math.max(1, page)))

  const limit = Math.min(100, Math.max(1, params.limit ?? 10))
  query.set('limit', String(limit))

  const sortOrder = params.sortOrder ?? 'desc'
  query.set('sortOrder', sortOrder)

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/api/customers?${query.toString()}`, {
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

  let body: CustomerListResponse | ApiErrorPayload | null = null
  try {
    body = (await response.json()) as CustomerListResponse | ApiErrorPayload
  } catch {
    body = null
  }

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        body as ApiErrorPayload | null,
        `Failed to load customers (HTTP ${response.status}).`,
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
        'Unexpected response from server while loading customers.',
      ),
    )
  }

  return body
}

export async function fetchCustomerById(
  id: string,
  signal?: AbortSignal,
): Promise<ApiResponse<ApiCustomer>> {
  let response: Response

  try {
    response = await fetch(
      `${API_BASE_URL}/api/customers/${encodeURIComponent(id)}`,
      {
        method: 'GET',
        signal,
      },
    )
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new Error(
      `Unable to reach the server at ${API_BASE_URL}. Please make sure the backend is running.`,
    )
  }

  let body: ApiResponse<ApiCustomer> | ApiErrorPayload | null = null
  try {
    body = (await response.json()) as ApiResponse<ApiCustomer> | ApiErrorPayload
  } catch {
    body = null
  }

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        body as ApiErrorPayload | null,
        response.status === 404
          ? 'Customer not found.'
          : `Failed to fetch customer (HTTP ${response.status}).`,
      ),
    )
  }

  if (!body || !('success' in body) || !body.success || !body.data) {
    throw new Error(
      extractErrorMessage(
        body as ApiErrorPayload | null,
        'Unexpected response from server while fetching customer.',
      ),
    )
  }

  return body
}

export async function createCustomer(
  payload: CreateCustomerPayload,
): Promise<ApiResponse<ApiCustomer>> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}/api/customers`, {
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

  let body: ApiResponse<ApiCustomer> | ApiErrorPayload | null = null
  try {
    body = (await response.json()) as ApiResponse<ApiCustomer> | ApiErrorPayload
  } catch {
    body = null
  }

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        body as ApiErrorPayload | null,
        `Failed to create customer (HTTP ${response.status}).`,
      ),
    )
  }

  if (!body || !('success' in body) || !body.success || !body.data) {
    throw new Error(
      extractErrorMessage(
        body as ApiErrorPayload | null,
        'Unexpected response from server while creating customer.',
      ),
    )
  }

  return body
}

export async function updateCustomer(
  id: string,
  payload: UpdateCustomerPayload,
): Promise<ApiResponse<ApiCustomer>> {
  if (Object.keys(payload).length === 0) {
    throw new Error('Provide at least one field to update.')
  }

  let response: Response

  try {
    response = await fetch(
      `${API_BASE_URL}/api/customers/${encodeURIComponent(id)}`,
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

  let body: ApiResponse<ApiCustomer> | ApiErrorPayload | null = null
  try {
    body = (await response.json()) as ApiResponse<ApiCustomer> | ApiErrorPayload
  } catch {
    body = null
  }

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        body as ApiErrorPayload | null,
        response.status === 404
          ? 'Customer not found.'
          : `Failed to update customer (HTTP ${response.status}).`,
      ),
    )
  }

  if (!body || !('success' in body) || !body.success || !body.data) {
    throw new Error(
      extractErrorMessage(
        body as ApiErrorPayload | null,
        'Unexpected response from server while updating customer.',
      ),
    )
  }

  return body
}

export async function deleteCustomer(
  id: string,
): Promise<{ success: boolean; message: string }> {
  let response: Response

  try {
    response = await fetch(
      `${API_BASE_URL}/api/customers/${encodeURIComponent(id)}`,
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
    return { success: true, message: 'Customer deleted successfully' }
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
          ? 'Customer not found.'
          : `Failed to delete customer (HTTP ${response.status}).`,
      ),
    )
  }

  if (body && body.success === false) {
    throw new Error(
      extractErrorMessage(body, 'Failed to delete customer.'),
    )
  }

  return {
    success: true,
    message: body?.message ?? 'Customer deleted successfully',
  }
}
