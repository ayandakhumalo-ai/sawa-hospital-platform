import { useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Badge, DataTable } from '@/components/common'
import { useUsers, useDeleteUser } from '@/hooks/useUsers'
import { UserFormModal } from './UserFormModal'
import type { User } from '@/types'

export default function Users() {
  const { data: users, isLoading } = useUsers()
  const deleteUser = useDeleteUser()
  const [modal, setModal] = useState<{ open: boolean; user?: User | null }>({ open: false })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Users</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage platform users, roles, and hospital assignments.</p>
        </div>
        <button
          onClick={() => setModal({ open: true, user: null })}
          className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={16} /> New User
        </button>
      </div>

      <DataTable
        isLoading={isLoading}
        searchable
        searchPlaceholder="Search users…"
        emptyTitle="No users yet"
        emptyMessage="Create the first user account to get started."
        columns={[
          { key: 'name', header: 'Name', render: (r) => `${r.first_name} ${r.last_name}` },
          { key: 'email', header: 'Email' },
          { key: 'role', header: 'Role', render: (r) => <Badge tone="blue">{r.role.replace('_', ' ')}</Badge> },
          { key: 'hospital_id', header: 'Hospital', render: (r) => (r.hospital_id ? `#${r.hospital_id}` : '—') },
          {
            key: 'actions',
            header: '',
            render: (r) => (
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setModal({ open: true, user: r })}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                  aria-label="Edit user"
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Remove ${r.first_name} ${r.last_name}?`)) deleteUser.mutate(r.id)
                  }}
                  className="rounded-lg p-1.5 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                  aria-label="Delete user"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ),
            className: 'text-right',
          },
        ]}
        data={users ?? []}
        rowKey={(r) => r.id}
      />

      <UserFormModal isOpen={modal.open} user={modal.user} onClose={() => setModal({ open: false })} />
    </div>
  )
}
