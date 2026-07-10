import { useState } from 'react'
import { Modal } from '@/components/common/Modal'
import { useHospitals } from '@/hooks/useHospitals'
import { useLookups } from '@/hooks/useLookups'
import { useCreateConsultation } from '@/hooks/useAdmissions'

const inputClass =
  'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white'
const labelClass = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300'

interface NewConsultationModalProps {
  isOpen: boolean
  onClose: () => void
}

export function NewConsultationModal({ isOpen, onClose }: NewConsultationModalProps) {
  const { data: hospitals } = useHospitals()
  const { data: lookups } = useLookups()
  const createConsultation = useCreateConsultation()

  const [patientNbr, setPatientNbr] = useState('')
  const [race, setRace] = useState('')
  const [gender, setGender] = useState('')
  const [age, setAge] = useState('')
  const [hospitalId, setHospitalId] = useState('')
  const [admissionTypeId, setAdmissionTypeId] = useState('')
  const [admissionSourceId, setAdmissionSourceId] = useState('')
  const [reason, setReason] = useState('')

  function reset() {
    setPatientNbr('')
    setRace('')
    setGender('')
    setAge('')
    setHospitalId('')
    setAdmissionTypeId('')
    setAdmissionSourceId('')
    setReason('')
  }

  function handleSubmit() {
    if (!hospitalId) return
    createConsultation.mutate(
      {
        patient_nbr: patientNbr ? Number(patientNbr) : undefined,
        race: patientNbr ? undefined : race || undefined,
        gender: patientNbr ? undefined : gender || undefined,
        age: patientNbr ? undefined : age || undefined,
        hospital_id: Number(hospitalId),
        admission_type_id: admissionTypeId ? Number(admissionTypeId) : undefined,
        admission_source_id: admissionSourceId ? Number(admissionSourceId) : undefined,
        reason: reason || undefined,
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
      onClose={onClose}
      title="New Consultation"
      size="lg"
      footer={
        <>
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!hospitalId || createConsultation.isPending}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            Register Consultation
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className={labelClass}>Existing patient number (optional)</label>
          <input
            value={patientNbr}
            onChange={(e) => setPatientNbr(e.target.value)}
            placeholder="Leave blank to register a new patient"
            className={inputClass}
          />
        </div>

        {!patientNbr && (
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Race</label>
              <input value={race} onChange={(e) => setRace(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Gender</label>
              <select value={gender} onChange={(e) => setGender(e.target.value)} className={inputClass}>
                <option value="">—</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Age bracket</label>
              <input value={age} onChange={(e) => setAge(e.target.value)} placeholder="[40-50)" className={inputClass} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={labelClass}>Hospital</label>
            <select value={hospitalId} onChange={(e) => setHospitalId(e.target.value)} className={inputClass}>
              <option value="">Select hospital</option>
              {hospitals?.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Admission type</label>
            <select value={admissionTypeId} onChange={(e) => setAdmissionTypeId(e.target.value)} className={inputClass}>
              <option value="">—</option>
              {lookups &&
                Object.entries(lookups.admission_type).map(([id, desc]) => (
                  <option key={id} value={id}>
                    {desc}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Admission source</label>
            <select value={admissionSourceId} onChange={(e) => setAdmissionSourceId(e.target.value)} className={inputClass}>
              <option value="">—</option>
              {lookups &&
                Object.entries(lookups.admission_source).map(([id, desc]) => (
                  <option key={id} value={id}>
                    {desc}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass}>Reason for visit</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Presenting complaint / notes…"
            className={inputClass}
          />
        </div>
      </div>
    </Modal>
  )
}
