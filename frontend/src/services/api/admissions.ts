import { api } from '@/lib/axios'
import type { Admission, AdmissionStatus, PaginatedResponse } from '@/types'

export interface AdmissionsListParams {
  hospital_id?: number
  ward_id?: number
  status?: AdmissionStatus
  date_from?: string
  date_to?: string
  page?: number
  page_size?: number
}

export const admissionsApi = {
  list: (params: AdmissionsListParams) =>
    api.get<PaginatedResponse<Admission>>('/admissions', { params }).then((r) => r.data),
  get: (encounterId: number) => api.get<Admission>(`/admissions/${encounterId}`).then((r) => r.data),
  updateStatus: (encounterId: number, status: AdmissionStatus) =>
    api.put<Admission>(`/admissions/${encounterId}/status`, { status }).then((r) => r.data),
  updateClinicalNotes: (encounterId: number, notes: string) =>
    api.put<Admission>(`/admissions/${encounterId}/clinical-notes`, { notes }).then((r) => r.data),
  discharge: (encounterId: number, discharge_summary: string) =>
    api.put<Admission>(`/admissions/${encounterId}/discharge`, { discharge_summary }).then((r) => r.data),
}
