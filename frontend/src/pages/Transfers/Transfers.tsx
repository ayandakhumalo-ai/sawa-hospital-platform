import { useState } from 'react'
import { Plus } from 'lucide-react'
import { DataTable, TransferStatusBadge } from '@/components/common'
import { useTransfers, useUpdateTransferStatus } from '@/hooks/useTransfers'
import { useAuthStore } from '@/store/authStore'
import { NewTransferModal } from './NewTransferModal'
import type { TransferStatus } from '@/types'

const STATUS_OPTIONS: TransferStatus[] = ['Pending', 'Approved', 'Rejected', 'Completed']

export default function Transfers() {
  const user = useAuthStore((s) => s.user)
  const canManage = user?.role === 'administrator' || user?.role === 'bed_manager'
  const [modalOpen, setModalOpen] = useState(false)
  const { data: transfers, isLoading } = useTransfers()
  const updateStatus = useUpdateTransferStatus()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Transfers</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Patient transfers between hospitals.</p>
        </div>
        {canManage && (
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={16} /> New Transfer
          </button>
        )}
      </div>

      <DataTable
        isLoading={isLoading}
        searchable
        searchPlaceholder="Search transfers…"
        columns={[
          { key: 'patient_nbr', header: 'Patient' },
          { key: 'source_hospital', header: 'From' },
          { key: 'destination_hospital', header: 'To' },
          { key: 'reason', header: 'Reason', render: (r) => r.reason ?? '—' },
          {
            key: 'status',
            header: 'Status',
            render: (r) =>
              canManage ? (
                <select
                  value={r.status}
                  onChange={(e) => updateStatus.mutate({ id: r.id, status: e.target.value as TransferStatus })}
                  className="rounded-md border border-slate-200 px-2 py-1 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              ) : (
                <TransferStatusBadge status={r.status} />
              ),
          },
        ]}
        data={transfers ?? []}
        rowKey={(r) => r.id}
      />

      <NewTransferModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  )
}
