import { CalendarDays, ChevronRight, Menu, PanelLeft } from 'lucide-react'
import { Fragment, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface BreadcrumbItem {
  label: string
  to?: string
}

interface PageMeta {
  title: string
  breadcrumbs: BreadcrumbItem[]
}

function getPageMeta(pathname: string): PageMeta {
  if (pathname === '/dashboard' || pathname === '/') {
    return {
      title: 'Dashboard',
      breadcrumbs: [{ label: 'Dashboard' }],
    }
  }

  if (pathname === '/customers') {
    return {
      title: 'Customers',
      breadcrumbs: [{ label: 'Customers' }],
    }
  }

  if (pathname.startsWith('/customers/')) {
    return {
      title: 'Customer Details',
      breadcrumbs: [
        { label: 'Customers', to: '/customers' },
        { label: 'Customer Details' },
      ],
    }
  }

  if (pathname === '/sales/new') {
    return {
      title: 'New Sale',
      breadcrumbs: [
        { label: 'Sales', to: '/sales' },
        { label: 'New Sale' },
      ],
    }
  }

  if (pathname === '/sales') {
    return {
      title: 'Sales',
      breadcrumbs: [{ label: 'Sales' }],
    }
  }

  return {
    title: 'WoodStock',
    breadcrumbs: [{ label: 'Overview' }],
  }
}

function formatCurrentDate(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

interface AppNavbarProps {
  isSidebarCollapsed: boolean
  onToggleDesktopSidebar: () => void
  onOpenMobileSidebar: () => void
}

export function AppNavbar({
  isSidebarCollapsed,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
}: AppNavbarProps) {
  const { pathname } = useLocation()
  const { title, breadcrumbs } = getPageMeta(pathname)
  const [formattedDate] = useState(() => formatCurrentDate(new Date()))

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border-warm bg-surface px-4 sm:px-6 lg:px-8">
      {/* Left: Toggle & Breadcrumb/Title */}
      <div className="flex min-w-0 items-center gap-3">
        {/* Mobile menu button */}
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-warm bg-surface text-charcoal transition-colors hover:bg-cream focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Desktop sidebar toggle button */}
        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-warm bg-surface text-muted transition-colors hover:bg-cream hover:text-charcoal focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30 lg:inline-flex"
          aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!isSidebarCollapsed}
          title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <PanelLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          {breadcrumbs.length > 1 ? (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
              {breadcrumbs.map((item, index) => {
                const isLast = index === breadcrumbs.length - 1
                return (
                  <Fragment key={item.label}>
                    {index > 0 && (
                      <ChevronRight
                        className="h-3.5 w-3.5 shrink-0 text-muted/70"
                        aria-hidden="true"
                      />
                    )}
                    {item.to && !isLast ? (
                      <Link
                        to={item.to}
                        className="truncate font-medium text-muted transition-colors hover:text-forest"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <span
                        className="truncate font-semibold text-charcoal"
                        aria-current={isLast ? 'page' : undefined}
                      >
                        {item.label}
                      </span>
                    )}
                  </Fragment>
                )
              })}
            </nav>
          ) : (
            <span className="block truncate text-base font-semibold tracking-tight text-charcoal">
              {title}
            </span>
          )}
        </div>
      </div>

      {/* Right: Date & User Profile */}
      <div className="flex shrink-0 items-center gap-3 sm:gap-4">
        <div className="hidden items-center gap-2 rounded-lg border border-border-warm bg-cream/60 px-3 py-1.5 text-xs font-medium text-muted sm:flex">
          <CalendarDays className="h-3.5 w-3.5 text-wood" aria-hidden="true" />
          <span>{formattedDate}</span>
        </div>

        <div className="hidden h-6 w-px bg-border-warm sm:block" aria-hidden="true" />

        <div className="flex items-center gap-2.5">
          <div className="hidden text-right md:block">
            <p className="text-sm font-medium leading-tight text-charcoal">
              Business Owner
            </p>
            <p className="text-[11px] leading-tight text-muted">
              WoodStock Admin
            </p>
          </div>
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-semibold text-oak ring-2 ring-oak/25"
            aria-label="Business Owner profile avatar"
          >
            BO
          </div>
        </div>
      </div>
    </header>
  )
}
