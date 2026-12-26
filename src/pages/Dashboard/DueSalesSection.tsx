import {
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  CheckCircle2,
  Clock,
  Eye,
  RefreshCw,
  RotateCcw,
  SearchX,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DataTable } from '../../components/common/DataTable'
import type { Column } from '../../components/common/DataTable'
import { EmptyState } from '../../components/common/EmptyState'
import { Modal } from '../../components/common/Modal'
import { Pagination } from '../../components/common/Pagination'
import { SearchInput } from '../../components/common/SearchInput'
import { PAYMENT_METHOD_LABELS } from '../../constants/payment'
import { useStore } from '../../hooks/useStore'
import {
  extractPopulatedCustomer,
  fetchDueSales,
  mapApiSale,
} from '../../services/saleApi'
import type {
  Customer,
  PaginationMeta,
  SortOrder,
} from '../../types/customer.types'
import type { PaidPaymentMethod, Sale } from '../../types/sale.types'
import { formatCurrency, formatWeight } from '../../utils/currency'
import { formatDate } from '../../utils/date'
import { MarkAsPaidModal } from '../Sales/MarkAsPaidModal'
import { SaleDetails } from '../Sales/SaleDetails'

interface DueSaleRow {
  sale: Sale
  customer: Customer | undefined
  customerName: string
  customerPhone: string
}

interface DueSalesSectionProps {
  customerId?: string
  refreshTrigger?: number
  onClose: () => void
  onSaleUpdated?: () => void
}

const DEFAULT_PAGINATION: PaginationMeta = {
  totalRecords: 0,
  currentPage: 1,
  totalPages: 1,
  limit: 10,
}

function formatSaleId(id: string): string {
  return id.length > 10 ? `#${id.slice(-8).toUpperCase()}` : id
}

