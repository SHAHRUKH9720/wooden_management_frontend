import {
  AlertCircle,
  Clock,
  IndianRupee,
  Plus,
  ReceiptIndianRupee,
  RefreshCw,
  Scale,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../../components/common/EmptyState'
import { PageHeader } from '../../components/common/PageHeader'
import { StatCard } from '../../components/common/StatCard'
import { fetchDashboardStats } from '../../services/dashboardApi'
import type { DashboardStats } from '../../types/dashboard.types'
import { formatCurrency, formatNumber, formatWeight } from '../../utils/currency'
import { DueSalesSection } from './DueSalesSection'

interface DashboardFetchState {
  stats: DashboardStats | null
  error: string | null
  loadedKey: number | null
}

export function Dashboard() {
  const [refreshKey, setRefreshKey] = useState(0)
  const [showDueSales, setShowDueSales] = useState(false)
  const dueSalesSectionRef = useRef<HTMLDivElement | null>(null)
  const [fetchState, setFetchState] = useState<DashboardFetchState>({
    stats: null,
    error: null,
    loadedKey: null,
  })

  useEffect(() => {
    const controller = new AbortController()
    let isCurrent = true

    const load = async () => {
      try {
        const response = await fetchDashboardStats(controller.signal)
        if (!isCurrent || controller.signal.aborted) return
        setFetchState({
          stats: response.data,
          error: null,
          loadedKey: refreshKey,
        })
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return
        }
        if (!isCurrent) return
        const message =
          error instanceof Error
            ? error.message
            : 'Failed to load dashboard statistics.'
        setFetchState({
          stats: null,
          error: message,
          loadedKey: refreshKey,
        })
      }
    }

    void load()

    return () => {
      isCurrent = false
      controller.abort()
    }
  }, [refreshKey])

  const isLoading = fetchState.loadedKey !== refreshKey
  const { stats, error } = fetchState

  const handleToggleDueSales = () => {
    setShowDueSales((prev) => {
      const next = !prev
      if (next) {
        window.setTimeout(() => {
          dueSalesSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          })
        }, 50)
      }
      return next
    })
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Live summary of your customers, wood weight sold, revenue, and collections."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setRefreshKey((prev) => prev + 1)}
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border-warm bg-surface px-3.5 py-2.5 text-sm font-medium text-charcoal transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
            >
              <RefreshCw
                className={`h-4 w-4 text-wood ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>

            <Link
              to="/sales/new"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-forest-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Sale
            </Link>
          </div>
        }
      />

      {/* Loading skeleton */}
      {isLoading && (
        <div role="status" aria-live="polite">
          <span className="sr-only">Loading dashboard statistics...</span>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 7 }).map((_, index) => (
              <div
                key={index}
                className="h-28 animate-pulse rounded-xl border border-border-warm bg-surface shadow-xs"
              />
            ))}
          </div>
        </div>
      )}

      {/* Error state */}
      {!isLoading && error && (
        <div className="rounded-xl border border-border-warm bg-surface shadow-xs">
          <EmptyState
            icon={AlertCircle}
            title="Could not load dashboard"
            description={error}
            action={
              <button
                type="button"
                onClick={() => setRefreshKey((prev) => prev + 1)}
                className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-dark"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </button>
            }
          />
        </div>
      )}

      {/* Loaded dashboard */}
      {!isLoading && !error && stats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <StatCard
            title="Total Customers"
            value={formatNumber(stats.totalCustomers)}
            subtitle="Registered buyers"
            icon={Users}
            iconClassName="bg-cream text-forest"
          />
          <StatCard
            title="Total Sales"
            value={formatNumber(stats.totalSales)}
            subtitle="All recorded bills"
            icon={ShoppingBag}
            iconClassName="bg-cream text-wood"
          />
          <StatCard
            title="Total Weight Sold"
            value={formatWeight(stats.totalWoodSoldKg)}
            subtitle="All-time wood quantity"
            icon={Scale}
            iconClassName="bg-oak-light/55 text-wood"
          />
          <StatCard
            title="Total Revenue"
            value={formatCurrency(stats.totalSalesRevenue)}
            subtitle="All sales (paid + due)"
            icon={IndianRupee}
            iconClassName="bg-forest/10 text-forest"
          />
          <StatCard
            title="Amount Collected"
            value={formatCurrency(stats.totalAmountCollected)}
            subtitle="Collected only (excl. due)"
            icon={Wallet}
            iconClassName="bg-forest/10 text-forest"
          />
          <StatCard
            title="Total Due Amount"
            value={formatCurrency(stats.totalDueAmount ?? 0)}
            subtitle={
              (stats.totalDueAmount ?? 0) > 0
                ? 'Pending unpaid bills'
                : 'All bills collected'
            }
            icon={Clock}
            iconClassName={
              (stats.totalDueAmount ?? 0) > 0
                ? 'bg-amber-100 text-amber-800'
                : 'bg-cream text-muted'
            }
          />
          <StatCard
            title="Due Sales Count"
            value={formatNumber(stats.dueSalesCount ?? 0)}
            subtitle={
              showDueSales
                ? 'Showing due sales below'
                : (stats.dueSalesCount ?? 0) > 0
                  ? 'Click to view unpaid bills'
                  : 'No due sales'
            }
            icon={ReceiptIndianRupee}
            iconClassName={
              (stats.dueSalesCount ?? 0) > 0
                ? 'bg-amber-100 text-amber-800'
                : 'bg-cream text-muted'
            }
            onClick={handleToggleDueSales}
            isActive={showDueSales}
          />
        </div>
      )}

      {showDueSales && (
        <div ref={dueSalesSectionRef} className="scroll-mt-6">
          <DueSalesSection
            refreshTrigger={refreshKey}
            onClose={() => setShowDueSales(false)}
            onSaleUpdated={() => setRefreshKey((prev) => prev + 1)}
          />
        </div>
      )}
    </section>
  )
}
