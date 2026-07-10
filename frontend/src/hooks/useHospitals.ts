import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { hospitalsApi } from '@/services/api'
import type { HospitalPayload } from '@/services/api/hospitals'

const KEY = ['hospitals']

export function useHospitals() {
  return useQuery({ queryKey: KEY, queryFn: hospitalsApi.list })
}

export function useCreateHospital() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: HospitalPayload) => hospitalsApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
      toast.success('Hospital created')
    },
    onError: () => toast.error('Failed to create hospital'),
  })
}

export function useUpdateHospital() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<HospitalPayload> }) =>
      hospitalsApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
      toast.success('Hospital updated')
    },
    onError: () => toast.error('Failed to update hospital'),
  })
}

export function useDeleteHospital() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => hospitalsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
      toast.success('Hospital removed')
    },
    onError: () => toast.error('Failed to remove hospital'),
  })
}
