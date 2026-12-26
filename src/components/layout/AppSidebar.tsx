import {
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  ReceiptIndianRupee,
  Trees,
  Users,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

interface NavItem {
  label: string
  to: string
  icon: typeof LayoutDashboard
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Customers', to: '/customers', icon: Users },
  { label: 'Sales', to: '/sales', icon: ReceiptIndianRupee },
]

interface AppSidebarProps {
  isCollapsed: boolean
  isMobileOpen: boolean
  onToggleCollapse: () => void
  onCloseMobile: () => void
}

export function AppSidebar({
  isCollapsed,
  isMobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: AppSidebarProps) {
  return (
    <>
      {/* Mobile backdrop overlay */}
      <div
        className={`fixed inset-0 z-30 bg-black/45 backdrop-blur-[1px] transition-opacity duration-200 lg:hidden ${
          isMobileOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        aria-label="Sidebar navigation"
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-forest text-white shadow-lg transition-all duration-200 ease-in-out lg:static lg:z-auto lg:translate-x-0 lg:shadow-none ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'w-64 lg:w-20' : 'w-64'}`}
      >
        {/* Brand header */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-white/10 ${
            isCollapsed ? 'justify-between px-5 lg:justify-center lg:px-0' : 'justify-between px-5'
          }`}
        >
          <NavLink
            to="/dashboard"
            onClick={onCloseMobile}
            className="flex items-center gap-3 overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-oak rounded-lg"
            title="WoodStock"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-oak/20 text-oak ring-1 ring-oak/30">
              <Trees className="h-5 w-5" aria-hidden="true" />
            </span>
            <div
              className={`min-w-0 transition-opacity duration-150 ${
                isCollapsed ? 'lg:hidden' : 'block'
              }`}
            >
              <span className="block truncate text-base font-semibold tracking-tight text-white">
                WoodStock
              </span>
              <span className="block truncate text-[11px] font-medium text-white/60">
                Sales Manager
              </span>
            </div>
          </NavLink>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-oak lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation links */}
        <nav aria-label="Main menu" className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          {!isCollapsed && (
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/45 lg:block">
              Menu
            </p>
          )}

          {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onCloseMobile}
              title={isCollapsed ? label : undefined}
              className={({ isActive }) =>
                `group relative flex items-center rounded-lg text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-oak ${
                  isCollapsed
                    ? 'gap-3 px-3 py-2.5 lg:justify-center lg:px-0'
                    : 'gap-3 px-3 py-2.5'
                } ${
                  isActive
                    ? 'bg-forest-light text-white shadow-xs'
                    : 'text-white/75 hover:bg-white/8 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      className="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-oak"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={`h-5 w-5 shrink-0 transition-colors ${
                      isActive
                        ? 'text-oak'
                        : 'text-white/70 group-hover:text-white'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`truncate ${isCollapsed ? 'lg:hidden' : 'block'}`}
                  >
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Desktop collapse control */}
        <div className="hidden shrink-0 border-t border-white/10 p-3 lg:block">
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`flex w-full items-center rounded-lg px-3 py-2 text-xs font-medium text-white/70 transition-colors hover:bg-white/8 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-oak ${
              isCollapsed ? 'justify-center px-0' : 'justify-between'
            }`}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {!isCollapsed && <span>Collapse sidebar</span>}
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>
    </>
  )
}
