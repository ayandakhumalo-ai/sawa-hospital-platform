import { useMemo, useState } from 'react'
import { BedDouble } from 'lucide-react'
import { BedStatusBadge } from '@/components/common'
import { EmptyState } from '@/components/common/EmptyState'
import { TableSkeleton } from '@/components/common/LoadingSpinner'
import { useBeds, useUpdateBed } from '@/hooks/useBeds'
import { useHospitals } from '@/hooks/useHospitals'
import { useAuthStore } from '@/store/authStore'
import type { Bed, BedStatus } from '@/types'

const STATUS_OPTIONS: BedStatus[] = ['Available', 'Occupied', 'Reserved', 'Cleaning', 'Maintenance']

const STATUS_RING: Record<BedStatus, string> = {
  Available: 'ring-green-200 dark:ring-green-800',
  Occupied: 'ring-blue-200 dark:ring-blue-800',
  Reserved: 'ring-amber-200 dark:ring-amber-800',
  Cleaning: 'ring-purple-200 dark:ring-purple-800',
  Maintenance: 'ring-slate-300 dark:ring-slate-600',
}

function BedTile({ bed, canEdit }: { bed: Bed; canEdit: boolean }) {
  const updateBed = useUpdateBed()

  return (
    <div className={`rounded-lg bg-white p-3 shadow-soft ring-1 dark:bg-slate-800 ${STATUS_RING[bed.status]}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="font-medium text-slate-900 dark:text-white">{bed.bed_number}</span>
        <BedStatusBadge status={bed.status} />
      </div>
      {canEdit ? (
        <select
          value={bed.status}
          onChange={(e) => updateBed.mutate({ id: bed.id, payload: { status: e.target.value as BedStatus } })}
          className="w-full rounded-md border border-slate-200 px-2 py-1 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      ) : (
        bed.patient_nbr && <p className="text-xs text-slate-500 dark:text-slate-400">Patient {bed.patient_nbr}</p>
      )}
    </div>
  )
}

export default function BedManagement() {
  const user = useAuthStore((s) => s.user)
  const canEdit = user?.role === 'administrator' || user?.role === 'bed_manager'

  const [hospitalId, setHospitalId] = useState('')
  const [status, setStatus] = useState<BedStatus | ''>('')

  const { data: hospitals } = useHospitals()
  const { data: beds, isLoading } = useBeds({
    hospital_id: hospitalId ? Number(hospitalId) : undefined,
    status: status || undefined,
  })

  const groups = useMemo(() => {
    if (!beds) return []
    const byWard = new Map<string, { hospital: string; ward: string; beds: Bed[] }>()
    for (const bed of beds) {
      const key = `${bed.hospital}::${bed.ward}`
      if (!byWard.has(key)) byWard.set(key, { hospital: bed.hospital ?? '—', ward: bed.ward ?? '—', beds: [] })
      byWard.get(key)!.beds.push(bed)
    }
    return Array.from(byWard.values())
  }, [beds])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Bed Management</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Grouped by hospital and ward.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={hospitalId}
          onChange={(e) => setHospitalId(e.target.value)}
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
          onChange={(e) => setStatus(e.target.value as BedStatus | '')}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <div className="ml-auto flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
          {STATUS_OPTIONS.map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <BedStatusBadge status={s} />
            </span>
          ))}
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} cols={6} />
      ) : groups.length === 0 ? (
        <EmptyState icon={BedDouble} title="No beds found" message="Try adjusting the filters above." />
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <div key={`${group.hospital}-${group.ward}`}>
              <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">
                {group.hospital} · {group.ward}
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {group.beds.map((bed) => (
                  <BedTile key={bed.id} bed={bed} canEdit={!!canEdit} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
