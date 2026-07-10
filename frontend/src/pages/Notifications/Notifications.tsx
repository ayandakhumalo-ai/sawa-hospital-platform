import { Bell, CheckCheck } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { EmptyState } from '@/components/common/EmptyState'
import { TableSkeleton } from '@/components/common/LoadingSpinner'
import { useMarkNotificationRead, useNotifications } from '@/hooks/useNotifications'

export default function Notifications() {
  const { data: notifications, isLoading } = useNotifications()
  const markRead = useMarkNotificationRead()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Notifications</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Recent alerts and system messages.</p>
      </div>

      <div className="rounded-xl bg-white shadow-soft ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700">
        {isLoading ? (
          <TableSkeleton rows={6} cols={1} />
        ) : !notifications || notifications.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications" message="You're all caught up." />
        ) : (
          <ul>
            {notifications.map((n) => (
              <li
                key={n.id}
                className={`flex items-start justify-between gap-4 border-b border-slate-50 px-5 py-4 last:border-0 dark:border-slate-700/50 ${
                  !n.is_read ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  {!n.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-500" />}
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{n.title}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{n.message}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
                {!n.is_read && (
                  <button
                    onClick={() => markRead.mutate(n.id)}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <CheckCheck size={14} /> Mark as read
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
