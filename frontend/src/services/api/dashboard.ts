import { api } from '@/lib/axios'
import type {
  AdministratorDashboard,
  BedManagerDashboard,
  HeadOfQualityDashboard,
  WardDoctorDashboard,
} from '@/types'

export const dashboardApi = {
  bedManager: () => api.get<BedManagerDashboard>('/dashboard/bed-manager').then((r) => r.data),
  wardDoctor: () => api.get<WardDoctorDashboard>('/dashboard/ward-doctor').then((r) => r.data),
  headOfQuality: () => api.get<HeadOfQualityDashboard>('/dashboard/head-of-quality').then((r) => r.data),
  administrator: () => api.get<AdministratorDashboard>('/dashboard/administrator').then((r) => r.data),
}
