import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { admissionsApi } from '@/services/api'
import type { AdmissionsListParams } from '@/services/api/admissions'
import type { AdmissionStatus } from '@/types'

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

export function useUpdateAdmissionStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ encounterId, status }: { encounterId: number; status: AdmissionStatus }) =>
      admissionsApi.updateStatus(encounterId, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admissions'] })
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
    mutationFn: ({ encounterId, dischargeSummary }: { encounterId: number; dischargeSummary: string }) =>
      admissionsApi.discharge(encounterId, dischargeSummary),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admissions'] })
      qc.invalidateQueries({ queryKey: ['beds'] })
      toast.success('Patient discharged')
    },
    onError: () => toast.error('Failed to discharge patient'),
  })
}
