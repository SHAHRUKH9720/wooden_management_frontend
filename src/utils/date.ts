const displayDateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

/**
 * Formats an ISO date string (YYYY-MM-DD or full ISO timestamp) safely.
 * Date-only strings are parsed in local time to prevent UTC day shifts.
 */
export function formatDate(isoDate: string | null): string {
  if (!isoDate) return '—'

  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const [year, month, day] = isoDate.split('-').map(Number)
    return displayDateFormatter.format(new Date(year, month - 1, day))
  }

  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) {
    return isoDate
  }

  return displayDateFormatter.format(parsed)
}

export function getTodayIsoDate(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
