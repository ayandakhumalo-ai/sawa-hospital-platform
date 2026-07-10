import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download, FileBarChart } from 'lucide-react'
import { ChartCard, DataTable } from '@/components/common'
import { PageSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { useReport, useExportReport } from '@/hooks/useReports'
import { useHospitals } from '@/hooks/useHospitals'
import { useWards } from '@/hooks/useWards'
import { useChartPalette } from '@/lib/useChartPalette'
import type { ReportType } from '@/types'

const REPORT_TYPES: { value: ReportType; label: string }[] = [
  { value: 'admissions', label: 'Admissions' },
  { value: 'discharges', label: 'Discharges' },
  { value: 'bed-utilization', label: 'Bed Utilization' },
  { value: 'transfers', label: 'Transfers' },
  { value: 'readmissions', label: 'Readmissions' },
]

export default function Reports() {
  const [reportType, setReportType] = useState<ReportType>('admissions')
  const [hospitalId, setHospitalId] = useState('')
  const [wardId, setWardId] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const { data: hospitals } = useHospitals()
  const { data: wards } = useWards(hospitalId ? { hospital_id: Number(hospitalId) } : undefined)
  const { colors, ink } = useChartPalette()
  const exportReport = useExportReport()

  const filters = useMemo(
    () => ({
      hospital_id: hospitalId ? Number(hospitalId) : undefined,
      ward_id: wardId ? Number(wardId) : undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    }),
    [hospitalId, wardId, dateFrom, dateTo],
  )

  const { data, isLoading } = useReport(reportType, filters)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Reports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Operational reporting across hospitals.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => exportReport.mutate({ type: reportType, format: 'pdf', filters })}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Download size={14} /> Export PDF
          </button>
          <button
            onClick={() => exportReport.mutate({ type: reportType, format: 'excel', filters })}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Download size={14} /> Export Excel
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={reportType}
          onChange={(e) => setReportType(e.target.value as ReportType)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        >
          {REPORT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <select
          value={hospitalId}
          onChange={(e) => {
            setHospitalId(e.target.value)
            setWardId('')
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        >
          <option value="">All hospitals</option>
          {hospitals?.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>
        <select
          value={wardId}
          onChange={(e) => setWardId(e.target.value)}
          disabled={!hospitalId}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        >
          <option value="">All wards</option>
          {wards?.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
        />
      </div>

      {isLoading ? (
        <PageSpinner />
      ) : !data || data.chart.length === 0 ? (
        <EmptyState icon={FileBarChart} title="No report data" message="No data available for the selected filters." />
      ) : (
        <>
          <ChartCard title={REPORT_TYPES.find((t) => t.value === reportType)?.label ?? 'Report'} height={320}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.chart}>
                <CartesianGrid strokeDasharray="3 3" stroke={ink.grid} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: ink.muted }} />
                <YAxis tick={{ fontSize: 12, fill: ink.muted }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
                <Bar dataKey="value" fill={colors[0]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <DataTable
            columns={data.columns.map((col) => ({ key: col, header: col.replace(/_/g, ' ') }))}
            data={data.rows}
            rowKey={(r) => JSON.stringify(r)}
          />
        </>
      )}
    </div>
  )
}
