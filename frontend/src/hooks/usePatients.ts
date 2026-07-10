import { useQuery } from '@tanstack/react-query'
import { patientsApi } from '@/services/api'
import type { PatientsListParams } from '@/services/api/patients'

export function usePatients(params: PatientsListParams) {
  return useQuery({
    queryKey: ['patients', params],
    queryFn: () => patientsApi.list(params),
    placeholderData: (prev) => prev,
  })
}

export function usePatient(patientNbr: string | undefined) {
  return useQuery({
    queryKey: ['patients', patientNbr],
    queryFn: () => patientsApi.get(patientNbr as string),
    enabled: !!patientNbr,
  })
}
