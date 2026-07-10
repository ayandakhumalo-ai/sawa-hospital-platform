import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { queryClient } from '@/lib/queryClient'
import { AppLayout } from '@/components/layout/AppLayout'
import { AuthGuard } from '@/components/guards/AuthGuard'
import { RoleGuard } from '@/components/guards/RoleGuard'

import Login from '@/pages/Auth/Login'
import ForgotPassword from '@/pages/Auth/ForgotPassword'
import Profile from '@/pages/Auth/Profile'
import Dashboard from '@/pages/Dashboard/Dashboard'
import PatientsList from '@/pages/Patients/PatientsList'
import PatientDetail from '@/pages/Patients/PatientDetail'
import AdmissionsList from '@/pages/Admissions/AdmissionsList'
import BedManagement from '@/pages/Beds/BedManagement'
import Transfers from '@/pages/Transfers/Transfers'
import Hospitals from '@/pages/Hospitals/Hospitals'
import Reports from '@/pages/Reports/Reports'
import Notifications from '@/pages/Notifications/Notifications'
import Users from '@/pages/Users/Users'
import Settings from '@/pages/Settings/Settings'

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route element={<AuthGuard />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/patients" element={<PatientsList />} />
              <Route path="/patients/:patientNbr" element={<PatientDetail />} />
              <Route path="/admissions" element={<AdmissionsList />} />
              <Route path="/beds" element={<BedManagement />} />
              <Route path="/transfers" element={<Transfers />} />
              <Route path="/hospitals" element={<Hospitals />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/settings" element={<Settings />} />

              <Route element={<RoleGuard allow={['administrator']} />}>
                <Route path="/users" element={<Users />} />
              </Route>
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
