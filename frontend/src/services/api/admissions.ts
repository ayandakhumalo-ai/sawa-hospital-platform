import { api } from '@/lib/axios'
import type { Admission, AdmissionStatus, NewConsultationPayload, PaginatedResponse } from '@/types'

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
  create: (payload: NewConsultationPayload) => api.post<Admission>('/admissions', payload).then((r) => r.data),
  updateStatus: (encounterId: number, status: AdmissionStatus, wardId?: number) =>
    api
      .put<Admission>(`/admissions/${encounterId}/status`, { status }, { params: wardId ? { ward_id: wardId } : undefined })
      .then((r) => r.data),
  updateClinicalNotes: (encounterId: number, notes: string) =>
    api.put<Admission>(`/admissions/${encounterId}/clinical-notes`, { notes }).then((r) => r.data),
  discharge: (encounterId: number, discharge_summary: string, follow_up_date?: string | null) =>
    api.put<Admission>(`/admissions/${encounterId}/discharge`, { discharge_summary, follow_up_date }).then((r) => r.data),
  updateFollowUp: (encounterId: number, payload: { follow_up_date?: string | null; follow_up_completed?: boolean }) =>
    api.put<Admission>(`/admissions/${encounterId}/follow-up`, payload).then((r) => r.data),
  followUpsDue: (hospitalId?: number) =>
    api.get<Admission[]>('/admissions/follow-ups/due', { params: hospitalId ? { hospital_id: hospitalId } : undefined }).then((r) => r.data),
}
