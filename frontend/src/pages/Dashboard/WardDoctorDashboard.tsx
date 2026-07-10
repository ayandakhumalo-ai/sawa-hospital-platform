import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { Users2, UserPlus, LogOut as LogOutIcon } from 'lucide-react'
import { StatCard, DataTable, AdmissionStatusBadge } from '@/components/common'
import { PageSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { useWardDoctorDashboard } from '@/hooks/useDashboard'

export function WardDoctorDashboard() {
  const { data, isLoading } = useWardDoctorDashboard()

  if (isLoading) return <PageSpinner />
  if (!data) return <EmptyState title="No dashboard data" message="Ward doctor data could not be loaded." />

  const { summary, patients } = data

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Ward Doctor Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Your current patient roster.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Patients" value={summary.total_patients} icon={Users2} tone="blue" />
        <StatCard label="New Admissions Today" value={summary.new_admissions_today} icon={UserPlus} tone="green" />
        <StatCard label="Pending Discharges" value={summary.pending_discharges} icon={LogOutIcon} tone="amber" />
      </div>

      <div>
        <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">Patients</h2>
        <DataTable
          searchable
          searchPlaceholder="Search patients…"
          columns={[
            {
              key: 'patient_nbr',
              header: 'Patient',
              render: (r) => (
                <Link to={`/patients/${r.patient_nbr}`} className="font-medium text-blue-600 hover:underline dark:text-blue-400">
                  {r.patient_nbr}
                </Link>
              ),
            },
            { key: 'hospital', header: 'Hospital' },
            { key: 'ward', header: 'Ward' },
            { key: 'bed_number', header: 'Bed' },
            { key: 'admission_date', header: 'Admission Date', render: (r) => format(new Date(r.admission_date), 'MMM d, yyyy') },
            { key: 'diag_1', header: 'Primary Diagnosis', render: (r) => r.diag_1 ?? '—' },
            { key: 'status', header: 'Status', render: (r) => <AdmissionStatusBadge status={r.status} /> },
          ]}
          data={patients}
          rowKey={(r) => r.encounter_id}
        />
      </div>
    </div>
  )
}
