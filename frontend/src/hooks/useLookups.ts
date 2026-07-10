import { useQuery } from '@tanstack/react-query'
import { lookupsApi } from '@/services/api'

export function useLookups() {
  return useQuery({ queryKey: ['lookups'], queryFn: lookupsApi.get, staleTime: Infinity })
}
