import { api } from '@/lib/axios'
import type { User } from '@/types'

export interface CreateUserPayload {
  first_name: string
  last_name: string
  email: string
  password: string
  role: User['role']
  hospital_id: number | null
}

export type UpdateUserPayload = Partial<Omit<CreateUserPayload, 'password'>> & { password?: string }

export const usersApi = {
  list: () => api.get<User[]>('/users').then((r) => r.data),
  create: (payload: CreateUserPayload) => api.post<User>('/users', payload).then((r) => r.data),
  update: (id: number, payload: UpdateUserPayload) => api.put<User>(`/users/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/users/${id}`).then((r) => r.data),
  updateMe: (payload: { first_name?: string; last_name?: string; password?: string; current_password?: string }) =>
    api.put<User>('/users/me', payload).then((r) => r.data),
}
