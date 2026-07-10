import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Building2, Layers, Plus, Pencil, Trash2 } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageSpinner } from '@/components/common/LoadingSpinner'
import { useHospitals, useDeleteHospital } from '@/hooks/useHospitals'
import { useDepartments, useDeleteDepartment } from '@/hooks/useDepartments'
import { useWards, useDeleteWard } from '@/hooks/useWards'
import { useAuthStore } from '@/store/authStore'
import { HospitalFormModal } from './HospitalFormModal'
import { DepartmentFormModal } from './DepartmentFormModal'
import { WardFormModal } from './WardFormModal'
import type { Department, Hospital, Ward } from '@/types'

export default function Hospitals() {
  const [searchParams] = useSearchParams()
  const user = useAuthStore((s) => s.user)
  const isAdmin = user?.role === 'administrator'

  const { data: hospitals, isLoading } = useHospitals()
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null)
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null)

  const { data: departments } = useDepartments(selectedHospital ? { hospital_id: selectedHospital.id } : undefined)
  const { data: wards } = useWards(selectedDepartment ? { department_id: selectedDepartment.id } : undefined)

  const deleteHospital = useDeleteHospital()
  const deleteDepartment = useDeleteDepartment()
  const deleteWard = useDeleteWard()

  const [hospitalModal, setHospitalModal] = useState<{ open: boolean; hospital?: Hospital | null }>({ open: false })
  const [departmentModal, setDepartmentModal] = useState<{ open: boolean; department?: Department | null }>({ open: false })
  const [wardModal, setWardModal] = useState<{ open: boolean; ward?: Ward | null }>({ open: false })

  if (isLoading) return <PageSpinner />

  const highlightId = searchParams.get('hospital_id')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Hospitals</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage hospitals, departments, and wards.</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setHospitalModal({ open: true, hospital: null })}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={16} /> New Hospital
          </button>
        )}
      </div>

      {!hospitals || hospitals.length === 0 ? (
        <EmptyState icon={Building2} title="No hospitals yet" message="Add your first hospital to get started." />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-2 lg:col-span-1">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Hospitals</h2>
            {hospitals.map((h) => (
              <button
                key={h.id}
                onClick={() => {
                  setSelectedHospital(h)
                  setSelectedDepartment(null)
                }}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left shadow-soft ring-1 transition-colors ${
                  selectedHospital?.id === h.id || String(h.id) === highlightId
                    ? 'bg-blue-50 ring-blue-200 dark:bg-blue-900/20 dark:ring-blue-800'
                    : 'bg-white ring-slate-100 hover:bg-slate-50 dark:bg-slate-800 dark:ring-slate-700 dark:hover:bg-slate-700/40'
                }`}
              >
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{h.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{h.city ?? '—'}</p>
                </div>
                {isAdmin && (
                  <div className="flex gap-1">
                    <span
                      role="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setHospitalModal({ open: true, hospital: h })
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-600"
                    >
                      <Pencil size={14} />
                    </span>
                    <span
                      role="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        if (confirm(`Delete ${h.name}?`)) deleteHospital.mutate(h.id)
                      }}
                      className="rounded p-1 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <Trash2 size={14} />
                    </span>
                  </div>
                )}
              </button>
            ))}
          </div>

          <div className="space-y-2 lg:col-span-1">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Departments</h2>
              {isAdmin && selectedHospital && (
                <button
                  onClick={() => setDepartmentModal({ open: true, department: null })}
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  + Add
                </button>
              )}
            </div>
            {!selectedHospital ? (
              <EmptyState title="Select a hospital" message="Choose a hospital to see its departments." />
            ) : !departments || departments.length === 0 ? (
              <EmptyState title="No departments" message="This hospital has no departments yet." />
            ) : (
              departments.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDepartment(d)}
                  className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left shadow-soft ring-1 transition-colors ${
                    selectedDepartment?.id === d.id
                      ? 'bg-blue-50 ring-blue-200 dark:bg-blue-900/20 dark:ring-blue-800'
                      : 'bg-white ring-slate-100 hover:bg-slate-50 dark:bg-slate-800 dark:ring-slate-700 dark:hover:bg-slate-700/40'
                  }`}
                >
                  <p className="font-medium text-slate-900 dark:text-white">{d.name}</p>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <span
                        role="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDepartmentModal({ open: true, department: d })
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-600"
                      >
                        <Pencil size={14} />
                      </span>
                      <span
                        role="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          if (confirm(`Delete ${d.name}?`)) deleteDepartment.mutate(d.id)
                        }}
                        className="rounded p-1 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <Trash2 size={14} />
                      </span>
                    </div>
                  )}
                </button>
              ))
            )}
          </div>

          <div className="space-y-2 lg:col-span-1">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Wards</h2>
              {isAdmin && selectedDepartment && (
                <button
                  onClick={() => setWardModal({ open: true, ward: null })}
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  + Add
                </button>
              )}
            </div>
            {!selectedDepartment ? (
              <EmptyState icon={Layers} title="Select a department" message="Choose a department to see its wards." />
            ) : !wards || wards.length === 0 ? (
              <EmptyState title="No wards" message="This department has no wards yet." />
            ) : (
              wards.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between rounded-xl bg-white px-4 py-3 shadow-soft ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700"
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{w.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{w.bed_count ?? 0} beds</p>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <span
                        role="button"
                        onClick={() => setWardModal({ open: true, ward: w })}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-600"
                      >
                        <Pencil size={14} />
                      </span>
                      <span
                        role="button"
                        onClick={() => {
                          if (confirm(`Delete ${w.name}?`)) deleteWard.mutate(w.id)
                        }}
                        className="rounded p-1 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <Trash2 size={14} />
                      </span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <HospitalFormModal
        isOpen={hospitalModal.open}
        hospital={hospitalModal.hospital}
        onClose={() => setHospitalModal({ open: false })}
      />
      {selectedHospital && (
        <DepartmentFormModal
          isOpen={departmentModal.open}
          department={departmentModal.department}
          hospitalId={selectedHospital.id}
          onClose={() => setDepartmentModal({ open: false })}
        />
      )}
      {selectedHospital && selectedDepartment && (
        <WardFormModal
          isOpen={wardModal.open}
          ward={wardModal.ward}
          hospitalId={selectedHospital.id}
          departmentId={selectedDepartment.id}
          onClose={() => setWardModal({ open: false })}
        />
      )}
    </div>
  )
}
