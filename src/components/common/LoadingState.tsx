interface LoadingStateProps {
  rows?: number
  columns?: number
  label?: string
}

export function LoadingState({
  rows = 5,
  columns = 6,
  label = 'Loading data...',
}: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" className="w-full p-4 sm:p-5">
      <span className="sr-only">{label}</span>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            className="grid gap-4 border-b border-border-warm/60 pb-3 last:border-b-0 last:pb-0"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: columns }).map((__, colIndex) => (
              <div
                key={colIndex}
                className={`h-4 animate-pulse rounded bg-cream-dark ${
                  colIndex === 0 ? 'w-3/4' : 'w-2/3'
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
