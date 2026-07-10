import type { LucideIcon } from 'lucide-react'
import clsx from 'clsx'

interface StatCardProps {
  label: string
  value: string | number
  icon?: LucideIcon
  tone?: 'blue' | 'green' | 'amber' | 'purple' | 'slate'
  trend?: { value: string; positive?: boolean }
}

const TONE_ICON_CLASSES: Record<NonNullable<StatCardProps['tone']>, string> = {
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  green: 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
  purple: 'bg-purple-50 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
}

export function StatCard({ label, value, icon: Icon, tone = 'blue', trend }: StatCardProps) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-soft ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">{value}</p>
          {trend && (
            <p
              className={clsx(
                'mt-1 text-xs font-medium',
                trend.positive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400',
              )}
            >
              {trend.value}
            </p>
          )}
        </div>
        {Icon && (
          <div className={clsx('rounded-lg p-2.5', TONE_ICON_CLASSES[tone])}>
            <Icon size={20} />
          </div>
        )}
      </div>
    </div>
  )
}