export function DueSalesSection({
  customerId,
  refreshTrigger = 0,
  onClose,
  onSaleUpdated,
}: DueSalesSectionProps) {
  const { editSale } = useStore()

  const [rows, setRows] = useState<DueSaleRow[]>([])
  const [pagination, setPagination] =
    useState<PaginationMeta>(DEFAULT_PAGINATION)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [localRefreshKey, setLocalRefreshKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [selectedRow, setSelectedRow] = useState<DueSaleRow | null>(null)
  const [payingRow, setPayingRow] = useState<DueSaleRow | null>(null)

  useEffect(() => {
    const trimmed = searchQuery.trim()
    if (trimmed === debouncedSearch) return

    const timer = window.setTimeout(() => {
      setIsLoading(true)
      setDebouncedSearch(trimmed)
      setCurrentPage(1)
    }, 300)

    return () => window.clearTimeout(timer)
  }, [searchQuery, debouncedSearch])

  useEffect(() => {
    const controller = new AbortController()
    let isCurrent = true

    const load = async () => {
      try {
        const response = await fetchDueSales(
          {
            search: debouncedSearch || undefined,
            customer: customerId || undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            page: currentPage,
            limit: pageSize,
            sortOrder,
          },
          controller.signal,
        )

        if (!isCurrent) return

        const mappedRows: DueSaleRow[] = response.data.map((apiSale) => {
          const sale = mapApiSale(apiSale)
          const customer = extractPopulatedCustomer(apiSale)
          return {
            sale,
            customer,
            customerName: customer?.name ?? 'Unknown Customer',
            customerPhone: customer?.phone ?? '',
          }
        })

        setRows(mappedRows)
        setPagination(response.pagination)
        setFetchError(null)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return
        }
        if (!isCurrent) return
        const message =
          error instanceof Error
            ? error.message
            : 'Failed to load due sales. Please try again.'
        setRows([])
        setPagination({ ...DEFAULT_PAGINATION, limit: pageSize })
        setFetchError(message)
      } finally {
        if (isCurrent) {
          setIsLoading(false)
        }
      }
    }

    void load()

    return () => {
      isCurrent = false
      controller.abort()
    }
  }, [
    debouncedSearch,
    customerId,
    startDate,
    endDate,
    currentPage,
    pageSize,
    sortOrder,
    localRefreshKey,
    refreshTrigger,
  ])

  const hasActiveFilters = useMemo(
    () => Boolean(debouncedSearch || startDate || endDate),
    [debouncedSearch, startDate, endDate],
  )

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    if (value.trim() === '' && debouncedSearch !== '') {
      setIsLoading(true)
      setDebouncedSearch('')
      setCurrentPage(1)
    }
  }

  const handleStartDateChange = (value: string) => {
    if (value === startDate) return
    setIsLoading(true)
    setStartDate(value)
    setCurrentPage(1)
  }

  const handleEndDateChange = (value: string) => {
    if (value === endDate) return
    setIsLoading(true)
    setEndDate(value)
    setCurrentPage(1)
  }

  const handleToggleSortOrder = () => {
    setIsLoading(true)
    setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))
    setCurrentPage(1)
  }

  const handlePageChange = (page: number) => {
    if (page === currentPage) return
    setIsLoading(true)
    setCurrentPage(page)
  }

  const handlePageSizeChange = (nextSize: number) => {
    if (nextSize === pageSize) return
    setIsLoading(true)
    setPageSize(nextSize)
    setCurrentPage(1)
  }

  const handleClearFilters = () => {
    setSearchQuery('')
    if (hasActiveFilters || currentPage !== 1) {
      setIsLoading(true)
    }
    setDebouncedSearch('')
    setStartDate('')
    setEndDate('')
    setCurrentPage(1)
  }

  const handleRetry = () => {
    setIsLoading(true)
    setFetchError(null)
    setLocalRefreshKey((prev) => prev + 1)
  }

  const handleMarkAsPaid = async (method: PaidPaymentMethod): Promise<void> => {
    if (!payingRow) return

    const updated = await editSale(payingRow.sale.id, {
      payment: { paymentMethod: method },
    })
    const paidId = formatSaleId(updated.id)
    setPayingRow(null)
    setIsLoading(true)
    if (rows.length === 1 && currentPage > 1) {
      setCurrentPage((prev) => prev - 1)
    }
    setSuccessMessage(
      `Sale ${paidId} marked as paid via ${PAYMENT_METHOD_LABELS[method]} (${formatCurrency(updated.totalAmount)}).`,
    )
    if (onSaleUpdated) {
      onSaleUpdated()
    } else {
      setLocalRefreshKey((prev) => prev + 1)
    }
  }

  const columns: Column<DueSaleRow>[] = [
    {
      key: 'id',
      header: 'Sale ID',
      cellClassName: 'whitespace-nowrap font-mono text-xs font-medium text-wood',
      render: ({ sale }) => (
        <span title={sale.id}>{formatSaleId(sale.id)}</span>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer Name',
      render: ({ sale, customerName, customerPhone }) => (
        <div className="min-w-[150px]">
          <Link
            to={`/customers/${sale.customerId}`}
            className="font-medium text-charcoal transition-colors hover:text-forest hover:underline"
          >
            {customerName}
          </Link>
          {customerPhone && (
            <p className="mt-0.5 text-xs text-muted">{customerPhone}</p>
          )}
        </div>
      ),
    },
    {
      key: 'saleDate',
      header: 'Sale Date',
      cellClassName: 'whitespace-nowrap text-muted',
      render: ({ sale }) => formatDate(sale.saleDate),
    },
    {
      key: 'quantityKg',
      header: 'Quantity (KG)',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums',
      render: ({ sale }) => formatWeight(sale.quantityKg),
    },
    {
      key: 'ratePerKg',
      header: 'Rate per KG (₹)',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums text-muted',
      render: ({ sale }) => formatCurrency(sale.ratePerKg),
    },
    {
      key: 'totalAmount',
      header: 'Due Amount (₹)',
      align: 'right',
      cellClassName: 'whitespace-nowrap font-medium tabular-nums text-charcoal',
      render: ({ sale }) => (
        <div>
          <p>{formatCurrency(sale.totalAmount)}</p>
          <p className="text-[11px] font-normal text-amber-700">
            Paid: {formatCurrency(sale.paymentAmount ?? 0)}
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setPayingRow(row)}
            aria-label={`Mark sale ${row.sale.id} as paid`}
            className="inline-flex items-center gap-1 rounded-lg border border-forest/25 bg-forest/8 px-2.5 py-1.5 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Mark Paid
          </button>
          <button
            type="button"
            onClick={() => setSelectedRow(row)}
            aria-label={`View details for sale ${row.sale.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-warm bg-surface px-2.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:border-forest/30 hover:bg-cream hover:text-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            View
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="overflow-hidden rounded-xl border border-border-warm bg-surface shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-warm bg-amber-50/50 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <Clock className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-charcoal">Due Sales</h2>
            <p className="text-xs text-muted">
              Unpaid transactions awaiting payment collection.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRetry}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-warm bg-surface px-3 py-1.5 text-xs font-medium text-charcoal transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-wood ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close due sales table"
            className="inline-flex items-center gap-1 rounded-lg border border-border-warm bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-cream hover:text-charcoal focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Close
          </button>
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-lg border border-forest/20 bg-forest/8 px-4 py-2.5 text-sm text-forest sm:mx-5"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-forest/70 transition-colors hover:bg-forest/10 hover:text-forest"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Search & Filters toolbar */}
      <div className="space-y-3 border-b border-border-warm px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search by customer name or phone..."
            ariaLabel="Search due sales by customer name or phone"
            className="sm:max-w-sm"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleToggleSortOrder}
              aria-label={`Sort due sales by date (${
                sortOrder === 'desc' ? 'newest first' : 'oldest first'
              })`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-warm bg-surface px-3 py-1.5 text-xs font-medium text-charcoal transition-colors hover:bg-cream focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
            >
              {sortOrder === 'desc' ? (
                <ArrowDownWideNarrow
                  className="h-3.5 w-3.5 text-wood"
                  aria-hidden="true"
                />
              ) : (
                <ArrowUpNarrowWide
                  className="h-3.5 w-3.5 text-wood"
                  aria-hidden="true"
                />
              )}
              <span>{sortOrder === 'desc' ? 'Newest first' : 'Oldest first'}</span>
            </button>

            <p className="text-xs font-medium text-muted">
              {isLoading
                ? 'Loading due sales...'
                : fetchError
                  ? 'Unable to load'
                  : `${pagination.totalRecords} ${
                      pagination.totalRecords === 1 ? 'due sale' : 'due sales'
                    }${hasActiveFilters ? ' found' : ' total'}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            <span>From Date</span>
            <input
              type="date"
              autoComplete="off"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => handleStartDateChange(event.target.value)}
              aria-label="Filter due sales from date"
              className="h-9 rounded-lg border border-border-warm bg-surface px-3 text-xs font-medium text-charcoal transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            <span>To Date</span>
            <input
              type="date"
              autoComplete="off"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => handleEndDateChange(event.target.value)}
              aria-label="Filter due sales to date"
              className="h-9 rounded-lg border border-border-warm bg-surface px-3 text-xs font-medium text-charcoal transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15"
            />
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-warm bg-cream/60 px-3 text-xs font-medium text-charcoal transition-colors hover:bg-cream focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
            >
              <RotateCcw className="h-3.5 w-3.5 text-wood" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Table / Error / Empty */}
      {fetchError && !isLoading ? (
        <EmptyState
          icon={AlertCircle}
          title="Could not load due sales"
          description={fetchError}
          action={
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-dark"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          getRowKey={(row) => row.sale.id}
          isLoading={isLoading}
          loadingRows={Math.min(pageSize, 5)}
          caption="Due sales records"
          emptyState={
            hasActiveFilters ? (
              <EmptyState
                icon={SearchX}
                title="No matching due sales"
                description="No due sales matched your current search or date filters."
                action={
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="inline-flex items-center justify-center rounded-lg border border-border-warm bg-surface px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-cream"
                  >
                    Clear filters
                  </button>
                }
              />
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="No due sales"
                description="All bills have been collected. There are no pending unpaid transactions right now."
              />
            )
          }
        />
      )}

      {!isLoading && !fetchError && pagination.totalRecords > 0 && (
        <Pagination
          currentPage={pagination.currentPage}
          pageSize={pagination.limit}
          totalItems={pagination.totalRecords}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      )}

      <Modal
        isOpen={selectedRow !== null}
        onClose={() => setSelectedRow(null)}
        title={
          selectedRow ? `Sale ${formatSaleId(selectedRow.sale.id)}` : 'Sale Details'
        }
        description={
          selectedRow
            ? `Full ID: ${selectedRow.sale.id}`
            : 'Complete transaction breakdown and buyer information.'
        }
      >
        {selectedRow && (
          <SaleDetails
            sale={selectedRow.sale}
            customer={selectedRow.customer}
            onClose={() => setSelectedRow(null)}
            onMarkAsPaid={() => {
              const target = selectedRow
              setSelectedRow(null)
              setPayingRow(target)
            }}
          />
        )}
      </Modal>

      <MarkAsPaidModal
        key={payingRow?.sale.id ?? 'none'}
        isOpen={payingRow !== null}
        saleLabel={payingRow ? `Sale ${formatSaleId(payingRow.sale.id)}` : 'Sale'}
        customerName={payingRow?.customerName}
        totalAmount={payingRow?.sale.totalAmount ?? 0}
        onConfirm={handleMarkAsPaid}
        onClose={() => setPayingRow(null)}
      />
    </div>
  )
}
