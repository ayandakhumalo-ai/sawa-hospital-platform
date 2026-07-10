import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Modal } from '@/components/common'
import { useCreateWard, useUpdateWard } from '@/hooks/useWards'
import type { Ward } from '@/types'

interface WardFormModalProps {
  isOpen: boolean
  onClose: () => void
  hospitalId: number
  departmentId: number
  ward?: Ward | null
}

export function WardFormModal({ isOpen, onClose, hospitalId, departmentId, ward }: WardFormModalProps) {
  const [name, setName] = useState('')
  const createWard = useCreateWard()
  const updateWard = useUpdateWard()
  const isSaving = createWard.isPending || updateWard.isPending

  useEffect(() => {
    if (isOpen) setName(ward?.name ?? '')
  }, [isOpen, ward])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (ward) {
      updateWard.mutate({ id: ward.id, payload: { name } }, { onSuccess: onClose })
    } else {
      createWard.mutate({ name, hospital_id: hospitalId, department_id: departmentId }, { onSuccess: onClose })
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={ward ? 'Edit Ward' : 'New Ward'}
      size="sm"
      footer={
        <>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            form="ward-form"
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {isSaving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <form id="ward-form" onSubmit={handleSubmit}>
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Name</label>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        />
      </form>
    </Modal>
  )
}
