import {
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  SearchX,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { DataTable } from '../../components/common/DataTable'
import type { Column } from '../../components/common/DataTable'
import { EmptyState } from '../../components/common/EmptyState'
import { Modal } from '../../components/common/Modal'
import { PageHeader } from '../../components/common/PageHeader'
import { Pagination } from '../../components/common/Pagination'
import { SearchInput } from '../../components/common/SearchInput'
import { useStore } from '../../hooks/useStore'
import {
  buildCustomerUpdatePayload,
  fetchCustomers,
  mapApiCustomer,
} from '../../services/customerApi'
import type {
  Customer,
  CustomerFormData,
  CustomerSummary,
  PaginationMeta,
  SortOrder,
} from '../../types/customer.types'
import { buildCustomerSummaries } from '../../utils/calculations'
import { formatCurrency, formatWeight } from '../../utils/currency'
import { formatDate } from '../../utils/date'
import { CustomerForm } from './CustomerForm'

const DEFAULT_PAGINATION: PaginationMeta = {
  totalRecords: 0,
  currentPage: 1,
  totalPages: 1,
  limit: 10,
}

interface CustomersLocationState {
  successMessage?: string
}

export function Customers() {
  const {
    customers: storeCustomers,
    sales,
    addCustomer,
    editCustomer,
    removeCustomer,
  } = useStore()
  const location = useLocation()
  const locationState = location.state as CustomersLocationState | null
  const incomingMessage = locationState?.successMessage ?? null

  const [customers, setCustomers] = useState<Customer[]>([])
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [refreshKey, setRefreshKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [dismissedIncomingMessage, setDismissedIncomingMessage] = useState<
    string | null
  >(null)

  const visibleSuccessMessage =
    successMessage ??
    (incomingMessage && incomingMessage !== dismissedIncomingMessage
      ? incomingMessage
      : null)

  // Debounce search input before calling GET /api/customers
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

  // Fetch paginated customer list from backend API
  useEffect(() => {
    const controller = new AbortController()
    let isCurrent = true

    const load = async () => {
      try {
        const response = await fetchCustomers(
          {
            search: debouncedSearch || undefined,
            page: currentPage,
            limit: pageSize,
            sortOrder,
          },
          controller.signal,
        )

        if (!isCurrent) return
        setCustomers(response.data.map(mapApiCustomer))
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
            : 'Failed to load customers. Please try again.'
        setCustomers([])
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
  }, [debouncedSearch, currentPage, pageSize, sortOrder, refreshKey])

  const customerSummaries = useMemo(
    () => buildCustomerSummaries(customers, sales),
    [customers, sales],
  )

  const existingPhones = useMemo(
    () => storeCustomers.map((customer) => customer.phone),
    [storeCustomers],
  )

  const editExistingPhones = useMemo(
    () =>
      storeCustomers
        .filter((customer) => customer.id !== editingCustomer?.id)
        .map((customer) => customer.phone),
    [storeCustomers, editingCustomer],
  )

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    if (value.trim() === '' && debouncedSearch !== '') {
      setIsLoading(true)
      setDebouncedSearch('')
      setCurrentPage(1)
    }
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

  const handleToggleSortOrder = () => {
    setIsLoading(true)
    setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))
    setCurrentPage(1)
  }

  const handleRetry = () => {
    setIsLoading(true)
    setFetchError(null)
    setRefreshKey((prev) => prev + 1)
  }

  const handleAddCustomer = async (data: CustomerFormData): Promise<void> => {
    const created = await addCustomer(data)
    setIsAddModalOpen(false)
    setSearchQuery('')
    setDebouncedSearch('')
    setIsLoading(true)
    setCurrentPage(1)
    setSortOrder('desc')
    setRefreshKey((prev) => prev + 1)
    setSuccessMessage(`Customer "${created.name}" created successfully.`)
  }

  const handleEditCustomer = async (data: CustomerFormData): Promise<void> => {
    if (!editingCustomer) return

    const payload = buildCustomerUpdatePayload(editingCustomer, data)
    if (Object.keys(payload).length === 0) {
      setEditingCustomer(null)
      return
    }

    const updated = await editCustomer(editingCustomer.id, payload)
    setCustomers((prev) =>
      prev.map((customer) =>
        customer.id === updated.id ? updated : customer,
      ),
    )
    setEditingCustomer(null)
    setSuccessMessage(`Customer "${updated.name}" updated successfully.`)
  }

  const handleConfirmDelete = async () => {
    if (!deletingCustomer) return

    setIsDeleting(true)
    setDeleteError(null)

    try {
      await removeCustomer(deletingCustomer.id)
      const deletedName = deletingCustomer.name
      setDeletingCustomer(null)
      setIsLoading(true)
      if (customers.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1)
      }
      setRefreshKey((prev) => prev + 1)
      setSuccessMessage(`Customer "${deletedName}" deleted successfully.`)
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to delete customer. Please try again.'
      setDeleteError(message)
    } finally {
      setIsDeleting(false)
    }
  }

  const columns: Column<CustomerSummary>[] = [
    {
      key: 'name',
      header: 'Customer Name',
      render: (customer) => (
        <div className="min-w-[160px]">
          <Link
            to={`/customers/${customer.id}`}
            className="font-medium text-charcoal transition-colors hover:text-forest hover:underline"
          >
            {customer.name}
          </Link>
          {customer.notes ? (
            <p className="mt-0.5 max-w-[220px] truncate text-xs text-muted">
              {customer.notes}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-muted">
              Added {formatDate(customer.createdAt)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone Number',
      cellClassName: 'whitespace-nowrap text-muted',
      render: (customer) => customer.phone,
    },
    {
      key: 'totalPurchases',
      header: 'Total Purchases',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums',
      render: (customer) => (
        <span className="inline-flex min-w-7 items-center justify-center rounded-md bg-cream px-2 py-0.5 text-xs font-medium text-charcoal">
          {customer.totalPurchases}
        </span>
      ),
    },
    {
      key: 'totalWeightKg',
      header: 'Total Weight (KG)',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums',
      render: (customer) => formatWeight(customer.totalWeightKg),
    },
    {
      key: 'totalAmount',
      header: 'Total Amount (₹)',
      align: 'right',
      cellClassName: 'whitespace-nowrap font-medium tabular-nums text-charcoal',
      render: (customer) => formatCurrency(customer.totalAmount),
    },
    {
      key: 'lastPurchaseDate',
      header: 'Last Purchase Date',
      cellClassName: 'whitespace-nowrap text-muted',
      render: (customer) => formatDate(customer.lastPurchaseDate),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cellClassName: 'whitespace-nowrap',
      render: (customer) => (
        <div className="inline-flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setEditingCustomer(customer)}
            aria-label={`Edit ${customer.name}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-warm bg-surface px-2.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:border-forest/30 hover:bg-cream hover:text-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </button>
          <Link
            to={`/customers/${customer.id}`}
            aria-label={`View details for ${customer.name}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-warm bg-surface px-2.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:border-forest/30 hover:bg-cream hover:text-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            View
          </Link>
          <button
            type="button"
            onClick={() => {
              setDeleteError(null)
              setDeletingCustomer(customer)
            }}
            aria-label={`Delete ${customer.name}`}
            className="inline-flex items-center justify-center rounded-lg border border-border-warm bg-surface p-1.5 text-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ]

  const isSearching = debouncedSearch.length > 0

  return (
    <section className="space-y-6">
      <PageHeader
        title="Customers"
        description="Manage your wood buyers and track their purchase summaries."
        action={
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-forest-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Customer
          </button>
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
              setDismissedIncomingMessage(incomingMessage)
            }}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-forest/70 transition-colors hover:bg-forest/10 hover:text-forest"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border-warm bg-surface shadow-xs">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border-warm px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <SearchInput
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search by name or phone number..."
            ariaLabel="Search customers by name or phone number"
            className="sm:max-w-sm"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleToggleSortOrder}
              aria-label={`Sort customers by date created (${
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
                ? 'Loading customers...'
                : fetchError
                  ? 'Unable to load'
                  : `${pagination.totalRecords} ${
                      pagination.totalRecords === 1 ? 'customer' : 'customers'
                    }${isSearching ? ' found' : ' total'}`}
            </p>
          </div>
        </div>

        {/* Error state */}
        {fetchError && !isLoading ? (
          <EmptyState
            icon={AlertCircle}
            title="Could not load customers"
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
            data={customerSummaries}
            getRowKey={(customer) => customer.id}
            isLoading={isLoading}
            loadingRows={Math.min(pageSize, 8)}
            caption="Customers list"
            emptyState={
              isSearching ? (
                <EmptyState
                  icon={SearchX}
                  title="No matching customers"
                  description={`We couldn't find any customers matching "${debouncedSearch}". Try searching by a different name or phone number.`}
                  action={
                    <button
                      type="button"
                      onClick={() => handleSearchChange('')}
                      className="inline-flex items-center justify-center rounded-lg border border-border-warm bg-surface px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-cream"
                    >
                      Clear search
                    </button>
                  }
                />
              ) : (
                <EmptyState
                  icon={Users}
                  title="No customers yet"
                  description="Add your first wood buyer to start recording sales and tracking purchase totals."
                  action={
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(true)}
                      className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-dark"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Add Customer
                    </button>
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
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Customer"
        description="Enter the buyer's details to create a new customer record."
      >
        <CustomerForm
          onSubmit={handleAddCustomer}
          onCancel={() => setIsAddModalOpen(false)}
          existingPhones={existingPhones}
        />
      </Modal>

      <Modal
        isOpen={editingCustomer !== null}
        onClose={() => setEditingCustomer(null)}
        title="Edit Customer"
        description="Update the buyer's contact details or notes."
      >
        {editingCustomer && (
          <CustomerForm
            key={editingCustomer.id}
            initialValues={{
              name: editingCustomer.name,
              phone: editingCustomer.phone,
              notes: editingCustomer.notes ?? '',
            }}
            onSubmit={handleEditCustomer}
            onCancel={() => setEditingCustomer(null)}
            existingPhones={editExistingPhones}
            submitLabel="Save Changes"
          />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={deletingCustomer !== null}
        title="Delete customer?"
        description={
          deletingCustomer
            ? `This will permanently delete "${deletingCustomer.name}". This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeletingCustomer(null)
          setDeleteError(null)
        }}
      />
    </section>
  )
}
