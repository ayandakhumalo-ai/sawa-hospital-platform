import { useState } from 'react'
import type { FormEvent } from 'react'
import { Modal } from '@/components/common'
import { useCreateTransfer } from '@/hooks/useTransfers'
import { useHospitals } from '@/hooks/useHospitals'

interface NewTransferModalProps {
  isOpen: boolean
  onClose: () => void
}

export function NewTransferModal({ isOpen, onClose }: NewTransferModalProps) {
  const { data: hospitals } = useHospitals()
  const createTransfer = useCreateTransfer()

  const [patientNbr, setPatientNbr] = useState('')
  const [encounterId, setEncounterId] = useState('')
  const [sourceHospitalId, setSourceHospitalId] = useState('')
  const [destinationHospitalId, setDestinationHospitalId] = useState('')
  const [reason, setReason] = useState('')

  function reset() {
    setPatientNbr('')
    setEncounterId('')
    setSourceHospitalId('')
    setDestinationHospitalId('')
    setReason('')
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    createTransfer.mutate(
      {
        patient_nbr: patientNbr,
        encounter_id: Number(encounterId),
        source_hospital_id: Number(sourceHospitalId),
        destination_hospital_id: Number(destinationHospitalId),
        reason,
      },
      {
        onSuccess: () => {
          reset()
          onClose()
        },
      },
    )
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        reset()
        onClose()
      }}
      title="New Transfer"
      footer={
        <>
          <button
            onClick={() => {
              reset()
              onClose()
            }}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            form="new-transfer-form"
            type="submit"
            disabled={createTransfer.isPending}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {createTransfer.isPending ? 'Creating…' : 'Create Transfer'}
          </button>
        </>
      }
    >
      <form id="new-transfer-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Patient Number</label>
          <input
            required
            value={patientNbr}
            onChange={(e) => setPatientNbr(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Encounter ID</label>
          <input
            required
            type="number"
            value={encounterId}
            onChange={(e) => setEncounterId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Source Hospital</label>
            <select
              required
              value={sourceHospitalId}
              onChange={(e) => setSourceHospitalId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
            >
              <option value="">Select…</option>
              {hospitals?.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Destination Hospital</label>
            <select
              required
              value={destinationHospitalId}
              onChange={(e) => setDestinationHospitalId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
            >
              <option value="">Select…</option>
              {hospitals?.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Reason</label>
          <textarea
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
          />
        </div>
      </form>
    </Modal>
  )
}
