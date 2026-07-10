import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'
import clsx from 'clsx'
import { NAV_ITEMS } from './navItems'
import { useAuthStore } from '@/store/authStore'
import sawaLogo from '@/assets/sawa-logo.png'

interface SidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onCloseMobile: () => void
}

export function Sidebar({ collapsed, mobileOpen, onCloseMobile }: SidebarProps) {
  const user = useAuthStore((s) => s.user)
  const items = NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role)))

  const content = (
    <>
      <div className="flex h-16 items-center gap-2 border-b border-slate-100 px-4 dark:border-slate-700">
        <img src={sawaLogo} alt="SAWA" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
        {!collapsed && (
          <span className="truncate text-lg font-semibold text-slate-900 dark:text-white">SAWA</span>
        )}
        <button onClick={onCloseMobile} className="ml-auto text-slate-400 lg:hidden" aria-label="Close menu">
          <X size={20} />
        </button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-4">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700/50',
              )
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon size={20} className="shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>
    </>
  )

  return (
    <>
      <aside
        className={clsx(
          'hidden shrink-0 flex-col border-r border-slate-100 bg-white transition-all duration-200 dark:border-slate-700 dark:bg-slate-800 lg:flex',
          collapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={onCloseMobile} />
          <aside className="relative flex h-full w-64 flex-col bg-white dark:bg-slate-800">{content}</aside>
        </div>
      )}
    </>
  )
}
