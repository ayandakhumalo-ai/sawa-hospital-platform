import { Moon, Sun } from 'lucide-react'
import { useThemeStore } from '@/store/themeStore'
import { useAuthStore } from '@/store/authStore'

export default function Settings() {
  const { isDark, toggleDark } = useThemeStore()
  const user = useAuthStore((s) => s.user)

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Personal preferences for your SAWA session.</p>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-soft ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700">
        <h2 className="mb-4 font-semibold text-slate-900 dark:text-white">Appearance</h2>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              {isDark ? <Moon size={18} /> : <Sun size={18} />}
            </div>
            <div>
              <p className="font-medium text-slate-700 dark:text-slate-200">Dark mode</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Switch between light and dark themes.</p>
            </div>
          </div>
          <button
            onClick={toggleDark}
            role="switch"
            aria-checked={isDark}
            className={`relative h-6 w-11 rounded-full transition-colors ${isDark ? 'bg-blue-600' : 'bg-slate-300'}`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                isDark ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-soft ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700">
        <h2 className="mb-4 font-semibold text-slate-900 dark:text-white">Account</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <p><span className="text-slate-500 dark:text-slate-400">Role:</span> <span className="capitalize">{user?.role.replace('_', ' ')}</span></p>
          <p><span className="text-slate-500 dark:text-slate-400">Hospital ID:</span> {user?.hospital_id ?? 'All hospitals'}</p>
        </div>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-soft ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700">
        <h2 className="mb-2 font-semibold text-slate-900 dark:text-white">More Configuration</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Additional platform configuration (notification preferences, data retention, integrations) will appear
          here in a future release.
        </p>
      </div>
    </div>
  )
}
