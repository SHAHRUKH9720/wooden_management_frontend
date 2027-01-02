import {
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  ReceiptIndianRupee,
  RefreshCw,
  RotateCcw,
  SearchX,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { DataTable } from '../../components/common/DataTable'
import type { Column } from '../../components/common/DataTable'
import { EmptyState } from '../../components/common/EmptyState'
import { Modal } from '../../components/common/Modal'
import { PageHeader } from '../../components/common/PageHeader'
import { Pagination } from '../../components/common/Pagination'
import { SearchInput } from '../../components/common/SearchInput'
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  getPaymentBadgeClassName,
} from '../../constants/payment'
import { useStore } from '../../hooks/useStore'
import {
  buildSaleUpdatePayload,
  extractPopulatedCustomer,
  fetchSales,
  mapApiSale,
} from '../../services/saleApi'
import type {
  Customer,
  PaginationMeta,
  SortOrder,
} from '../../types/customer.types'
import type {
  NewSaleFormData,
  PaidPaymentMethod,
  PaymentMethod,
  Sale,
  SaleListResponse,
} from '../../types/sale.types'
import { formatCurrency, formatWeight } from '../../utils/currency'
import { formatDate } from '../../utils/date'
import { MarkAsPaidModal } from './MarkAsPaidModal'
import { SaleDetails } from './SaleDetails'
import { SaleEditForm } from './SaleEditForm'

interface SaleRow {
  sale: Sale
  customer: Customer | undefined
  customerName: string
  customerPhone: string
}

