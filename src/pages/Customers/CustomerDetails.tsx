import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  IndianRupee,
  MapPin,
  Pencil,
  Phone,
  Plus,
  ReceiptIndianRupee,
  RefreshCw,
  Scale,
  SearchX,
  ShoppingBag,
  Trash2,
  UserX,
  Wallet,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { DataTable } from '../../components/common/DataTable'
import type { Column } from '../../components/common/DataTable'
import { EmptyState } from '../../components/common/EmptyState'
import { Modal } from '../../components/common/Modal'
import { Pagination } from '../../components/common/Pagination'
import { SearchInput } from '../../components/common/SearchInput'
import { StatCard } from '../../components/common/StatCard'
import {
  PAYMENT_METHOD_LABELS,
  getPaymentBadgeClassName,
} from '../../constants/payment'
import { useStore } from '../../hooks/useStore'
import {
  buildCustomerUpdatePayload,
  fetchCustomerById,
  mapApiCustomer,
} from '../../services/customerApi'
import { buildSaleUpdatePayload } from '../../services/saleApi'
import type {
  Customer,
  CustomerFormData,
  CustomerPurchaseHistoryItem,
  CustomerPurchaseSummary,
} from '../../types/customer.types'
import type {
  NewSaleFormData,
  PaidPaymentMethod,
  Sale,
} from '../../types/sale.types'
import { calculateCustomerSummary } from '../../utils/calculations'
import { formatCurrency, formatWeight } from '../../utils/currency'
import { formatDate } from '../../utils/date'
import { MarkAsPaidModal } from '../Sales/MarkAsPaidModal'
import { SaleDetails } from '../Sales/SaleDetails'
import { SaleEditForm } from '../Sales/SaleEditForm'
import { CustomerForm } from './CustomerForm'

interface CustomerFetchState {
  customer: Customer | null
  purchaseSummary: CustomerPurchaseSummary | null
  purchaseHistory: CustomerPurchaseHistoryItem[] | null
  error: string | null
  isNotFound: boolean
  loadedKey: string | null
}

function formatSaleId(id?: string): string {
  if (!id) return '—'
  return id.length > 10 ? `#${id.slice(-8).toUpperCase()}` : id
}

function mapHistoryItemToSale(
  item: CustomerPurchaseHistoryItem,
  customerId: string,
): Sale {
  return {
    id: item._id ?? item.saleId ?? item.id ?? '',
    customerId,
    saleDate: item.saleDate,
    quantityKg: item.quantity ?? item.quantityKg ?? item.woodQuantityKg ?? 0,
    ratePerKg: item.pricePerKg ?? item.ratePerKg ?? 0,
    totalAmount: item.totalAmount ?? 0,
    paymentMethod: item.paymentMethod ?? item.payment?.paymentMethod,
    paymentAmount: item.paymentAmount ?? item.payment?.amount,
    paymentDate: item.paymentDate ?? item.payment?.paymentDate ?? null,
    notes: item.notes,
  }
}

