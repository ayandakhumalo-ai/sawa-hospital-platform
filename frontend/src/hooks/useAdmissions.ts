import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { admissionsApi } from '@/services/api'
import type { AdmissionsListParams } from '@/services/api/admissions'
import type { AdmissionStatus, NewConsultationPayload } from '@/types'

export function useAdmissions(params: AdmissionsListParams) {
  return useQuery({
    queryKey: ['admissions', params],
    queryFn: () => admissionsApi.list(params),
    placeholderData: (prev) => prev,
  })
}

export function useAdmission(encounterId: number | undefined) {
  return useQuery({
    queryKey: ['admissions', 'detail', encounterId],
    queryFn: () => admissionsApi.get(encounterId as number),
    enabled: !!encounterId,
  })
}

export function useCreateConsultation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: NewConsultationPayload) => admissionsApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admissions'] })
      qc.invalidateQueries({ queryKey: ['patients'] })
      toast.success('Consultation registered')
    },
    onError: () => toast.error('Failed to register consultation'),
  })
}

export function useUpdateAdmissionStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ encounterId, status, wardId }: { encounterId: number; status: AdmissionStatus; wardId?: number }) =>
      admissionsApi.updateStatus(encounterId, status, wardId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admissions'] })
      qc.invalidateQueries({ queryKey: ['beds'] })
      toast.success('Status updated')
    },
    onError: () => toast.error('Failed to update status'),
  })
}

export function useUpdateClinicalNotes() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ encounterId, notes }: { encounterId: number; notes: string }) =>
      admissionsApi.updateClinicalNotes(encounterId, notes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admissions'] })
      toast.success('Clinical notes saved')
    },
    onError: () => toast.error('Failed to save notes'),
  })
}

export function useDischargePatient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      encounterId,
      dischargeSummary,
      followUpDate,
    }: {
      encounterId: number
      dischargeSummary: string
      followUpDate?: string | null
    }) => admissionsApi.discharge(encounterId, dischargeSummary, followUpDate),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admissions'] })
      qc.invalidateQueries({ queryKey: ['beds'] })
      qc.invalidateQueries({ queryKey: ['follow-ups-due'] })
      toast.success('Patient discharged')
    },
    onError: () => toast.error('Failed to discharge patient'),
  })
}

export function useUpdateFollowUp() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      encounterId,
      followUpDate,
      followUpCompleted,
    }: {
      encounterId: number
      followUpDate?: string | null
      followUpCompleted?: boolean
    }) => admissionsApi.updateFollowUp(encounterId, { follow_up_date: followUpDate, follow_up_completed: followUpCompleted }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admissions'] })
      qc.invalidateQueries({ queryKey: ['follow-ups-due'] })
      toast.success('Follow-up updated')
    },
    onError: () => toast.error('Failed to update follow-up'),
  })
}

export function useFollowUpsDue(hospitalId?: number) {
  return useQuery({
    queryKey: ['follow-ups-due', hospitalId],
    queryFn: () => admissionsApi.followUpsDue(hospitalId),
  })
}
