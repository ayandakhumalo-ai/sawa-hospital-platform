import { useMutation, useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { reportsApi } from '@/services/api'
import type { ReportFilters } from '@/services/api/reports'
import type { ReportType } from '@/types'

export function useReport(type: ReportType, filters: ReportFilters) {
  return useQuery({
    queryKey: ['reports', type, filters],
    queryFn: () => reportsApi.get(type, filters),
  })
}

export function useExportReport() {
  return useMutation({
    mutationFn: ({ type, format, filters }: { type: ReportType; format: 'pdf' | 'excel'; filters: ReportFilters }) =>
      reportsApi.export(type, format, filters),
    onSuccess: () => toast.success('Export downloaded'),
    onError: () => toast.error('Failed to export report'),
  })
}
