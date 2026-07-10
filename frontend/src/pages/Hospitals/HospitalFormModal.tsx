import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Modal } from '@/components/common'
import { useCreateHospital, useUpdateHospital } from '@/hooks/useHospitals'
import type { Hospital } from '@/types'

interface HospitalFormModalProps {
  isOpen: boolean
  onClose: () => void
  hospital?: Hospital | null
}

export function HospitalFormModal({ isOpen, onClose, hospital }: HospitalFormModalProps) {
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [phone, setPhone] = useState('')

  const createHospital = useCreateHospital()
  const updateHospital = useUpdateHospital()
  const isSaving = createHospital.isPending || updateHospital.isPending

  useEffect(() => {
    if (isOpen) {
      setName(hospital?.name ?? '')
      setAddress(hospital?.address ?? '')
      setCity(hospital?.city ?? '')
      setPhone(hospital?.phone ?? '')
    }
  }, [isOpen, hospital])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const payload = { name, address, city, phone }
    if (hospital) {
      updateHospital.mutate({ id: hospital.id, payload }, { onSuccess: onClose })
    } else {
      createHospital.mutate(payload, { onSuccess: onClose })
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={hospital ? 'Edit Hospital' : 'New Hospital'}
      footer={
        <>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            form="hospital-form"
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {isSaving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <form id="hospital-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Address</label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">City</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
            />
          </div>
        </div>
      </form>
    </Modal>
  )
}
