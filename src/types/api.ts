export type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';

export type AppointmentTypeCode =
  | 'INITIAL_CONSULTATION'
  | 'FOLLOW_UP'
  | 'DENTAL_EXAMINATION'
  | 'CLEANING'
  | 'ROOT_CANAL'
  | 'EXTRACTION'
  | 'OTHER_PROCEDURE';

export type AppointmentStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'IN_CONSULTATION'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type InvoiceStatus =
  | 'DRAFT'
  | 'ISSUED'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'OVERDUE'
  | 'VOID'
  | 'REFUNDED';

export interface Branch {
  id: string;
  code: string;
  name: string;
  type: 'MAIN' | 'CLINIC' | 'SATELLITE';
  phone?: string | null;
  email?: string | null;
  address: string;
  city: string;
  state?: string | null;
  country: string;
  timezone: string;
  operating_hours?: Record<string, unknown> | null;
  is_headquarters: boolean;
}

export interface DoctorBranch {
  branch_id: string;
  consultation_fee: number;
  slot_duration_minutes: number;
  is_primary: boolean;
  branch?: { id: string; code: string; name: string; city: string };
}

export interface DoctorSchedule {
  branch_id: string;
  day_of_week: number;
  is_working: boolean;
  start_time: string;
  end_time: string;
  slot_duration_minutes: number;
}

export interface Doctor {
  id: string;
  doctor_code: string;
  first_name: string;
  last_name: string;
  qualifications: string;
  specialization: string;
  experience_years?: number | null;
  default_consultation_fee: number;
  bio?: string | null;
  status: string;
  doctor_branches: DoctorBranch[];
  doctor_schedules?: DoctorSchedule[];
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  startIso: string;
  endIso: string;
  status: 'AVAILABLE' | 'BOOKED' | 'BREAK' | 'ON_LEAVE';
}

export interface PatientSummary {
  id: string;
  patient_code: string;
  first_name: string;
  last_name: string;
  phone: string;
  email?: string | null;
  date_of_birth: string;
  gender: Gender;
  address?: string | null;
  city?: string | null;
  blood_group?: string | null;
  medical_history?: Record<string, unknown> | null;
  dental_history?: Record<string, unknown> | null;
  registered_branch_id?: string;
  registered_branch?: { id: string; name: string; code: string; city: string } | null;
}

export interface PatientContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  email?: string | null;
  is_emergency: boolean;
  is_primary: boolean;
}

export interface Appointment {
  id: string;
  appointment_code: string;
  branch_id: string;
  doctor_id: string;
  type: AppointmentTypeCode;
  status: AppointmentStatus;
  is_walk_in: boolean;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  reason?: string | null;
  notes?: string | null;
  cancellation_reason?: string | null;
  cancelled_at?: string | null;
  branch?: {
    id: string;
    code: string;
    name: string;
    city: string;
    address?: string;
    phone?: string | null;
  };
  doctor?: {
    id: string;
    doctor_code: string;
    first_name: string;
    last_name: string;
    specialization: string;
    qualifications?: string;
  };
}

export interface PrescriptionItem {
  id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration: string;
  route?: string | null;
  instructions?: string | null;
}

export interface Prescription {
  id: string;
  prescription_code: string;
  diagnosis?: string | null;
  notes?: string | null;
  issued_at: string;
  branch?: { id: string; name: string; code: string; city: string; phone?: string | null; address?: string };
  doctor?: {
    id: string;
    doctor_code?: string;
    first_name: string;
    last_name: string;
    qualifications?: string;
    specialization?: string;
  };
  items: PrescriptionItem[];
}

export interface Consultation {
  id: string;
  chief_complaint: string;
  clinical_findings?: string | null;
  diagnosis?: string | null;
  vitals?: Record<string, unknown> | null;
  procedures_performed?: unknown[] | null;
  follow_up_notes?: string | null;
  next_visit_date?: string | null;
  created_at: string;
  branch?: { id: string; name: string; city: string };
  doctor?: { id: string; first_name: string; last_name: string; specialization: string };
}

export interface PatientDocument {
  id: string;
  title: string;
  category: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  notes?: string | null;
  createdAt: string;
  branch?: { id: string; name: string };
  signedUrl: string | null;
}

export interface TreatmentPlanItem {
  id: string;
  procedure_name: string;
  tooth_number?: string | null;
  surface?: string | null;
  estimated_fee: number;
  discount: number;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  completed_at?: string | null;
  notes?: string | null;
}

export interface TreatmentPlan {
  id: string;
  title: string;
  status: string;
  estimated_total: number;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  branch?: { id: string; name: string; city: string };
  doctor?: { id: string; first_name: string; last_name: string; specialization?: string };
  items: TreatmentPlanItem[];
}

export interface InvoiceItem {
  id: string;
  description: string;
  tooth_number?: string | null;
  quantity: number;
  unit_price: number;
  discount: number;
  line_total: number;
}

export interface Invoice {
  id: string;
  invoice_code: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid_amount: number;
  balance_due: number;
  status: InvoiceStatus;
  due_date?: string | null;
  notes?: string | null;
  created_at: string;
  branch?: { id: string; name: string; code: string; city: string };
  items: InvoiceItem[];
}

export interface PaymentRecord {
  id: string;
  invoice_id: string;
  amount: number;
  method: string;
  reference_number?: string | null;
  is_refund: boolean;
  notes?: string | null;
  paid_at: string;
}

export interface PatientNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown> | null;
  is_read: boolean;
  read_at?: string | null;
  created_at: string;
}

export interface DashboardPayload {
  patient: PatientSummary;
  nextAppointment: Appointment | null;
  upcomingAppointments: Appointment[];
  recentPrescriptions: Prescription[];
  activeTreatmentPlans: TreatmentPlan[];
  outstandingBalance: number;
  unpaidInvoicesCount: number;
  unreadNotificationsCount: number;
}
