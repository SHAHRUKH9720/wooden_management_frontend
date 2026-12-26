import type { ApiResponse } from '../types/customer.types'
import type { DashboardStats } from '../types/dashboard.types'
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

export async function fetchDashboardStats(
  signal?: AbortSignal,
): Promise<ApiResponse<DashboardStats>> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}/api/dashboard/stats`, {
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

  let body: ApiResponse<DashboardStats> | ApiErrorPayload | null = null
  try {
    body = (await response.json()) as
      | ApiResponse<DashboardStats>
      | ApiErrorPayload
  } catch {
    body = null
  }

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        body as ApiErrorPayload | null,
        `Failed to load dashboard statistics (HTTP ${response.status}).`,
      ),
    )
  }

  if (!body || !('success' in body) || !body.success || !body.data) {
    throw new Error(
      extractErrorMessage(
        body as ApiErrorPayload | null,
        'Unexpected response from server while loading dashboard statistics.',
      ),
    )
  }

  return body
}
