import type { ReactNode } from 'react'
import { LoadingState } from './LoadingState'

export interface Column<T> {
  key: string
  header: string
  align?: 'left' | 'right' | 'center'
  headerClassName?: string
  cellClassName?: string
  render: (row: T) => ReactNode
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  getRowKey: (row: T) => string
  isLoading?: boolean
  loadingRows?: number
  emptyState?: ReactNode
  caption?: string
}

const ALIGN_CLASSES: Record<'left' | 'right' | 'center', string> = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
}

export function DataTable<T>({
  columns,
  data,
  getRowKey,
  isLoading = false,
  loadingRows = 5,
  emptyState,
  caption,
}: DataTableProps<T>) {
  if (isLoading) {
    return (
      <LoadingState
        rows={loadingRows}
        columns={Math.max(columns.length, 3)}
        label={caption ? `Loading ${caption.toLowerCase()}...` : 'Loading table...'}
      />
    )
  }

  if (data.length === 0) {
    return <>{emptyState ?? null}</>
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-border-warm bg-cream/65">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted sm:px-5 ${
                  ALIGN_CLASSES[column.align ?? 'left']
                } ${column.headerClassName ?? ''}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-warm/80 bg-surface">
          {data.map((row) => (
            <tr
              key={getRowKey(row)}
              className="transition-colors duration-100 hover:bg-cream/40"
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-4 py-3.5 text-charcoal sm:px-5 ${
                    ALIGN_CLASSES[column.align ?? 'left']
                  } ${column.cellClassName ?? ''}`}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
