import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { Users2, UserPlus, LogOut as LogOutIcon, CalendarClock } from 'lucide-react'
import { StatCard, DataTable, AdmissionStatusBadge } from '@/components/common'
import { PageSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { useWardDoctorDashboard } from '@/hooks/useDashboard'
import { useFollowUpsDue, useUpdateFollowUp } from '@/hooks/useAdmissions'
import { useAuthStore } from '@/store/authStore'

export function WardDoctorDashboard() {
  const { data, isLoading } = useWardDoctorDashboard()
  const user = useAuthStore((s) => s.user)
  const { data: followUps } = useFollowUpsDue(user?.hospital_id ?? undefined)
  const updateFollowUp = useUpdateFollowUp()

  if (isLoading) return <PageSpinner />
  if (!data) return <EmptyState title="No dashboard data" message="Ward doctor data could not be loaded." />

  const { summary, patients } = data

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Ward Doctor Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Your current patient roster.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <StatCard label="Total Patients" value={summary.total_patients} icon={Users2} tone="blue" />
        <StatCard label="New Admissions Today" value={summary.new_admissions_today} icon={UserPlus} tone="green" />
        <StatCard label="Pending Discharges" value={summary.pending_discharges} icon={LogOutIcon} tone="amber" />
        <StatCard label="Follow-ups Due" value={summary.pending_follow_ups} icon={CalendarClock} tone="purple" />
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

      <div>
        <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">Follow-ups Due</h2>
        {!followUps || followUps.length === 0 ? (
          <EmptyState icon={CalendarClock} title="No follow-ups due" message="Discharged patients with a scheduled follow-up will show up here once due." />
        ) : (
          <DataTable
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
              {
                key: 'follow_up_date',
                header: 'Follow-up Date',
                render: (r) => (r.follow_up_date ? format(new Date(r.follow_up_date), 'MMM d, yyyy') : '—'),
              },
              {
                key: 'actions',
                header: '',
                render: (r) => (
                  <button
                    onClick={() => updateFollowUp.mutate({ encounterId: r.encounter_id, followUpCompleted: true })}
                    disabled={updateFollowUp.isPending}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-60 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
                  >
                    Mark done
                  </button>
                ),
              },
            ]}
            data={followUps}
            rowKey={(r) => r.encounter_id}
          />
        )}
      </div>
    </div>
  )
}
