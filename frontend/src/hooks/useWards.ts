import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { wardsApi } from '@/services/api'
import type { WardPayload } from '@/services/api/wards'

export function useWards(params?: { department_id?: number; hospital_id?: number }) {
  return useQuery({
    queryKey: ['wards', params],
    queryFn: () => wardsApi.list(params),
  })
}

export function useCreateWard() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: WardPayload) => wardsApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wards'] })
      toast.success('Ward created')
    },
    onError: () => toast.error('Failed to create ward'),
  })
}

export function useUpdateWard() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<WardPayload> }) => wardsApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wards'] })
      toast.success('Ward updated')
    },
    onError: () => toast.error('Failed to update ward'),
  })
}

export function useDeleteWard() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => wardsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wards'] })
      toast.success('Ward removed')
    },
    onError: () => toast.error('Failed to remove ward'),
  })
}
