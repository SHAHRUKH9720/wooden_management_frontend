import { ArrowLeft, Trees } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border-warm bg-surface p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-forest text-oak">
          <Trees className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-wood">
          404 Error
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-charcoal">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-forest px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-forest-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
      </div>
    </main>
  )
}
