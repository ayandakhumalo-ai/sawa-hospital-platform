import { api } from '@/lib/axios'
import type { SearchResult } from '@/types'

export const searchApi = {
  search: (q: string) => api.get<SearchResult[]>('/search', { params: { q } }).then((r) => r.data),
}
