import { useAuthStore } from '@/store/authStore'
import { BedManagerDashboard } from './BedManagerDashboard'
import { WardDoctorDashboard } from './WardDoctorDashboard'
import { HeadOfQualityDashboard } from './HeadOfQualityDashboard'
import { AdministratorDashboard } from './AdministratorDashboard'

export default function Dashboard() {
  const user = useAuthStore((s) => s.user)

  switch (user?.role) {
    case 'bed_manager':
      return <BedManagerDashboard />
    case 'ward_doctor':
      return <WardDoctorDashboard />
    case 'head_of_quality':
      return <HeadOfQualityDashboard />
    case 'administrator':
      return <AdministratorDashboard />
    default:
      return null
  }
}
