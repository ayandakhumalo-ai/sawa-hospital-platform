import { api } from '@/lib/axios'
import type { Bed, BedStatus } from '@/types'

export type BedPayload = Omit<Bed, 'id' | 'ward' | 'hospital' | 'patient_nbr' | 'encounter_id'>

export const bedsApi = {
  list: (params?: { ward_id?: number; hospital_id?: number; status?: BedStatus }) =>
    api.get<Bed[]>('/beds', { params }).then((r) => r.data),
  create: (payload: BedPayload) => api.post<Bed>('/beds', payload).then((r) => r.data),
  update: (id: number, payload: Partial<BedPayload>) => api.put<Bed>(`/beds/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/beds/${id}`).then((r) => r.data),
}

export const bedAssignmentsApi = {
  create: (payload: { bed_id: number; encounter_id: number }) =>
    api.post('/bed-assignments', payload).then((r) => r.data),
  release: (id: number) => api.put(`/bed-assignments/${id}/release`).then((r) => r.data),
}
