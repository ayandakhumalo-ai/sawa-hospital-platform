import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ClipboardList, LogOut as LogOutIcon, BedDouble, Clock, RotateCcw, ArrowLeftRight, Download } from 'lucide-react'
import { StatCard, ChartCard } from '@/components/common'
import { PageSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { useHeadOfQualityDashboard } from '@/hooks/useDashboard'
import { useExportReport } from '@/hooks/useReports'
import { useChartPalette } from '@/lib/useChartPalette'
import type { ReportType } from '@/types'

function ExportButtons({ type }: { type: ReportType }) {
  const exportReport = useExportReport()
  return (
    <div className="flex gap-2">
      <button
        onClick={() => exportReport.mutate({ type, format: 'pdf', filters: {} })}
        className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        <Download size={12} /> PDF
      </button>
      <button
        onClick={() => exportReport.mutate({ type, format: 'excel', filters: {} })}
        className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        <Download size={12} /> Excel
      </button>
    </div>
  )
}

export function HeadOfQualityDashboard() {
  const { data, isLoading } = useHeadOfQualityDashboard()
  const { colors, ink } = useChartPalette()

  if (isLoading) return <PageSpinner />
  if (!data) return <EmptyState title="No dashboard data" message="Quality data could not be loaded." />

  const { kpis, charts } = data

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Head of Quality Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Quality and performance indicators across hospitals.</p>
        </div>
        <ExportButtons type="admissions" />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total Admissions" value={kpis.total_admissions} icon={ClipboardList} tone="blue" />
        <StatCard label="Total Discharges" value={kpis.total_discharges} icon={LogOutIcon} tone="green" />
        <StatCard label="Bed Occupancy" value={`${kpis.bed_occupancy_pct}%`} icon={BedDouble} tone="amber" />
        <StatCard label="Avg Length of Stay" value={`${kpis.avg_length_of_stay}d`} icon={Clock} tone="purple" />
        <StatCard label="Readmission Rate" value={`${kpis.readmission_rate_pct}%`} icon={RotateCcw} tone="slate" />
        <StatCard label="Transfers" value={kpis.total_transfers} icon={ArrowLeftRight} tone="blue" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Monthly Admissions" action={<ExportButtons type="admissions" />}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={charts.monthly_admissions}>
              <CartesianGrid strokeDasharray="3 3" stroke={ink.grid} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: ink.muted }} />
              <YAxis tick={{ fontSize: 12, fill: ink.muted }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
              <Line type="monotone" dataKey="count" stroke={colors[0]} strokeWidth={2} dot={{ r: 3 }} name="Admissions" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Monthly Discharges" action={<ExportButtons type="discharges" />}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={charts.monthly_discharges}>
              <CartesianGrid strokeDasharray="3 3" stroke={ink.grid} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: ink.muted }} />
              <YAxis tick={{ fontSize: 12, fill: ink.muted }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
              <Line type="monotone" dataKey="count" stroke={colors[1]} strokeWidth={2} dot={{ r: 3 }} name="Discharges" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Readmission Trend" action={<ExportButtons type="readmissions" />}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={charts.readmission_trend}>
              <CartesianGrid strokeDasharray="3 3" stroke={ink.grid} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: ink.muted }} />
              <YAxis tick={{ fontSize: 12, fill: ink.muted }} unit="%" />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
              <Line type="monotone" dataKey="rate" stroke={colors[5]} strokeWidth={2} dot={{ r: 3 }} name="Readmission Rate" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Hospital Comparison" action={<ExportButtons type="bed-utilization" />}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.hospital_comparison}>
              <CartesianGrid strokeDasharray="3 3" stroke={ink.grid} vertical={false} />
              <XAxis dataKey="hospital" tick={{ fontSize: 11, fill: ink.muted }} />
              <YAxis tick={{ fontSize: 12, fill: ink.muted }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
              <Legend />
              <Bar dataKey="admissions" fill={colors[0]} name="Admissions" radius={[4, 4, 0, 0]} />
              <Bar dataKey="occupancy_pct" fill={colors[2]} name="Occupancy %" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Length of Stay Distribution" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.length_of_stay_distribution}>
              <CartesianGrid strokeDasharray="3 3" stroke={ink.grid} vertical={false} />
              <XAxis dataKey="bucket" tick={{ fontSize: 12, fill: ink.muted }} />
              <YAxis tick={{ fontSize: 12, fill: ink.muted }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
              <Bar dataKey="count" fill={colors[4]} name="Patients" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  )
}
