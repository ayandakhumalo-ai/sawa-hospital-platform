import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { transfersApi } from '@/services/api'
import type { CreateTransferPayload } from '@/services/api/transfers'
import type { TransferStatus } from '@/types'

const KEY = ['transfers']

export function useTransfers() {
  return useQuery({ queryKey: KEY, queryFn: transfersApi.list })
}

export function useCreateTransfer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateTransferPayload) => transfersApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
      qc.invalidateQueries({ queryKey: ['admissions'] })
      qc.invalidateQueries({ queryKey: ['beds'] })
      toast.success('Transfer created')
    },
    onError: () => toast.error('Failed to create transfer'),
  })
}

export function useUpdateTransferStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: TransferStatus }) => transfersApi.updateStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
      toast.success('Transfer status updated')
    },
    onError: () => toast.error('Failed to update transfer'),
  })
}
