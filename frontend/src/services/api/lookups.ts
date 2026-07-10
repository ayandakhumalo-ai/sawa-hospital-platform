import { api } from '@/lib/axios'
import type { Lookups } from '@/types'

export const lookupsApi = {
  get: () => api.get<Lookups>('/lookups').then((r) => r.data),
}
