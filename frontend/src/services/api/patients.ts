import { api } from '@/lib/axios'
import type { PaginatedResponse, Patient } from '@/types'

export interface PatientsListParams {
  hospital_id?: number
  ward_id?: number
  search?: string
  high_readmission_risk_only?: boolean
  page?: number
  page_size?: number
}

export const patientsApi = {
  list: (params: PatientsListParams) =>
    api.get<PaginatedResponse<Patient>>('/patients', { params }).then((r) => r.data),
  get: (patientNbr: string) => api.get<Patient>(`/patients/${patientNbr}`).then((r) => r.data),
}