export function CustomerDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    customers: storeCustomers,
    sales,
    editCustomer,
    removeCustomer,
    editSale,
    removeSale,
  } = useStore()

  const [refreshKey, setRefreshKey] = useState(0)
  const [fetchState, setFetchState] = useState<CustomerFetchState>({
    customer: null,
    purchaseSummary: null,
    purchaseHistory: null,
    error: null,
    isNotFound: false,
    loadedKey: null,
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)
  const [editingSale, setEditingSale] = useState<Sale | null>(null)
  const [payingSale, setPayingSale] = useState<Sale | null>(null)
  const [deletingSale, setDeletingSale] = useState<Sale | null>(null)
  const [isDeletingSale, setIsDeletingSale] = useState(false)
  const [deleteSaleError, setDeleteSaleError] = useState<string | null>(null)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const requestKey = id ? `${id}:${refreshKey}` : null

  useEffect(() => {
    if (!id || !requestKey) return

    const controller = new AbortController()
    let isCurrent = true

    const load = async () => {
      try {
        const response = await fetchCustomerById(id, controller.signal)
        if (!isCurrent) return
        setFetchState({
          customer: mapApiCustomer(response.data),
          purchaseSummary: response.data.purchaseSummary ?? null,
          purchaseHistory: Array.isArray(response.data.purchaseHistory)
            ? response.data.purchaseHistory
            : null,
          error: null,
          isNotFound: false,
          loadedKey: requestKey,
        })
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return
        }
        if (!isCurrent) return
        const message =
          error instanceof Error
            ? error.message
            : 'Failed to load customer details.'
        setFetchState({
          customer: null,
          purchaseSummary: null,
          purchaseHistory: null,
          error: message,
          isNotFound: message.toLowerCase().includes('not found'),
          loadedKey: requestKey,
        })
      }
    }

    void load()

    return () => {
      isCurrent = false
      controller.abort()
    }
  }, [id, requestKey])

  const isLoading = Boolean(requestKey) && fetchState.loadedKey !== requestKey
  const customer = isLoading ? null : fetchState.customer
  const fetchError = isLoading ? null : fetchState.error

  const customerSales = useMemo(() => {
    if (!customer) return []

    const list = fetchState.purchaseHistory
      ? fetchState.purchaseHistory.map((item) =>
          mapHistoryItemToSale(item, customer.id),
        )
      : sales.filter((sale) => sale.customerId === customer.id)

    return [...list].sort((a, b) => {
      if (a.saleDate !== b.saleDate) {
        return b.saleDate.localeCompare(a.saleDate)
      }
      return (b.id ?? '').localeCompare(a.id ?? '')
    })
  }, [customer, fetchState.purchaseHistory, sales])

  const summary = useMemo(() => {
    if (!customer) return null

    const calculated = calculateCustomerSummary(customer, customerSales)
    let fallbackPaid = 0
    let fallbackDue = 0

    for (const sale of customerSales) {
      if (sale.paymentMethod === 'due') {
        const paid = sale.paymentAmount ?? 0
        fallbackPaid += paid
        fallbackDue += Math.max(0, sale.totalAmount - paid)
      } else {
        fallbackPaid += sale.totalAmount
      }
    }

    const apiSummary = fetchState.purchaseSummary
    return {
      totalPurchases: apiSummary?.totalPurchases ?? calculated.totalPurchases,
      totalWeightKg: apiSummary?.totalWeightKg ?? calculated.totalWeightKg,
      totalAmount: apiSummary?.totalAmount ?? calculated.totalAmount,
      totalPaid: apiSummary?.totalPaid ?? Math.round(fallbackPaid * 100) / 100,
      totalDue: apiSummary?.totalDue ?? Math.round(fallbackDue * 100) / 100,
      lastPurchaseDate:
        apiSummary?.lastPurchaseDate !== undefined
          ? apiSummary.lastPurchaseDate
          : calculated.lastPurchaseDate,
    }
  }, [customer, customerSales, fetchState.purchaseSummary])

  const filteredSales = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return customerSales

    return customerSales.filter((sale) => {
      const idMatches = (sale.id ?? '').toLowerCase().includes(query)
      const dateMatches = formatDate(sale.saleDate).toLowerCase().includes(query)
      const isoMatches = (sale.saleDate ?? '').toLowerCase().includes(query)
      const methodMatches = sale.paymentMethod
        ? PAYMENT_METHOD_LABELS[sale.paymentMethod].toLowerCase().includes(query)
        : false
      return idMatches || dateMatches || isoMatches || methodMatches
    })
  }, [customerSales, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)

  const paginatedSales = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * pageSize
    return filteredSales.slice(startIndex, startIndex + pageSize)
  }, [filteredSales, safeCurrentPage, pageSize])

  const editExistingPhones = useMemo(
    () =>
      storeCustomers
        .filter((item) => item.id !== customer?.id)
        .map((item) => item.phone),
    [storeCustomers, customer],
  )

  const handleEditCustomer = async (data: CustomerFormData): Promise<void> => {
    if (!customer) return

    const payload = buildCustomerUpdatePayload(customer, data)
    if (Object.keys(payload).length === 0) {
      setIsEditModalOpen(false)
      return
    }

    const updated = await editCustomer(customer.id, payload)
    setFetchState((prev) => ({
      ...prev,
      customer: updated,
    }))
    setIsEditModalOpen(false)
    setSuccessMessage(`Customer "${updated.name}" updated successfully.`)
  }

  const handleConfirmDelete = async () => {
    if (!customer) return

    setIsDeleting(true)
    setDeleteError(null)

    try {
      await removeCustomer(customer.id)
      navigate('/customers', {
        state: {
          successMessage: `Customer "${customer.name}" deleted successfully.`,
        },
      })
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to delete customer. Please try again.'
      setDeleteError(message)
      setIsDeleting(false)
    }
  }

  const handleEditSale = async (data: NewSaleFormData): Promise<void> => {
    if (!editingSale) return

    const payload = buildSaleUpdatePayload(editingSale, data)
    if (Object.keys(payload).length === 0) {
      setEditingSale(null)
      return
    }

    const updated = await editSale(editingSale.id, payload)
    setEditingSale(null)
    setRefreshKey((prev) => prev + 1)
    setSuccessMessage(
      `Sale updated successfully (${formatCurrency(updated.totalAmount)}).`,
    )
  }

  const handleMarkAsPaid = async (method: PaidPaymentMethod): Promise<void> => {
    if (!payingSale) return

    const updated = await editSale(payingSale.id, {
      payment: { paymentMethod: method },
    })
    setPayingSale(null)
    setRefreshKey((prev) => prev + 1)
    setSuccessMessage(
      `Sale marked as paid via ${PAYMENT_METHOD_LABELS[method]} (${formatCurrency(updated.totalAmount)}).`,
    )
  }

  const handleConfirmDeleteSale = async () => {
    if (!deletingSale) return

    setIsDeletingSale(true)
    setDeleteSaleError(null)

    try {
      await removeSale(deletingSale.id)
      const deletedAmount = formatCurrency(deletingSale.totalAmount)
      setDeletingSale(null)
      setRefreshKey((prev) => prev + 1)
      setSuccessMessage(`Sale (${deletedAmount}) deleted successfully.`)
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to delete sale. Please try again.'
      setDeleteSaleError(message)
    } finally {
      setIsDeletingSale(false)
    }
  }

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize)
    setCurrentPage(1)
  }

  const columns: Column<Sale>[] = [
    {
      key: 'id',
      header: 'Sale ID',
      cellClassName: 'whitespace-nowrap font-mono text-xs font-medium text-wood',
      render: (sale) => (
        <span title={sale.id || undefined}>{formatSaleId(sale.id)}</span>
      ),
    },
    {
      key: 'saleDate',
      header: 'Sale Date',
      cellClassName: 'whitespace-nowrap text-muted',
      render: (sale) => formatDate(sale.saleDate),
    },
    {
      key: 'quantityKg',
      header: 'Wood Quantity (KG)',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums',
      render: (sale) => formatWeight(sale.quantityKg),
    },
    {
      key: 'ratePerKg',
      header: 'Rate per KG (₹)',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums text-muted',
      render: (sale) => formatCurrency(sale.ratePerKg),
    },
    {
      key: 'paymentMethod',
      header: 'Payment Method',
      cellClassName: 'whitespace-nowrap',
      render: (sale) =>
        sale.paymentMethod ? (
          <span
            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${getPaymentBadgeClassName(sale.paymentMethod)}`}
          >
            {PAYMENT_METHOD_LABELS[sale.paymentMethod]}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'totalAmount',
      header: 'Total Amount (₹)',
      align: 'right',
      cellClassName: 'whitespace-nowrap font-medium tabular-nums text-charcoal',
      render: (sale) => (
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
      render: (sale) => (
        <div className="inline-flex items-center justify-end gap-2">
          {sale.paymentMethod === 'due' && (
            <button
              type="button"
              onClick={() => setPayingSale(sale)}
              aria-label={`Mark sale ${sale.id} as paid`}
              className="inline-flex items-center gap-1 rounded-lg border border-forest/25 bg-forest/8 px-2.5 py-1.5 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Mark Paid
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditingSale(sale)}
            aria-label={`Edit sale ${sale.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-warm bg-surface px-2.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:border-forest/30 hover:bg-cream hover:text-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setSelectedSale(sale)}
            aria-label={`View details for sale ${sale.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-warm bg-surface px-2.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:border-forest/30 hover:bg-cream hover:text-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            View
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteSaleError(null)
              setDeletingSale(sale)
            }}
            aria-label={`Delete sale ${sale.id}`}
            className="inline-flex items-center justify-center rounded-lg border border-border-warm bg-surface p-1.5 text-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ]

  const isSearching = searchQuery.trim().length > 0

  return (
    <section className="space-y-6">
      <div className="space-y-3">
        <Link
          to="/customers"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-forest"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Customers
        </Link>
      </div>

      {/* Loading skeleton */}
      {isLoading && (
        <div role="status" aria-live="polite" className="space-y-6">
          <span className="sr-only">Loading customer details...</span>
          <div className="rounded-xl border border-border-warm bg-surface p-6 shadow-xs">
            <div className="h-7 w-56 animate-pulse rounded bg-cream-dark" />
            <div className="mt-4 flex flex-wrap gap-6">
              <div className="h-4 w-40 animate-pulse rounded bg-cream-dark" />
              <div className="h-4 w-44 animate-pulse rounded bg-cream-dark" />
              <div className="h-4 w-52 animate-pulse rounded bg-cream-dark" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-xl border border-border-warm bg-surface shadow-xs"
              />
            ))}
          </div>
        </div>
      )}

      {/* Error / Not Found state */}
      {!isLoading && fetchError && (
        <div className="rounded-xl border border-border-warm bg-surface shadow-xs">
          <EmptyState
            icon={fetchState.isNotFound ? UserX : AlertCircle}
            title={
              fetchState.isNotFound
                ? 'Customer not found'
                : 'Could not load customer'
            }
            description={fetchError}
            action={
              fetchState.isNotFound ? (
                <Link
                  to="/customers"
                  className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-dark"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back to Customers
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setRefreshKey((prev) => prev + 1)}
                  className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-dark"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry
                </button>
              )
            }
          />
        </div>
      )}

      {/* Loaded customer content */}
      {!isLoading && !fetchError && customer && summary && (
        <>
          {successMessage && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-lg border border-forest/20 bg-forest/8 px-4 py-3 text-sm text-forest"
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

          {/* Profile header card */}
          <div className="rounded-xl border border-border-warm bg-surface p-5 shadow-xs sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-semibold tracking-tight text-charcoal">
                    {customer.name}
                  </h1>
                  <span className="rounded-md bg-cream px-2 py-0.5 font-mono text-xs text-muted">
                    {customer.id}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-4 w-4 shrink-0 text-wood" aria-hidden="true" />
                    <span className="text-charcoal">{customer.phone}</span>
                  </span>

                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays
                      className="h-4 w-4 shrink-0 text-wood"
                      aria-hidden="true"
                    />
                    <span>Registered {formatDate(customer.createdAt)}</span>
                  </span>

                  {customer.address && (
                    <span className="inline-flex items-start gap-1.5">
                      <MapPin
                        className="mt-0.5 h-4 w-4 shrink-0 text-wood"
                        aria-hidden="true"
                      />
                      <span>{customer.address}</span>
                    </span>
                  )}
                </div>

                {customer.notes && (
                  <p className="inline-flex items-start gap-2 rounded-lg border border-border-warm bg-cream/55 px-3 py-2 text-sm text-charcoal">
                    <FileText
                      className="mt-0.5 h-4 w-4 shrink-0 text-wood"
                      aria-hidden="true"
                    />
                    <span>{customer.notes}</span>
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border-warm bg-surface px-4 py-2.5 text-sm font-medium text-charcoal transition-colors hover:border-forest/30 hover:bg-cream hover:text-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null)
                    setIsDeleteDialogOpen(true)
                  }}
                  aria-label={`Delete ${customer.name}`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border-warm bg-surface px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete
                </button>
                <Link
                  to={`/sales/new?customerId=${encodeURIComponent(customer.id)}`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-forest-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  New Sale
                </Link>
              </div>
            </div>
          </div>

          {/* Summary stat cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <StatCard
              title="Total Purchases"
              value={summary.totalPurchases}
              subtitle={
                summary.lastPurchaseDate
                  ? `Last on ${formatDate(summary.lastPurchaseDate)}`
                  : 'No purchases yet'
              }
              icon={ShoppingBag}
              iconClassName="bg-cream text-forest"
            />
            <StatCard
              title="Total Weight"
              value={formatWeight(summary.totalWeightKg)}
              subtitle="Combined wood weight"
              icon={Scale}
              iconClassName="bg-oak-light/50 text-wood"
            />
            <StatCard
              title="Total Amount"
              value={formatCurrency(summary.totalAmount)}
              subtitle="All bills (paid + due)"
              icon={IndianRupee}
              iconClassName="bg-cream text-charcoal"
            />
            <StatCard
              title="Total Paid"
              value={formatCurrency(summary.totalPaid)}
              subtitle="Collected amount"
              icon={Wallet}
              iconClassName="bg-forest/10 text-forest"
            />
            <StatCard
              title="Total Due"
              value={formatCurrency(summary.totalDue)}
              subtitle={
                summary.totalDue > 0 ? 'Pending payment' : 'No pending dues'
              }
              icon={Clock}
              iconClassName={
                summary.totalDue > 0
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-cream text-muted'
              }
            />
          </div>

          {/* Purchase History table */}
          <div className="overflow-hidden rounded-xl border border-border-warm bg-surface shadow-xs">
            <div className="flex flex-col gap-3 border-b border-border-warm px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-charcoal">
                  Purchase History
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  All wood sales recorded for {customer.name}.
                </p>
              </div>

              {customerSales.length > 0 && (
                <SearchInput
                  value={searchQuery}
                  onChange={handleSearchChange}
                  placeholder="Search by ID, date, or payment..."
                  ariaLabel="Search purchase history by sale ID, date, or payment method"
                  className="sm:max-w-xs"
                />
              )}
            </div>

            <DataTable
              columns={columns}
              data={paginatedSales}
              getRowKey={(sale) => sale.id || `${sale.saleDate}-${sale.totalAmount}`}
              caption={`Purchase history for ${customer.name}`}
              emptyState={
                isSearching ? (
                  <EmptyState
                    icon={SearchX}
                    title="No matching purchases"
                    description={`We couldn't find any purchases matching "${searchQuery.trim()}".`}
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
                    icon={ReceiptIndianRupee}
                    title="No purchases yet"
                    description={`${customer.name} hasn't made any wood purchases yet. Record their first sale to start tracking history.`}
                    action={
                      <Link
                        to={`/sales/new?customerId=${encodeURIComponent(customer.id)}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-dark"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Record Sale
                      </Link>
                    }
                  />
                )
              }
            />

            {filteredSales.length > 0 && (
              <Pagination
                currentPage={safeCurrentPage}
                pageSize={pageSize}
                totalItems={filteredSales.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={handlePageSizeChange}
              />
            )}
          </div>

          <Modal
            isOpen={selectedSale !== null}
            onClose={() => setSelectedSale(null)}
            title={selectedSale ? `Sale ${selectedSale.id}` : 'Sale Details'}
            description="Complete transaction breakdown and buyer information."
          >
            {selectedSale && (
              <SaleDetails
                sale={selectedSale}
                customer={customer}
                onClose={() => setSelectedSale(null)}
                onMarkAsPaid={
                  selectedSale.paymentMethod === 'due'
                    ? () => {
                        const target = selectedSale
                        setSelectedSale(null)
                        setPayingSale(target)
                      }
                    : undefined
                }
              />
            )}
          </Modal>

          <MarkAsPaidModal
            key={payingSale?.id ?? 'none'}
            isOpen={payingSale !== null}
            saleLabel="Sale"
            customerName={customer.name}
            totalAmount={payingSale?.totalAmount ?? 0}
            onConfirm={handleMarkAsPaid}
            onClose={() => setPayingSale(null)}
          />

          <Modal
            isOpen={editingSale !== null}
            onClose={() => setEditingSale(null)}
            title="Edit Sale"
            description="Update quantity, rate, payment details, date, or notes."
          >
            {editingSale && (
              <SaleEditForm
                key={editingSale.id}
                sale={editingSale}
                customers={storeCustomers}
                fallbackCustomer={customer}
                onSubmit={handleEditSale}
                onCancel={() => setEditingSale(null)}
              />
            )}
          </Modal>

          <Modal
            isOpen={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            title="Edit Customer"
            description="Update the buyer's contact details or notes."
          >
            <CustomerForm
              key={customer.id}
              initialValues={{
                name: customer.name,
                phone: customer.phone,
                notes: customer.notes ?? '',
              }}
              onSubmit={handleEditCustomer}
              onCancel={() => setIsEditModalOpen(false)}
              existingPhones={editExistingPhones}
              submitLabel="Save Changes"
            />
          </Modal>

          <ConfirmDialog
            isOpen={isDeleteDialogOpen}
            title="Delete customer?"
            description={`This will permanently delete "${customer.name}". This action cannot be undone.`}
            confirmLabel="Delete"
            variant="danger"
            isLoading={isDeleting}
            error={deleteError}
            onConfirm={handleConfirmDelete}
            onCancel={() => {
              setIsDeleteDialogOpen(false)
              setDeleteError(null)
            }}
          />

          <ConfirmDialog
            isOpen={deletingSale !== null}
            title="Delete sale?"
            description={
              deletingSale
                ? `This will permanently delete this sale (${formatCurrency(deletingSale.totalAmount)}). This action cannot be undone.`
                : ''
            }
            confirmLabel="Delete"
            variant="danger"
            isLoading={isDeletingSale}
            error={deleteSaleError}
            onConfirm={handleConfirmDeleteSale}
            onCancel={() => {
              setDeletingSale(null)
              setDeleteSaleError(null)
            }}
          />
        </>
      )}
    </section>
  )
}