interface SalesLocationState {
  successMessage?: string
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

function extractTotalAmount(response: SaleListResponse): number | null {
  const candidates = [
    response.totalAmount,
    response.summary?.totalAmount,
    response.pagination?.totalAmount,
  ]
  const found = candidates.find(
    (value): value is number =>
      typeof value === 'number' && Number.isFinite(value),
  )
  return found ?? null
}

export function Sales() {
  const { customers: storeCustomers, editSale, removeSale } = useStore()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const locationState = location.state as SalesLocationState | null
  const incomingMessage = locationState?.successMessage ?? null

  const customerFilter = searchParams.get('customer') ?? ''

  const [rows, setRows] = useState<SaleRow[]>([])
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION)
  const [totalAmount, setTotalAmount] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [refreshKey, setRefreshKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [dismissedMessage, setDismissedMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [selectedRow, setSelectedRow] = useState<SaleRow | null>(null)
  const [editingRow, setEditingRow] = useState<SaleRow | null>(null)
  const [payingRow, setPayingRow] = useState<SaleRow | null>(null)
  const [deletingRow, setDeletingRow] = useState<SaleRow | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const visibleSuccessMessage =
    successMessage ??
    (incomingMessage && incomingMessage !== dismissedMessage
      ? incomingMessage
      : null)

  // Debounce search input before calling GET /api/sales
  useEffect(() => {
    const trimmed = searchQuery.trim()
    if (trimmed === debouncedSearch) {
      return
    }

    const timer = window.setTimeout(() => {
      setIsLoading(true)
      setDebouncedSearch(trimmed)
      setCurrentPage(1)
    }, 300)

    return () => window.clearTimeout(timer)
  }, [searchQuery, debouncedSearch])

  // Fetch paginated sales from backend API
  useEffect(() => {
    const controller = new AbortController()
    let isCurrent = true

    const load = async () => {
      try {
        const response = await fetchSales(
          {
            search: debouncedSearch || undefined,
            customer: customerFilter || undefined,
            paymentMethod: paymentMethod || undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            page: currentPage,
            limit: pageSize,
            sortOrder,
          },
          controller.signal,
        )

        if (!isCurrent) return

        const mappedRows: SaleRow[] = response.data.map((apiSale) => {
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
        setTotalAmount(extractTotalAmount(response))
        setFetchError(null)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return
        }
        if (!isCurrent) return
        const message =
          error instanceof Error
            ? error.message
            : 'Failed to load sales. Please try again.'
        setRows([])
        setPagination({ ...DEFAULT_PAGINATION, limit: pageSize })
        setTotalAmount(null)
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
    customerFilter,
    paymentMethod,
    startDate,
    endDate,
    currentPage,
    pageSize,
    sortOrder,
    refreshKey,
  ])

  const hasActiveFilters = useMemo(
    () =>
      Boolean(
        debouncedSearch ||
          customerFilter ||
          paymentMethod ||
          startDate ||
          endDate,
      ),
    [debouncedSearch, customerFilter, paymentMethod, startDate, endDate],
  )

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    if (value.trim() === '' && debouncedSearch !== '') {
      setIsLoading(true)
      setDebouncedSearch('')
      setCurrentPage(1)
    }
  }

  const handlePaymentMethodChange = (value: string) => {
    const next = value as PaymentMethod | ''
    if (next === paymentMethod) return
    setIsLoading(true)
    setPaymentMethod(next)
    setCurrentPage(1)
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
    setPaymentMethod('')
    setStartDate('')
    setEndDate('')
    setCurrentPage(1)
    if (customerFilter) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('customer')
      setSearchParams(nextParams, { replace: true })
    }
  }

  const handleRetry = () => {
    setIsLoading(true)
    setFetchError(null)
    setRefreshKey((prev) => prev + 1)
  }

  const handleEditSale = async (data: NewSaleFormData): Promise<void> => {
    if (!editingRow) return

    const payload = buildSaleUpdatePayload(editingRow.sale, data)
    if (Object.keys(payload).length === 0) {
      setEditingRow(null)
      return
    }

    const updated = await editSale(editingRow.sale.id, payload)
    setEditingRow(null)
    setIsLoading(true)
    setRefreshKey((prev) => prev + 1)
    setSuccessMessage(
      `Sale ${formatSaleId(updated.id)} updated (${formatCurrency(updated.totalAmount)}).`,
    )
  }

  const handleMarkAsPaid = async (method: PaidPaymentMethod): Promise<void> => {
    if (!payingRow) return

    const updated = await editSale(payingRow.sale.id, {
      payment: { paymentMethod: method },
    })
    const paidId = formatSaleId(updated.id)
    setPayingRow(null)
    setIsLoading(true)
    setRefreshKey((prev) => prev + 1)
    setSuccessMessage(
      `Sale ${paidId} marked as paid via ${PAYMENT_METHOD_LABELS[method]} (${formatCurrency(updated.totalAmount)}).`,
    )
  }

  const handleConfirmDelete = async () => {
    if (!deletingRow) return

    setIsDeleting(true)
    setDeleteError(null)

    try {
      await removeSale(deletingRow.sale.id)
      const deletedId = formatSaleId(deletingRow.sale.id)
      setDeletingRow(null)
      setIsLoading(true)
      if (rows.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1)
      }
      setRefreshKey((prev) => prev + 1)
      setSuccessMessage(`Sale ${deletedId} deleted successfully.`)
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to delete sale. Please try again.'
      setDeleteError(message)
    } finally {
      setIsDeleting(false)
    }
  }

  const columns: Column<SaleRow>[] = [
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
      key: 'paymentMethod',
      header: 'Payment',
      cellClassName: 'whitespace-nowrap',
      render: ({ sale }) =>
        sale.paymentMethod ? (
          <div className="space-y-0.5">
            <span
              className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${getPaymentBadgeClassName(sale.paymentMethod)}`}
            >
              {PAYMENT_METHOD_LABELS[sale.paymentMethod]}
            </span>
            {sale.paymentMethod === 'due' && (
              <p className="text-[11px] text-amber-700">Pending</p>
            )}
          </div>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'totalAmount',
      header: 'Total Amount (₹)',
      align: 'right',
      cellClassName: 'whitespace-nowrap font-medium tabular-nums text-charcoal',
      render: ({ sale }) => (
        <div>
          <p>{formatCurrency(sale.totalAmount)}</p>
          {sale.paymentMethod === 'due' && (
            <p className="text-[11px] font-normal text-amber-700">
              Paid: {formatCurrency(sale.paymentAmount ?? 0)}
            </p>
          )}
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
          {row.sale.paymentMethod === 'due' && (
            <button
              type="button"
              onClick={() => setPayingRow(row)}
              aria-label={`Mark sale ${row.sale.id} as paid`}
              className="inline-flex items-center gap-1 rounded-lg border border-forest/25 bg-forest/8 px-2.5 py-1.5 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Mark Paid
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditingRow(row)}
            aria-label={`Edit sale ${row.sale.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-warm bg-surface px-2.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:border-forest/30 hover:bg-cream hover:text-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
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
          <button
            type="button"
            onClick={() => {
              setDeleteError(null)
              setDeletingRow(row)
            }}
            aria-label={`Delete sale ${row.sale.id}`}
            className="inline-flex items-center justify-center rounded-lg border border-border-warm bg-surface p-1.5 text-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <section className="space-y-6">
      <PageHeader
        title="Sales"
        description="Track wood sales transactions, weight sold, and total amounts."
        action={
          <Link
            to="/sales/new"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-forest-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Sale
          </Link>
        }
      />

      {visibleSuccessMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-forest/20 bg-forest/8 px-4 py-3 text-sm text-forest"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{visibleSuccessMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSuccessMessage(null)
              setDismissedMessage(incomingMessage)
            }}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-forest/70 transition-colors hover:bg-forest/10 hover:text-forest"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border-warm bg-surface shadow-xs">
        {/* Search & Filters toolbar */}
        <div className="space-y-3 border-b border-border-warm px-4 py-4 sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search by customer name or phone..."
              ariaLabel="Search sales by customer name or phone"
              className="sm:max-w-sm"
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleToggleSortOrder}
                aria-label={`Sort sales by date (${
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
                <span>
                  {sortOrder === 'desc' ? 'Newest first' : 'Oldest first'}
                </span>
              </button>

              <p className="text-xs font-medium text-muted">
                {isLoading ? (
                  'Loading sales...'
                ) : fetchError ? (
                  'Unable to load'
                ) : (
                  <>
                    {`${pagination.totalRecords} ${
                      pagination.totalRecords === 1 ? 'sale' : 'sales'
                    }${hasActiveFilters ? ' found' : ' total'}`}
                    {totalAmount !== null && (
                      <>
                        <span
                          className="mx-1.5 text-border-warm"
                          aria-hidden="true"
                        >
                          ·
                        </span>
                        <span className="font-semibold tabular-nums text-forest">
                          {formatCurrency(totalAmount)}
                        </span>
                      </>
                    )}
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Filter row */}
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-muted">
              <span>Payment Method</span>
              <select
                autoComplete="off"
                value={paymentMethod}
                onChange={(event) =>
                  handlePaymentMethodChange(event.target.value)
                }
                aria-label="Filter by payment method"
                className="h-9 rounded-lg border border-border-warm bg-surface px-3 text-xs font-medium text-charcoal transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15"
              >
                <option value="">All methods</option>
                {PAYMENT_METHODS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-muted">
              <span>From Date</span>
              <input
                type="date"
                autoComplete="off"
                value={startDate}
                max={endDate || undefined}
                onChange={(event) => handleStartDateChange(event.target.value)}
                aria-label="Filter from date"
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
                aria-label="Filter to date"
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

        {/* Error state */}
        {fetchError && !isLoading ? (
          <EmptyState
            icon={AlertCircle}
            title="Could not load sales"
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
            loadingRows={Math.min(pageSize, 8)}
            caption="Sales records"
            emptyState={
              hasActiveFilters ? (
                <EmptyState
                  icon={SearchX}
                  title="No matching sales"
                  description="No sales matched your current search or filter criteria. Try adjusting or clearing your filters."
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
                  icon={ReceiptIndianRupee}
                  title="No sales recorded yet"
                  description="Create your first wood sale to start tracking quantities sold and revenue."
                  action={
                    <Link
                      to="/sales/new"
                      className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-dark"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      New Sale
                    </Link>
                  }
                />
              )
            }
          />
        )}

        {/* Server-side Pagination */}
        {!isLoading && !fetchError && pagination.totalRecords > 0 && (
          <Pagination
            currentPage={pagination.currentPage}
            pageSize={pagination.limit}
            totalItems={pagination.totalRecords}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
      </div>

      <Modal
        isOpen={selectedRow !== null}
        onClose={() => setSelectedRow(null)}
        title={selectedRow ? `Sale ${formatSaleId(selectedRow.sale.id)}` : 'Sale Details'}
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
            onMarkAsPaid={
              selectedRow.sale.paymentMethod === 'due'
                ? () => {
                    const target = selectedRow
                    setSelectedRow(null)
                    setPayingRow(target)
                  }
                : undefined
            }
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

      <Modal
        isOpen={editingRow !== null}
        onClose={() => setEditingRow(null)}
        title={editingRow ? `Edit Sale ${formatSaleId(editingRow.sale.id)}` : 'Edit Sale'}
        description="Update quantity, rate, payment details, date, or notes."
      >
        {editingRow && (
          <SaleEditForm
            key={editingRow.sale.id}
            sale={editingRow.sale}
            customers={storeCustomers}
            fallbackCustomer={editingRow.customer}
            onSubmit={handleEditSale}
            onCancel={() => setEditingRow(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={deletingRow !== null}
        title="Delete sale?"
        description={
          deletingRow
            ? `This will permanently delete sale ${formatSaleId(deletingRow.sale.id)} for "${deletingRow.customerName}" (${formatCurrency(deletingRow.sale.totalAmount)}). This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeletingRow(null)
          setDeleteError(null)
        }}
      />
    </section>
  )
}
