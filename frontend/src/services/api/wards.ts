import { api } from '@/lib/axios'
import type { Ward } from '@/types'

export type WardPayload = Omit<Ward, 'id' | 'department' | 'hospital' | 'bed_count'>

export const wardsApi = {
  list: (params?: { department_id?: number; hospital_id?: number }) =>
    api.get<Ward[]>('/wards', { params }).then((r) => r.data),
  create: (payload: WardPayload) => api.post<Ward>('/wards', payload).then((r) => r.data),
  update: (id: number, payload: Partial<WardPayload>) => api.put<Ward>(`/wards/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/wards/${id}`).then((r) => r.data),
}
