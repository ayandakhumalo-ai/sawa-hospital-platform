import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { format } from 'date-fns'
import { UserPlus } from 'lucide-react'
import { DataTable, AdmissionStatusBadge } from '@/components/common'
import { useAdmissions } from '@/hooks/useAdmissions'
import { useHospitals } from '@/hooks/useHospitals'
import { useAuthStore } from '@/store/authStore'
import { AdmissionDetailDrawer } from './AdmissionDetailDrawer'
import { NewConsultationModal } from './NewConsultationModal'
import type { AdmissionStatus } from '@/types'

const PAGE_SIZE = 10
const STATUS_OPTIONS: AdmissionStatus[] = ['Waiting', 'Admitted', 'Discharged']

export default function AdmissionsList() {
  const [searchParams] = useSearchParams()
  const user = useAuthStore((s) => s.user)
  const canEdit = user?.role === 'ward_doctor' || user?.role === 'administrator'
  const canRegister = user?.role === 'bed_manager' || user?.role === 'ward_doctor' || user?.role === 'administrator'

  const [page, setPage] = useState(1)
  const [hospitalId, setHospitalId] = useState('')
  const [status, setStatus] = useState<AdmissionStatus | ''>('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedEncounter, setSelectedEncounter] = useState<number | null>(
    searchParams.get('encounter_id') ? Number(searchParams.get('encounter_id')) : null,
  )
  const [showNewConsultation, setShowNewConsultation] = useState(false)

  const { data: hospitals } = useHospitals()

  const params = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      hospital_id: hospitalId ? Number(hospitalId) : undefined,
      status: status || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    }),
    [page, hospitalId, status, dateFrom, dateTo],
  )

  const { data, isLoading } = useAdmissions(params)
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Admissions</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {canEdit ? 'Manage clinical notes, statuses, and discharges.' : 'View admissions across hospitals.'}
          </p>
        </div>
        {canRegister && (
          <button
            onClick={() => setShowNewConsultation(true)}
            className="flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <UserPlus size={16} /> New Consultation
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={hospitalId}
          onChange={(e) => {
            setHospitalId(e.target.value)
            setPage(1)
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        >
          <option value="">All hospitals</option>
          {hospitals?.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as AdmissionStatus | '')
            setPage(1)
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value)
            setPage(1)
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value)
            setPage(1)
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        />
      </div>

      <DataTable
        isLoading={isLoading}
        columns={[
          { key: 'patient_nbr', header: 'Patient' },
          { key: 'hospital', header: 'Hospital' },
          { key: 'ward', header: 'Ward' },
          { key: 'bed_number', header: 'Bed', render: (r) => r.bed_number ?? '—' },
          { key: 'admission_date', header: 'Admission Date', render: (r) => format(new Date(r.admission_date), 'MMM d, yyyy') },
          { key: 'status', header: 'Status', render: (r) => <AdmissionStatusBadge status={r.status} /> },
        ]}
        data={data?.items ?? []}
        rowKey={(r) => r.encounter_id}
        onRowClick={(r) => setSelectedEncounter(r.encounter_id)}
        serverPagination={{ page, totalPages, onPageChange: setPage }}
        emptyMessage="No admissions match the current filters."
      />

      <AdmissionDetailDrawer
        encounterId={selectedEncounter}
        onClose={() => setSelectedEncounter(null)}
        canEdit={!!canEdit}
      />

      <NewConsultationModal isOpen={showNewConsultation} onClose={() => setShowNewConsultation(false)} />
    </div>
  )
}
