import { api } from '@/lib/axios'
import type { ReportData, ReportType } from '@/types'

export interface ReportFilters {
  hospital_id?: number
  ward_id?: number
  date_from?: string
  date_to?: string
}

export const reportsApi = {
  get: (type: ReportType, filters: ReportFilters) =>
    api.get<ReportData>(`/reports/${type}`, { params: filters }).then((r) => r.data),

  export: async (type: ReportType, format: 'pdf' | 'excel', filters: ReportFilters) => {
    const response = await api.get(`/reports/${type}/export`, {
      params: { ...filters, format },
      responseType: 'blob',
    })
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `${type}-report.${format === 'pdf' ? 'pdf' : 'xlsx'}`)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  },
}
