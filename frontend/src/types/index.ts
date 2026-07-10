export type Role = 'administrator' | 'bed_manager' | 'ward_doctor' | 'head_of_quality'

export interface User {
  id: number
  first_name: string
  last_name: string
  email: string
  role: Role
  hospital_id: number | null
  is_active?: boolean
  created_at?: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: User
}

export interface Hospital {
  id: number
  name: string
  address?: string
  city?: string
  phone?: string
  total_beds?: number
}

export interface Department {
  id: number
  name: string
  hospital_id: number
  hospital?: string
}

export interface Ward {
  id: number
  name: string
  department_id: number
  hospital_id: number
  department?: string
  hospital?: string
  bed_count?: number
}

export type BedStatus = 'Available' | 'Occupied' | 'Reserved' | 'Cleaning' | 'Maintenance'

export interface Bed {
  id: number
  bed_number: string
  ward_id: number
  ward?: string
  hospital_id: number
  hospital?: string
  status: BedStatus
  patient_nbr?: string | null
  encounter_id?: number | null
}

export interface Patient {
  patient_nbr: string
  race?: string
  gender?: string
  age?: string
  hospital?: string
  ward?: string
  admissions?: PatientAdmissionSummary[]
  high_readmission_risk?: boolean
}

export interface PatientAdmissionSummary {
  encounter_id: number
  hospital: string
  ward: string
  admission_date: string
  discharge_date?: string | null
  status: string
  diag_1?: string
  diag_2?: string
  diag_3?: string
  num_lab_procedures?: number
  num_medications?: number
  number_outpatient?: number
  number_emergency?: number
  number_inpatient?: number
  A1Cresult?: string
  insulin?: string
  diabetesMed?: string
  clinical_notes?: string
  discharge_summary?: string
  follow_up_date?: string | null
  follow_up_completed?: boolean
}

export type AdmissionStatus = 'Waiting' | 'Admitted' | 'Discharged'

export interface Admission {
  encounter_id: number
  patient_nbr: string
  hospital: string
  hospital_id?: number
  ward: string
  ward_id?: number
  bed_number?: string
  admission_date: string
  discharge_date?: string | null
  status: AdmissionStatus
  diag_1?: string
  diag_2?: string
  diag_3?: string
  num_lab_procedures?: number
  num_medications?: number
  number_outpatient?: number
  number_emergency?: number
  number_inpatient?: number
  A1Cresult?: string
  insulin?: string
  diabetesMed?: string
  clinical_notes?: string
  discharge_summary?: string
  follow_up_date?: string | null
  follow_up_completed?: boolean
}

export interface NewConsultationPayload {
  patient_nbr?: number
  race?: string
  gender?: string
  age?: string
  hospital_id: number
  admission_type_id?: number
  admission_source_id?: number
  reason?: string
}

export type TransferStatus = 'Pending' | 'Approved' | 'Rejected' | 'Completed'

export interface Transfer {
  id: number
  patient_nbr: string
  encounter_id: number
  source_hospital: string
  source_hospital_id?: number
  destination_hospital: string
  destination_hospital_id?: number
  reason: string
  status: TransferStatus
  created_at: string
}

export interface Notification {
  id: number
  title: string
  message: string
  is_read: boolean
  created_at: string
  link?: string
}

export interface SearchResult {
  type: 'patient' | 'encounter' | 'hospital' | 'ward' | 'bed'
  id: string | number
  label: string
  subtitle?: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export interface BedManagerDashboard {
  summary: {
    total_beds: number
    available_beds: number
    occupied_beds: number
    cleaning_beds: number
    patients_waiting: number
    expected_discharges_today: number
  }
  charts: {
    occupancy_by_status: { status: string; count: number }[]
    beds_by_hospital: { hospital: string; total: number; available: number; occupied: number }[]
    beds_by_ward: { ward: string; hospital: string; total: number; available: number; occupied: number }[]
  }
  current_admissions: {
    encounter_id: number
    patient_nbr: string
    hospital: string
    ward: string
    bed_number: string
    admission_date: string
    status: string
  }[]
  transfers: {
    id: number
    patient_nbr: string
    source_hospital: string
    destination_hospital: string
    status: string
  }[]
}

export interface WardDoctorDashboard {
  summary: {
    total_patients: number
    new_admissions_today: number
    pending_discharges: number
    pending_follow_ups: number
  }
  patients: {
    encounter_id: number
    patient_nbr: string
    hospital: string
    ward: string
    bed_number: string
    admission_date: string
    status: string
    diag_1?: string
  }[]
}

export interface HeadOfQualityDashboard {
  kpis: {
    total_admissions: number
    total_discharges: number
    bed_occupancy_pct: number
    avg_length_of_stay: number
    readmission_rate_pct: number
    total_transfers: number
  }
  charts: {
    monthly_admissions: { month: string; count: number }[]
    monthly_discharges: { month: string; count: number }[]
    readmission_trend: { month: string; rate: number }[]
    hospital_comparison: { hospital: string; admissions: number; occupancy_pct: number; avg_los: number }[]
    length_of_stay_distribution: { bucket: string; count: number }[]
  }
}

export interface AdministratorDashboard {
  summary: {
    total_hospitals: number
    total_users: number
    total_beds: number
    active_patients: number
  }
  hospitals: Hospital[]
  recent_users: User[]
}

export type ReportType = 'admissions' | 'discharges' | 'bed-utilization' | 'transfers' | 'readmissions'

export interface ReportData {
  rows: Record<string, string | number>[]
  chart: { label: string; value: number }[]
  columns: string[]
}

export interface Lookups {
  admission_type: Record<string, string>
  discharge_disposition: Record<string, string>
  admission_source: Record<string, string>
}
