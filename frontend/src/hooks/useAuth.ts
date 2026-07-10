import { useMutation } from '@tanstack/react-query'
import { authApi } from '@/services/api'

export function useLogin() {
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => authApi.login(email, password),
  })
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => authApi.forgotPassword(email),
  })
}
