import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: LucideIcon
  iconClassName?: string
  onClick?: () => void
  isActive?: boolean
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconClassName = 'bg-cream text-forest',
  onClick,
  isActive = false,
}: StatCardProps) {
  const content = (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted">{title}</p>
        <p className="mt-2 truncate text-2xl font-semibold tracking-tight tabular-nums text-charcoal sm:text-3xl">
          {value}
        </p>
        {subtitle && (
          <p className="mt-1.5 text-xs text-muted">{subtitle}</p>
        )}
      </div>
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClassName}`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
    </div>
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={isActive}
        className={`w-full rounded-xl border bg-surface p-5 text-left shadow-xs transition-all hover:border-amber-400 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 ${
          isActive
            ? 'border-amber-500 ring-2 ring-amber-500/20'
            : 'border-border-warm'
        }`}
      >
        {content}
      </button>
    )
  }

  return (
    <div className="rounded-xl border border-border-warm bg-surface p-5 shadow-xs">
      {content}
    </div>
  )
}
