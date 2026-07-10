import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { format } from 'date-fns'
import { AdmissionStatusBadge } from '@/components/common'
import { PageSpinner } from '@/components/common/LoadingSpinner'
import {
  useAdmission,
  useDischargePatient,
  useUpdateAdmissionStatus,
  useUpdateClinicalNotes,
  useUpdateFollowUp,
} from '@/hooks/useAdmissions'
import { useCreateTransfer } from '@/hooks/useTransfers'
import { useHospitals } from '@/hooks/useHospitals'
import type { AdmissionStatus } from '@/types'

const STATUS_OPTIONS: AdmissionStatus[] = ['Waiting', 'Admitted', 'Discharged']

interface AdmissionDetailDrawerProps {
  encounterId: number | null
  onClose: () => void
  canEdit: boolean
}

export function AdmissionDetailDrawer({ encounterId, onClose, canEdit }: AdmissionDetailDrawerProps) {
  const { data: admission, isLoading } = useAdmission(encounterId ?? undefined)
  const updateStatus = useUpdateAdmissionStatus()
  const updateNotes = useUpdateClinicalNotes()
  const dischargePatient = useDischargePatient()
  const updateFollowUp = useUpdateFollowUp()
  const createTransfer = useCreateTransfer()
  const { data: hospitals } = useHospitals()

  const [notes, setNotes] = useState('')
  const [dischargeSummary, setDischargeSummary] = useState('')
  const [followUpDate, setFollowUpDate] = useState('')
  const [transferHospitalId, setTransferHospitalId] = useState('')
  const [transferReason, setTransferReason] = useState('')

  useEffect(() => {
    setNotes(admission?.clinical_notes ?? '')
    setDischargeSummary(admission?.discharge_summary ?? '')
    setFollowUpDate(admission?.follow_up_date ?? '')
    setTransferHospitalId('')
    setTransferReason('')
  }, [admission])

  if (encounterId === null) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white shadow-xl dark:bg-slate-800">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-700">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Admission #{encounterId}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {isLoading || !admission ? (
          <PageSpinner />
        ) : (
          <div className="flex-1 space-y-6 px-6 py-5">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <p className="font-medium text-slate-900 dark:text-white">Patient {admission.patient_nbr}</p>
                <AdmissionStatusBadge status={admission.status} />
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {admission.hospital} · {admission.ward} · Bed {admission.bed_number ?? '—'}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Admitted {format(new Date(admission.admission_date), 'MMM d, yyyy')}
                {admission.discharge_date && ` · Discharged ${format(new Date(admission.discharge_date), 'MMM d, yyyy')}`}
              </p>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Diagnosis</h3>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <p>{admission.diag_1 ?? '—'}</p>
                <p>{admission.diag_2 ?? '—'}</p>
                <p>{admission.diag_3 ?? '—'}</p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Update Status</h3>
              <select
                value={admission.status}
                disabled={!canEdit}
                onChange={(e) =>
                  updateStatus.mutate({ encounterId: admission.encounter_id, status: e.target.value as AdmissionStatus })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Clinical Notes</h3>
              <textarea
                value={notes}
                disabled={!canEdit}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                placeholder="Add clinical notes…"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              />
              {canEdit && (
                <button
                  onClick={() => updateNotes.mutate({ encounterId: admission.encounter_id, notes })}
                  disabled={updateNotes.isPending}
                  className="mt-2 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  Save Notes
                </button>
              )}
            </div>

            {canEdit && admission.status !== 'Discharged' && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Discharge Patient</h3>
                <textarea
                  value={dischargeSummary}
                  onChange={(e) => setDischargeSummary(e.target.value)}
                  rows={3}
                  placeholder="Discharge summary…"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                />
                <label className="mt-2 block text-xs font-medium text-slate-500 dark:text-slate-400">
                  Follow-up date (optional)
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                />
                <button
                  onClick={() =>
                    dischargeSummary.trim() &&
                    dischargePatient.mutate({
                      encounterId: admission.encounter_id,
                      dischargeSummary,
                      followUpDate: followUpDate || null,
                    })
                  }
                  disabled={dischargePatient.isPending || !dischargeSummary.trim()}
                  className="mt-2 rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-60"
                >
                  Discharge Patient
                </button>
              </div>
            )}

            {canEdit && admission.status === 'Admitted' && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Transfer to Another Hospital
                </h3>
                <select
                  value={transferHospitalId}
                  onChange={(e) => setTransferHospitalId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                >
                  <option value="">Select destination hospital…</option>
                  {hospitals
                    ?.filter((h) => h.id !== admission.hospital_id)
                    .map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                </select>
                <textarea
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  rows={2}
                  placeholder="Reason for transfer…"
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                />
                <button
                  onClick={() =>
                    transferHospitalId &&
                    transferReason.trim() &&
                    admission.hospital_id &&
                    createTransfer.mutate({
                      patient_nbr: admission.patient_nbr,
                      encounter_id: admission.encounter_id,
                      source_hospital_id: admission.hospital_id,
                      destination_hospital_id: Number(transferHospitalId),
                      reason: transferReason,
                    })
                  }
                  disabled={createTransfer.isPending || !transferHospitalId || !transferReason.trim()}
                  className="mt-2 rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  Transfer Patient
                </button>
              </div>
            )}

            {admission.discharge_summary && admission.status === 'Discharged' && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Discharge Summary</h3>
                <p className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">{admission.discharge_summary}</p>
              </div>
            )}

            {admission.status === 'Discharged' && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Follow-up</h3>
                {canEdit ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                    />
                    <button
                      onClick={() =>
                        updateFollowUp.mutate({ encounterId: admission.encounter_id, followUpDate: followUpDate || null })
                      }
                      disabled={updateFollowUp.isPending}
                      className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      Save
                    </button>
                    {admission.follow_up_date && !admission.follow_up_completed && (
                      <button
                        onClick={() => updateFollowUp.mutate({ encounterId: admission.encounter_id, followUpCompleted: true })}
                        disabled={updateFollowUp.isPending}
                        className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-60 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
                      >
                        Mark done
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {admission.follow_up_date
                      ? `${format(new Date(admission.follow_up_date), 'MMM d, yyyy')}${admission.follow_up_completed ? ' (done)' : ''}`
                      : 'No follow-up scheduled.'}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
