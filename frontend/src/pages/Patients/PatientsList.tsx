import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Users2, AlertTriangle } from 'lucide-react'
import { DataTable, Badge } from '@/components/common'
import { EmptyState } from '@/components/common/EmptyState'
import { usePatients } from '@/hooks/usePatients'
import { useHospitals } from '@/hooks/useHospitals'
import { useWards } from '@/hooks/useWards'

const PAGE_SIZE = 10

export default function PatientsList() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [hospitalId, setHospitalId] = useState<string>(searchParams.get('hospital_id') ?? '')
  const [wardId, setWardId] = useState<string>('')
  const [highRiskOnly, setHighRiskOnly] = useState(false)

  const { data: hospitals } = useHospitals()
  const { data: wards } = useWards(hospitalId ? { hospital_id: Number(hospitalId) } : undefined)

  const { data, isLoading } = usePatients({
    page,
    page_size: PAGE_SIZE,
    search: search || undefined,
    hospital_id: hospitalId ? Number(hospitalId) : undefined,
    ward_id: wardId ? Number(wardId) : undefined,
    high_readmission_risk_only: highRiskOnly || undefined,
  })

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Patients</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Search and browse patient records across hospitals.</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          placeholder="Search by patient number…"
          className="w-64 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        />
        <select
          value={hospitalId}
          onChange={(e) => {
            setHospitalId(e.target.value)
            setWardId('')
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
          value={wardId}
          onChange={(e) => {
            setWardId(e.target.value)
            setPage(1)
          }}
          disabled={!hospitalId}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        >
          <option value="">All wards</option>
          {wards?.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 dark:border-slate-600 dark:text-slate-200">
          <input
            type="checkbox"
            checked={highRiskOnly}
            onChange={(e) => {
              setHighRiskOnly(e.target.checked)
              setPage(1)
            }}
          />
          High readmission risk only
        </label>
      </div>

      {!isLoading && data && data.items.length === 0 ? (
        <EmptyState icon={Users2} title="No patients found" message="Try adjusting your search or filters." />
      ) : (
        <DataTable
          isLoading={isLoading}
          columns={[
            { key: 'patient_nbr', header: 'Patient Nbr' },
            { key: 'race', header: 'Race', render: (r) => r.race ?? '—' },
            { key: 'gender', header: 'Gender', render: (r) => r.gender ?? '—' },
            { key: 'age', header: 'Age', render: (r) => r.age ?? '—' },
            { key: 'hospital', header: 'Hospital', render: (r) => r.hospital ?? '—' },
            { key: 'ward', header: 'Ward', render: (r) => r.ward ?? '—' },
            {
              key: 'high_readmission_risk',
              header: 'Readmission Risk',
              render: (r) =>
                r.high_readmission_risk ? (
                  <Badge tone="red">
                    <AlertTriangle size={12} /> High
                  </Badge>
                ) : (
                  <span className="text-slate-400">—</span>
                ),
            },
          ]}
          data={data?.items ?? []}
          rowKey={(r) => r.patient_nbr}
          onRowClick={(r) => navigate(`/patients/${r.patient_nbr}`)}
          serverPagination={{ page, totalPages, onPageChange: setPage }}
        />
      )}
    </div>
  )
}
