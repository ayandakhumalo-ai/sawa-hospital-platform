import {
  LayoutDashboard,
  Users2,
  ClipboardList,
  BedDouble,
  ArrowLeftRight,
  Building2,
  FileBarChart,
  Bell,
  UserCog,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/types'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  roles?: Role[]
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Patients', to: '/patients', icon: Users2 },
  { label: 'Admissions', to: '/admissions', icon: ClipboardList },
  { label: 'Bed Management', to: '/beds', icon: BedDouble },
  { label: 'Transfers', to: '/transfers', icon: ArrowLeftRight },
  { label: 'Hospitals', to: '/hospitals', icon: Building2 },
  { label: 'Reports', to: '/reports', icon: FileBarChart },
  { label: 'Notifications', to: '/notifications', icon: Bell },
  { label: 'Users', to: '/users', icon: UserCog, roles: ['administrator'] },
  { label: 'Settings', to: '/settings', icon: Settings },
]
