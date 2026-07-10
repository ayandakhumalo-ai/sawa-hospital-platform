import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ThemeState {
  isDark: boolean
  toggleDark: () => void
  setDark: (value: boolean) => void
}

function applyThemeClass(isDark: boolean) {
  document.documentElement.classList.toggle('dark', isDark)
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      isDark: window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
      toggleDark: () => {
        const next = !get().isDark
        applyThemeClass(next)
        set({ isDark: next })
      },
      setDark: (value) => {
        applyThemeClass(value)
        set({ isDark: value })
      },
    }),
    {
      name: 'sawa-theme',
      onRehydrateStorage: () => (state) => {
        if (state) applyThemeClass(state.isDark)
      },
    },
  ),
)
