import { api } from '@/lib/axios'
import type { Notification } from '@/types'

export const notificationsApi = {
  list: () => api.get<Notification[]>('/notifications').then((r) => r.data),
  markRead: (id: number) => api.put<Notification>(`/notifications/${id}/read`).then((r) => r.data),
}
