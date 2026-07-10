import { useThemeStore } from '@/store/themeStore'
import { CATEGORICAL, CATEGORICAL_DARK, CHART_INK, CHART_INK_DARK } from './chartColors'

export function useChartPalette() {
  const isDark = useThemeStore((s) => s.isDark)
  return {
    colors: isDark ? CATEGORICAL_DARK : CATEGORICAL,
    ink: isDark ? CHART_INK_DARK : CHART_INK,
  }
}
