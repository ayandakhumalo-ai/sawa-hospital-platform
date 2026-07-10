import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '@/services/api'

export function useBedManagerDashboard() {
  return useQuery({ queryKey: ['dashboard', 'bed-manager'], queryFn: dashboardApi.bedManager })
}

export function useWardDoctorDashboard() {
  return useQuery({ queryKey: ['dashboard', 'ward-doctor'], queryFn: dashboardApi.wardDoctor })
}

export function useHeadOfQualityDashboard() {
  return useQuery({ queryKey: ['dashboard', 'head-of-quality'], queryFn: dashboardApi.headOfQuality })
}

export function useAdministratorDashboard() {
  return useQuery({ queryKey: ['dashboard', 'administrator'], queryFn: dashboardApi.administrator })
}
