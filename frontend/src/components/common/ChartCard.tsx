import type { ReactNode } from 'react'
import clsx from 'clsx'

interface ChartCardProps {
  title: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
  height?: number
  className?: string
}

export function ChartCard({ title, subtitle, action, children, height = 280, className }: ChartCardProps) {
  return (
    <div
      className={clsx(
        'rounded-xl bg-white p-5 shadow-soft ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700',
        className,
      )}
    >
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
          {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div style={{ height }}>{children}</div>
    </div>
  )
}
