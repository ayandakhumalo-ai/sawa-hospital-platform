import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { bedAssignmentsApi, bedsApi } from '@/services/api'
import type { BedPayload } from '@/services/api/beds'
import type { BedStatus } from '@/types'

export function useBeds(params?: { ward_id?: number; hospital_id?: number; status?: BedStatus }) {
  return useQuery({
    queryKey: ['beds', params],
    queryFn: () => bedsApi.list(params),
  })
}

export function useCreateBed() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: BedPayload) => bedsApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['beds'] })
      toast.success('Bed created')
    },
    onError: () => toast.error('Failed to create bed'),
  })
}

export function useUpdateBed() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<BedPayload> }) => bedsApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['beds'] })
      toast.success('Bed updated')
    },
    onError: () => toast.error('Failed to update bed'),
  })
}

export function useDeleteBed() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => bedsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['beds'] })
      toast.success('Bed removed')
    },
    onError: () => toast.error('Failed to remove bed'),
  })
}

export function useReleaseBedAssignment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => bedAssignmentsApi.release(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['beds'] })
      toast.success('Bed released')
    },
    onError: () => toast.error('Failed to release bed'),
  })
}
