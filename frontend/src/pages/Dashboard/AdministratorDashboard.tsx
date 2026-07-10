import { Link } from 'react-router-dom'
import { Building2, Users2, BedDouble, Activity, ClipboardList, ArrowLeftRight, FileBarChart, UserCog } from 'lucide-react'
import { StatCard, DataTable } from '@/components/common'
import { PageSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { useAdministratorDashboard } from '@/hooks/useDashboard'

const QUICK_LINKS = [
  { label: 'Manage Hospitals', to: '/hospitals', icon: Building2 },
  { label: 'Manage Users', to: '/users', icon: UserCog },
  { label: 'Bed Management', to: '/beds', icon: BedDouble },
  { label: 'Admissions', to: '/admissions', icon: ClipboardList },
  { label: 'Transfers', to: '/transfers', icon: ArrowLeftRight },
  { label: 'Reports', to: '/reports', icon: FileBarChart },
]

export function AdministratorDashboard() {
  const { data, isLoading } = useAdministratorDashboard()

  if (isLoading) return <PageSpinner />
  if (!data) return <EmptyState title="No dashboard data" message="Administrator data could not be loaded." />

  const { summary, hospitals, recent_users } = data

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Administrator Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Platform-wide overview and management shortcuts.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Hospitals" value={summary.total_hospitals} icon={Building2} tone="blue" />
        <StatCard label="Users" value={summary.total_users} icon={Users2} tone="green" />
        <StatCard label="Beds" value={summary.total_beds} icon={BedDouble} tone="amber" />
        <StatCard label="Active Patients" value={summary.active_patients} icon={Activity} tone="purple" />
      </div>

      <div>
        <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">Quick Links</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {QUICK_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="flex flex-col items-center gap-2 rounded-xl bg-white p-4 text-center shadow-soft ring-1 ring-slate-100 transition-colors hover:bg-slate-50 dark:bg-slate-800 dark:ring-slate-700 dark:hover:bg-slate-700/40"
            >
              <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                <link.icon size={20} />
              </div>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{link.label}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">Hospitals</h2>
          <DataTable
            columns={[
              { key: 'name', header: 'Name' },
              { key: 'city', header: 'City', render: (r) => r.city ?? '—' },
              { key: 'total_beds', header: 'Beds', render: (r) => r.total_beds ?? '—' },
            ]}
            data={hospitals}
            rowKey={(r) => r.id}
          />
        </div>
        <div>
          <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">Recent Users</h2>
          <DataTable
            columns={[
              { key: 'name', header: 'Name', render: (r) => `${r.first_name} ${r.last_name}` },
              { key: 'email', header: 'Email' },
              { key: 'role', header: 'Role', render: (r) => r.role.replace('_', ' ') },
            ]}
            data={recent_users}
            rowKey={(r) => r.id}
          />
        </div>
      </div>
    </div>
  )
}
