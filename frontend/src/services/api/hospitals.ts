import { api } from '@/lib/axios'
import type { Hospital } from '@/types'

export type HospitalPayload = Omit<Hospital, 'id' | 'total_beds'>

export const hospitalsApi = {
  list: () => api.get<Hospital[]>('/hospitals').then((r) => r.data),
  create: (payload: HospitalPayload) => api.post<Hospital>('/hospitals', payload).then((r) => r.data),
  update: (id: number, payload: Partial<HospitalPayload>) =>
    api.put<Hospital>(`/hospitals/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/hospitals/${id}`).then((r) => r.data),
}
