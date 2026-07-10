import type { ReactNode } from 'react'
import clsx from 'clsx'

export type BadgeTone = 'green' | 'blue' | 'amber' | 'purple' | 'gray' | 'red'

const TONE_CLASSES: Record<BadgeTone, string> = {
  green: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  gray: 'bg-slate-100 text-slate-700 dark:bg-slate-700/50 dark:text-slate-300',
  red: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
}

const DOT_CLASSES: Record<BadgeTone, string> = {
  green: 'bg-green-500',
  blue: 'bg-blue-500',
  amber: 'bg-amber-500',
  purple: 'bg-purple-500',
  gray: 'bg-slate-400',
  red: 'bg-red-500',
}

interface BadgeProps {
  tone: BadgeTone
  children: ReactNode
  className?: string
}

export function Badge({ tone, children, className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[tone],
        className,
      )}
    >
      <span className={clsx('h-1.5 w-1.5 rounded-full', DOT_CLASSES[tone])} />
      {children}
    </span>
  )
}

const BED_STATUS_TONE: Record<string, BadgeTone> = {
  Available: 'green',
  Occupied: 'blue',
  Reserved: 'amber',
  Cleaning: 'purple',
  Maintenance: 'gray',
}

const ADMISSION_STATUS_TONE: Record<string, BadgeTone> = {
  Waiting: 'amber',
  Admitted: 'blue',
  Discharged: 'green',
}

const TRANSFER_STATUS_TONE: Record<string, BadgeTone> = {
  Pending: 'amber',
  Approved: 'blue',
  Rejected: 'red',
  Completed: 'green',
}

function humanize(value: string) {
  return value
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export function BedStatusBadge({ status }: { status: string }) {
  return <Badge tone={BED_STATUS_TONE[status] ?? 'gray'}>{humanize(status)}</Badge>
}

export function AdmissionStatusBadge({ status }: { status: string }) {
  return <Badge tone={ADMISSION_STATUS_TONE[status] ?? 'gray'}>{humanize(status)}</Badge>
}

export function TransferStatusBadge({ status }: { status: string }) {
  return <Badge tone={TRANSFER_STATUS_TONE[status] ?? 'gray'}>{humanize(status)}</Badge>
}
