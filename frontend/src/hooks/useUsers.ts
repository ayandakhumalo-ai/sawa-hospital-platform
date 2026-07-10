import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { usersApi } from '@/services/api'
import type { CreateUserPayload, UpdateUserPayload } from '@/services/api/users'
import { useAuthStore } from '@/store/authStore'

const KEY = ['users']

export function useUsers() {
  return useQuery({ queryKey: KEY, queryFn: usersApi.list })
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateUserPayload) => usersApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
      toast.success('User created')
    },
    onError: () => toast.error('Failed to create user'),
  })
}

export function useUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateUserPayload }) => usersApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
      toast.success('User updated')
    },
    onError: () => toast.error('Failed to update user'),
  })
}

export function useDeleteUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => usersApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
      toast.success('User removed')
    },
    onError: () => toast.error('Failed to remove user'),
  })
}

export function useUpdateMe() {
  const setUser = useAuthStore((s) => s.setUser)
  return useMutation({
    mutationFn: (payload: Parameters<typeof usersApi.updateMe>[0]) => usersApi.updateMe(payload),
    onSuccess: (user) => {
      setUser(user)
      toast.success('Profile updated')
    },
    onError: () => toast.error('Failed to update profile'),
  })
}
