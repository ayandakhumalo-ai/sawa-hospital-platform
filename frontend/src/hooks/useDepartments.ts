import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { departmentsApi } from '@/services/api'
import type { DepartmentPayload } from '@/services/api/departments'

export function useDepartments(params?: { hospital_id?: number }) {
  return useQuery({
    queryKey: ['departments', params],
    queryFn: () => departmentsApi.list(params),
  })
}

export function useCreateDepartment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: DepartmentPayload) => departmentsApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['departments'] })
      toast.success('Department created')
    },
    onError: () => toast.error('Failed to create department'),
  })
}

export function useUpdateDepartment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<DepartmentPayload> }) =>
      departmentsApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['departments'] })
      toast.success('Department updated')
    },
    onError: () => toast.error('Failed to update department'),
  })
}

export function useDeleteDepartment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => departmentsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['departments'] })
      toast.success('Department removed')
    },
    onError: () => toast.error('Failed to remove department'),
  })
}
