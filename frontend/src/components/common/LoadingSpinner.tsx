import { Loader2 } from 'lucide-react'
import clsx from 'clsx'

export function LoadingSpinner({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <div className={clsx('flex items-center justify-center', className)}>
      <Loader2 size={size} className="animate-spin text-blue-600 dark:text-blue-400" />
    </div>
  )
}

export function PageSpinner() {
  return (
    <div className="flex h-64 w-full items-center justify-center">
      <LoadingSpinner size={32} />
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse rounded-md bg-slate-200 dark:bg-slate-700', className)} />
}

export function CardSkeleton() {
  return (
    <div className="rounded-xl bg-white p-5 shadow-soft dark:bg-slate-800">
      <Skeleton className="mb-3 h-4 w-24" />
      <Skeleton className="h-8 w-16" />
    </div>
  )
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  )
}
