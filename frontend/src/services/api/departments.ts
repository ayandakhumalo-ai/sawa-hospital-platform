import { api } from '@/lib/axios'
import type { Department } from '@/types'

export type DepartmentPayload = Omit<Department, 'id' | 'hospital'>

export const departmentsApi = {
  list: (params?: { hospital_id?: number }) =>
    api.get<Department[]>('/departments', { params }).then((r) => r.data),
  create: (payload: DepartmentPayload) => api.post<Department>('/departments', payload).then((r) => r.data),
  update: (id: number, payload: Partial<DepartmentPayload>) =>
    api.put<Department>(`/departments/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/departments/${id}`).then((r) => r.data),
}
