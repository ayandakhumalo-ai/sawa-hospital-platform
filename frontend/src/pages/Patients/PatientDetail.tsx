import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import { ArrowLeft, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react'
import { usePatient } from '@/hooks/usePatients'
import { PageSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { AdmissionStatusBadge, Badge } from '@/components/common'
import type { PatientAdmissionSummary } from '@/types'

function AdmissionCard({ admission }: { admission: PatientAdmissionSummary }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="rounded-xl bg-white shadow-soft ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700">
      <button
        onClick={() => setExpanded((e) => !e)}
        className="flex w-full items-center justify-between px-5 py-4 text-left"
      >
        <div>
          <p className="font-medium text-slate-900 dark:text-white">
            {admission.hospital} · {admission.ward}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Admitted {format(new Date(admission.admission_date), 'MMM d, yyyy')}
            {admission.discharge_date && ` · Discharged ${format(new Date(admission.discharge_date), 'MMM d, yyyy')}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <AdmissionStatusBadge status={admission.status} />
          {expanded ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
        </div>
      </button>

      {expanded && (
        <div className="space-y-5 border-t border-slate-100 px-5 py-4 dark:border-slate-700">
          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Diagnosis</h4>
            <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
              <p><span className="text-slate-500 dark:text-slate-400">Primary:</span> {admission.diag_1 ?? '—'}</p>
              <p><span className="text-slate-500 dark:text-slate-400">Secondary:</span> {admission.diag_2 ?? '—'}</p>
              <p><span className="text-slate-500 dark:text-slate-400">Additional:</span> {admission.diag_3 ?? '—'}</p>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Lab Information</h4>
            <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              <p><span className="text-slate-500 dark:text-slate-400">Lab procedures:</span> {admission.num_lab_procedures ?? '—'}</p>
              <p><span className="text-slate-500 dark:text-slate-400">Medications:</span> {admission.num_medications ?? '—'}</p>
              <p><span className="text-slate-500 dark:text-slate-400">Outpatient visits:</span> {admission.number_outpatient ?? '—'}</p>
              <p><span className="text-slate-500 dark:text-slate-400">Emergency visits:</span> {admission.number_emergency ?? '—'}</p>
              <p><span className="text-slate-500 dark:text-slate-400">Inpatient visits:</span> {admission.number_inpatient ?? '—'}</p>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Medication</h4>
            <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
              <p><span className="text-slate-500 dark:text-slate-400">A1C result:</span> {admission.A1Cresult ?? '—'}</p>
              <p><span className="text-slate-500 dark:text-slate-400">Insulin:</span> {admission.insulin ?? '—'}</p>
              <p><span className="text-slate-500 dark:text-slate-400">Diabetes medication:</span> {admission.diabetesMed ?? '—'}</p>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Clinical Notes</h4>
            <p className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
              {admission.clinical_notes || 'No clinical notes recorded.'}
            </p>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Discharge Summary</h4>
            <p className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
              {admission.discharge_summary || 'Not yet discharged.'}
            </p>
          </div>

          <Link
            to={`/admissions?encounter_id=${admission.encounter_id}`}
            className="inline-block text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            View in Admissions →
          </Link>
        </div>
      )}
    </div>
  )
}

export default function PatientDetail() {
  const { patientNbr } = useParams<{ patientNbr: string }>()
  const { data: patient, isLoading } = usePatient(patientNbr)

  if (isLoading) return <PageSpinner />
  if (!patient) return <EmptyState title="Patient not found" message="This patient record could not be located." />

  return (
    <div className="space-y-6">
      <Link to="/patients" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200">
        <ArrowLeft size={16} /> Back to patients
      </Link>

      <div className="rounded-xl bg-white p-6 shadow-soft ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Patient {patient.patient_nbr}</h1>
          {patient.high_readmission_risk && (
            <Badge tone="red">
              <AlertTriangle size={12} /> High readmission risk
            </Badge>
          )}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <p><span className="text-slate-500 dark:text-slate-400">Race:</span> {patient.race ?? '—'}</p>
          <p><span className="text-slate-500 dark:text-slate-400">Gender:</span> {patient.gender ?? '—'}</p>
          <p><span className="text-slate-500 dark:text-slate-400">Age:</span> {patient.age ?? '—'}</p>
          <p><span className="text-slate-500 dark:text-slate-400">Hospital:</span> {patient.hospital ?? '—'}</p>
        </div>
      </div>

      <div>
        <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">Admission History</h2>
        {!patient.admissions || patient.admissions.length === 0 ? (
          <EmptyState title="No admission history" message="This patient has no recorded admissions." />
        ) : (
          <div className="space-y-3">
            {patient.admissions.map((admission) => (
              <AdmissionCard key={admission.encounter_id} admission={admission} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
