import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Modal } from '@/components/common'
import { useCreateDepartment, useUpdateDepartment } from '@/hooks/useDepartments'
import type { Department } from '@/types'

interface DepartmentFormModalProps {
  isOpen: boolean
  onClose: () => void
  hospitalId: number
  department?: Department | null
}

export function DepartmentFormModal({ isOpen, onClose, hospitalId, department }: DepartmentFormModalProps) {
  const [name, setName] = useState('')
  const createDepartment = useCreateDepartment()
  const updateDepartment = useUpdateDepartment()
  const isSaving = createDepartment.isPending || updateDepartment.isPending

  useEffect(() => {
    if (isOpen) setName(department?.name ?? '')
  }, [isOpen, department])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (department) {
      updateDepartment.mutate({ id: department.id, payload: { name } }, { onSuccess: onClose })
    } else {
      createDepartment.mutate({ name, hospital_id: hospitalId }, { onSuccess: onClose })
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={department ? 'Edit Department' : 'New Department'}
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
            form="department-form"
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {isSaving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <form id="department-form" onSubmit={handleSubmit}>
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
