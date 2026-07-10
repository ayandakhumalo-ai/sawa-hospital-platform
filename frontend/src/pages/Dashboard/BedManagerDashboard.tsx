import { Link } from 'react-router-dom'
import { BedDouble, CheckCircle2, Users, Sparkles, Clock, LogOut as LogOutIcon } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { StatCard, ChartCard, DataTable, AdmissionStatusBadge, TransferStatusBadge } from '@/components/common'
import { PageSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { useBedManagerDashboard } from '@/hooks/useDashboard'
import { useChartPalette } from '@/lib/useChartPalette'
import { format } from 'date-fns'

export function BedManagerDashboard() {
  const { data, isLoading } = useBedManagerDashboard()
  const { colors, ink } = useChartPalette()

  if (isLoading) return <PageSpinner />
  if (!data) return <EmptyState title="No dashboard data" message="Bed manager data could not be loaded." />

  const { summary, charts, current_admissions, transfers } = data

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Bed Manager Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Live bed occupancy and patient flow overview.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total Beds" value={summary.total_beds} icon={BedDouble} tone="blue" />
        <StatCard label="Available" value={summary.available_beds} icon={CheckCircle2} tone="green" />
        <StatCard label="Occupied" value={summary.occupied_beds} icon={Users} tone="amber" />
        <StatCard label="Cleaning" value={summary.cleaning_beds} icon={Sparkles} tone="purple" />
        <StatCard label="Patients Waiting" value={summary.patients_waiting} icon={Clock} tone="slate" />
        <StatCard label="Expected Discharges" value={summary.expected_discharges_today} icon={LogOutIcon} tone="green" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title="Bed Occupancy" subtitle="Current status breakdown">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={charts.occupancy_by_status}
                dataKey="count"
                nameKey="status"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={2}
              >
                {charts.occupancy_by_status.map((_, i) => (
                  <Cell key={i} fill={colors[i % colors.length]} stroke="none" />
                ))}
              </Pie>
              <Legend />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Beds by Hospital">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.beds_by_hospital}>
              <CartesianGrid strokeDasharray="3 3" stroke={ink.grid} vertical={false} />
              <XAxis dataKey="hospital" tick={{ fontSize: 12, fill: ink.muted }} />
              <YAxis tick={{ fontSize: 12, fill: ink.muted }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
              <Legend />
              <Bar dataKey="available" fill={colors[1]} name="Available" radius={[4, 4, 0, 0]} />
              <Bar dataKey="occupied" fill={colors[0]} name="Occupied" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Beds by Ward">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.beds_by_ward}>
              <CartesianGrid strokeDasharray="3 3" stroke={ink.grid} vertical={false} />
              <XAxis dataKey="ward" tick={{ fontSize: 11, fill: ink.muted }} />
              <YAxis tick={{ fontSize: 12, fill: ink.muted }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
              <Legend />
              <Bar dataKey="available" fill={colors[1]} name="Available" radius={[4, 4, 0, 0]} />
              <Bar dataKey="occupied" fill={colors[0]} name="Occupied" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div>
        <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">Current Admissions</h2>
        <DataTable
          columns={[
            { key: 'patient_nbr', header: 'Patient', render: (r) => <Link to={`/patients/${r.patient_nbr}`} className="font-medium text-blue-600 hover:underline dark:text-blue-400">{r.patient_nbr}</Link> },
            { key: 'hospital', header: 'Hospital' },
            { key: 'ward', header: 'Ward' },
            { key: 'bed_number', header: 'Bed' },
            { key: 'admission_date', header: 'Admission Date', render: (r) => format(new Date(r.admission_date), 'MMM d, yyyy') },
            { key: 'status', header: 'Status', render: (r) => <AdmissionStatusBadge status={r.status} /> },
          ]}
          data={current_admissions}
          rowKey={(r) => r.encounter_id}
        />
      </div>

      <div>
        <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">Transfers</h2>
        <DataTable
          columns={[
            { key: 'patient_nbr', header: 'Patient' },
            { key: 'source_hospital', header: 'From' },
            { key: 'destination_hospital', header: 'To' },
            { key: 'status', header: 'Status', render: (r) => <TransferStatusBadge status={r.status} /> },
          ]}
          data={transfers}
          rowKey={(r) => r.id}
        />
      </div>
    </div>
  )
}
