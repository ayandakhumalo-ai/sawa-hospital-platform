import { api } from '@/lib/axios'
import type { Transfer, TransferStatus } from '@/types'

export interface CreateTransferPayload {
  patient_nbr: string
  encounter_id: number
  source_hospital_id: number
  destination_hospital_id: number
  reason: string
}

export const transfersApi = {
  list: () => api.get<Transfer[]>('/transfers').then((r) => r.data),
  create: (payload: CreateTransferPayload) => api.post<Transfer>('/transfers', payload).then((r) => r.data),
  updateStatus: (id: number, status: TransferStatus) =>
    api.put<Transfer>(`/transfers/${id}/status`, { status }).then((r) => r.data),
}
