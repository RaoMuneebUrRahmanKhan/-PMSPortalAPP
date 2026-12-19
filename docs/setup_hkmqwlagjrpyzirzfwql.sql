-- DaVinci Dental PMS — Supabase PostgreSQL Initial Schema (Phases 1–7)
-- Matches prisma/schema.prisma (Phases 1–2) and extends with Phases 3–7 clinical,
-- notification, billing, laboratory, pharmacy, and inventory tables.

-- ============================================================================
-- Enums
-- ============================================================================

create type tooth_numbering_system as enum ('FDI', 'UNIVERSAL');
create type branch_type as enum ('MAIN', 'CLINIC', 'SATELLITE');
create type user_status as enum ('ACTIVE', 'INACTIVE', 'SUSPENDED');
create type role_scope as enum ('ORGANIZATION', 'BRANCH');
create type permission_action as enum ('VIEW', 'CREATE', 'EDIT', 'DELETE', 'EXPORT', 'MANAGE');

create type gender as enum ('MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY');
create type patient_status as enum ('ACTIVE', 'INACTIVE');
create type document_category as enum (
  'XRAY',
  'LAB_REPORT',
  'CONSENT_FORM',
  'PRESCRIPTION',
  'ID_PROOF',
  'CLINICAL_PHOTO',
  'OTHER'
);
create type doctor_status as enum ('ACTIVE', 'INACTIVE', 'ON_LEAVE');
create type leave_type as enum ('ANNUAL', 'SICK', 'CONFERENCE', 'EMERGENCY', 'OTHER');
create type leave_status as enum ('APPROVED', 'PENDING', 'CANCELLED');
create type appointment_type_code as enum (
  'INITIAL_CONSULTATION',
  'FOLLOW_UP',
  'DENTAL_EXAMINATION',
  'CLEANING',
  'ROOT_CANAL',
  'EXTRACTION',
  'OTHER_PROCEDURE'
);
create type appointment_status as enum (
  'SCHEDULED',
  'CONFIRMED',
  'CHECKED_IN',
  'IN_CONSULTATION',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW'
);

-- Phase 3–7 Enums
create type tooth_condition as enum (
  'HEALTHY',
  'CARIES',
  'FILLED',
  'CROWN',
  'ROOT_CANAL',
  'EXTRACTED',
  'MISSING',
  'IMPLANT',
  'BRIDGE',
  'FRACTURED',
  'IMPACT_TOOTH'
);
create type treatment_plan_status as enum ('DRAFT', 'PROPOSED', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
create type treatment_item_status as enum ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
create type notification_channel as enum ('WHATSAPP', 'SMS', 'EMAIL');
create type notification_status as enum ('PENDING', 'SENT', 'DELIVERED', 'FAILED');
create type invoice_status as enum ('DRAFT', 'ISSUED', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'VOID', 'REFUNDED');
create type payment_method as enum ('CASH', 'CARD', 'BANK_TRANSFER', 'ONLINE', 'INSURANCE');
create type lab_order_status as enum ('ORDERED', 'IN_PROGRESS', 'TRIAL_READY', 'RECEIVED', 'DELIVERED_TO_PATIENT', 'CANCELLED');

-- ============================================================================
-- Phase 1: Organization & Multi-Branch Core
-- ============================================================================

create table public.organizations (
  id text primary key,
  name text not null,
  slug text not null unique,
  code text not null unique,
  currency text not null default 'PKR',
  timezone text not null default 'Asia/Karachi',
  tooth_numbering_system tooth_numbering_system not null default 'FDI',
  phone text,
  email text,
  website text,
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.branches (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  code text not null,
  name text not null,
  type branch_type not null default 'CLINIC',
  phone text,
  email text,
  address text not null,
  city text not null,
  state text,
  postal_code text,
  country text not null default 'Pakistan',
  timezone text not null default 'Asia/Karachi',
  operating_hours jsonb,
  is_headquarters boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, code)
);
create index idx_branches_org_active on public.branches (organization_id, is_active);
create index idx_branches_city on public.branches (city);

-- ============================================================================
-- Phase 1: Staff Users, Sessions, Login History & RBAC
-- ============================================================================

create table public.users (
  id text primary key,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  organization_id text not null references public.organizations(id) on delete restrict,
  employee_code text not null,
  email text not null unique,
  password_hash text not null,
  first_name text not null,
  last_name text not null,
  phone text,
  job_title text,
  avatar_url text,
  status user_status not null default 'ACTIVE',
  all_branches_access boolean not null default false,
  default_branch_id text references public.branches(id) on delete set null,
  last_login_at timestamptz,
  password_changed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, employee_code)
);
create index idx_users_org_status on public.users (organization_id, status);

create table public.user_sessions (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  token_id text not null unique,
  active_branch_id text references public.branches(id) on delete set null,
  ip_address text,
  user_agent text,
  last_active_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_user_sessions_user_revoked on public.user_sessions (user_id, revoked_at);
create index idx_user_sessions_expires on public.user_sessions (expires_at);

create table public.login_history (
  id text primary key,
  organization_id text references public.organizations(id) on delete set null,
  user_id text references public.users(id) on delete set null,
  email text not null,
  success boolean not null,
  failure_reason text,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index idx_login_history_user_created on public.login_history (user_id, created_at);
create index idx_login_history_email_created on public.login_history (email, created_at);

create table public.roles (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  code text not null,
  name text not null,
  description text,
  scope role_scope not null default 'BRANCH',
  is_system boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, code),
  unique (organization_id, name)
);
create index idx_roles_org_active on public.roles (organization_id, is_active);

create table public.permissions (
  id text primary key,
  module text not null,
  action permission_action not null,
  code text not null unique,
  description text not null,
  created_at timestamptz not null default now(),
  unique (module, action)
);

create table public.role_permissions (
  role_id text not null references public.roles(id) on delete cascade,
  permission_id text not null references public.permissions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

create table public.user_roles (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  role_id text not null references public.roles(id) on delete restrict,
  branch_id text references public.branches(id) on delete cascade,
  assigned_by_id text,
  created_at timestamptz not null default now()
);
create index idx_user_roles_user_branch on public.user_roles (user_id, branch_id);
create index idx_user_roles_role on public.user_roles (role_id);

create table public.user_branches (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  branch_id text not null references public.branches(id) on delete restrict,
  is_primary boolean not null default false,
  is_active boolean not null default true,
  assigned_by_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, branch_id)
);
create index idx_user_branches_branch_active on public.user_branches (branch_id, is_active);

create table public.audit_logs (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  branch_id text references public.branches(id) on delete set null,
  actor_user_id text references public.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  previous_values jsonb,
  new_values jsonb,
  metadata jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index idx_audit_logs_org_created on public.audit_logs (organization_id, created_at desc);
create index idx_audit_logs_branch_created on public.audit_logs (branch_id, created_at desc);
create index idx_audit_logs_entity on public.audit_logs (entity_type, entity_id);

create table public.sequence_counters (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  key text not null,
  prefix text not null,
  current_value integer not null default 0,
  padding integer not null default 4,
  updated_at timestamptz not null default now(),
  unique (organization_id, key)
);

-- ============================================================================
-- Phase 2: Patients, Doctors & Appointments
-- ============================================================================

create table public.patients (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  patient_code text not null,
  registered_branch_id text not null references public.branches(id) on delete restrict,
  first_name text not null,
  last_name text not null,
  date_of_birth timestamptz not null,
  gender gender not null,
  phone text not null,
  normalized_phone text not null,
  email text,
  address text,
  city text,
  blood_group text,
  status patient_status not null default 'ACTIVE',
  medical_history jsonb,
  dental_history jsonb,
  notes text,
  registered_at timestamptz not null default now(),
  created_by_id text references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, patient_code)
);
create index idx_patients_org_phone on public.patients (organization_id, normalized_phone);
create index idx_patients_org_name on public.patients (organization_id, last_name, first_name);
create index idx_patients_branch on public.patients (registered_branch_id);

create table public.patient_contacts (
  id text primary key,
  patient_id text not null references public.patients(id) on delete cascade,
  name text not null,
  relationship text not null,
  phone text not null,
  email text,
  is_emergency boolean not null default true,
  is_primary boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_patient_contacts_patient on public.patient_contacts (patient_id);

create table public.patient_branch_access (
  id text primary key,
  patient_id text not null references public.patients(id) on delete cascade,
  branch_id text not null references public.branches(id) on delete restrict,
  is_home_branch boolean not null default false,
  first_visit_at timestamptz not null default now(),
  last_visit_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (patient_id, branch_id)
);
create index idx_patient_branch_access_branch on public.patient_branch_access (branch_id, last_visit_at desc);

create table public.patient_documents (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  patient_id text not null references public.patients(id) on delete cascade,
  branch_id text not null references public.branches(id) on delete restrict,
  uploaded_by_id text references public.users(id) on delete set null,
  title text not null,
  category document_category not null default 'OTHER',
  file_name text not null,
  stored_key text not null unique,
  mime_type text not null,
  file_size_bytes integer not null,
  notes text,
  created_at timestamptz not null default now()
);
create index idx_patient_documents_patient on public.patient_documents (patient_id, created_at desc);
create index idx_patient_documents_branch on public.patient_documents (branch_id, created_at desc);

create table public.doctors (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  user_id text unique references public.users(id) on delete set null,
  doctor_code text not null,
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null,
  qualifications text not null,
  specialization text not null,
  license_number text,
  experience_years integer,
  default_consultation_fee integer not null default 2500,
  bio text,
  status doctor_status not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, doctor_code),
  unique (organization_id, email)
);
create index idx_doctors_org_status on public.doctors (organization_id, status);

create table public.doctor_branches (
  id text primary key,
  doctor_id text not null references public.doctors(id) on delete cascade,
  branch_id text not null references public.branches(id) on delete restrict,
  consultation_fee integer not null,
  slot_duration_minutes integer not null default 30,
  is_primary boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (doctor_id, branch_id)
);
create index idx_doctor_branches_branch_active on public.doctor_branches (branch_id, is_active);

create table public.doctor_schedules (
  id text primary key,
  doctor_id text not null references public.doctors(id) on delete cascade,
  branch_id text not null references public.branches(id) on delete cascade,
  day_of_week integer not null,
  is_working boolean not null default true,
  start_time text not null,
  end_time text not null,
  break_start_time text,
  break_end_time text,
  slot_duration_minutes integer not null default 30,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (doctor_id, branch_id, day_of_week)
);

create table public.doctor_leaves (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  doctor_id text not null references public.doctors(id) on delete cascade,
  branch_id text references public.branches(id) on delete set null,
  start_date timestamptz not null,
  end_date timestamptz not null,
  leave_type leave_type not null default 'ANNUAL',
  status leave_status not null default 'APPROVED',
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_doctor_leaves_doctor_dates on public.doctor_leaves (doctor_id, start_date, end_date);

create table public.appointment_types (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  code appointment_type_code not null,
  name text not null,
  default_duration_minutes integer not null default 30,
  color_hex text not null default '#0d9488',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, code)
);

create table public.appointments (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  appointment_code text not null,
  branch_id text not null references public.branches(id) on delete restrict,
  patient_id text not null references public.patients(id) on delete restrict,
  doctor_id text not null references public.doctors(id) on delete restrict,
  appointment_type_id text references public.appointment_types(id) on delete set null,
  type appointment_type_code not null default 'INITIAL_CONSULTATION',
  status appointment_status not null default 'SCHEDULED',
  is_walk_in boolean not null default false,
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  duration_minutes integer not null,
  reason text,
  notes text,
  cancellation_reason text,
  cancelled_at timestamptz,
  cancelled_by_id text references public.users(id) on delete set null,
  checked_in_at timestamptz,
  completed_at timestamptz,
  created_by_id text references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, appointment_code)
);
create index idx_appointments_branch_start on public.appointments (branch_id, scheduled_start);
create index idx_appointments_doctor_range on public.appointments (doctor_id, scheduled_start, scheduled_end);
create index idx_appointments_patient_start on public.appointments (patient_id, scheduled_start);

create table public.appointment_status_history (
  id text primary key,
  appointment_id text not null references public.appointments(id) on delete cascade,
  from_status appointment_status,
  to_status appointment_status not null,
  reason text,
  changed_by_id text references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_appointment_status_history_apt on public.appointment_status_history (appointment_id, created_at);

-- ============================================================================
-- Phase 3: Dental EMR, Odontogram, Treatment Plans & Prescriptions
-- ============================================================================

create table public.consultations (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  branch_id text not null references public.branches(id) on delete restrict,
  patient_id text not null references public.patients(id) on delete cascade,
  doctor_id text not null references public.doctors(id) on delete restrict,
  appointment_id text references public.appointments(id) on delete set null,
  chief_complaint text not null,
  clinical_findings text,
  diagnosis text,
  vitals jsonb,
  procedures_performed jsonb,
  follow_up_notes text,
  next_visit_date timestamptz,
  created_by_id text references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_consultations_patient on public.consultations (patient_id, created_at desc);
create index idx_consultations_branch on public.consultations (branch_id, created_at desc);

create table public.odontogram_entries (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  branch_id text not null references public.branches(id) on delete restrict,
  patient_id text not null references public.patients(id) on delete cascade,
  doctor_id text references public.doctors(id) on delete set null,
  tooth_number text not null,
  surface text,
  condition tooth_condition not null default 'HEALTHY',
  notes text,
  recorded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_odontogram_patient_tooth on public.odontogram_entries (patient_id, tooth_number);

create table public.treatment_plans (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  branch_id text not null references public.branches(id) on delete restrict,
  patient_id text not null references public.patients(id) on delete cascade,
  doctor_id text not null references public.doctors(id) on delete restrict,
  title text not null,
  status treatment_plan_status not null default 'DRAFT',
  estimated_total integer not null default 0,
  notes text,
  created_by_id text references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_treatment_plans_patient on public.treatment_plans (patient_id, created_at desc);

create table public.treatment_plan_items (
  id text primary key,
  treatment_plan_id text not null references public.treatment_plans(id) on delete cascade,
  procedure_name text not null,
  tooth_number text,
  surface text,
  estimated_fee integer not null default 0,
  discount integer not null default 0,
  status treatment_item_status not null default 'PLANNED',
  appointment_id text references public.appointments(id) on delete set null,
  completed_at timestamptz,
  notes text
);
create index idx_treatment_plan_items_plan on public.treatment_plan_items (treatment_plan_id);

create table public.prescriptions (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  branch_id text not null references public.branches(id) on delete restrict,
  prescription_code text not null,
  patient_id text not null references public.patients(id) on delete cascade,
  doctor_id text not null references public.doctors(id) on delete restrict,
  consultation_id text references public.consultations(id) on delete set null,
  diagnosis text,
  notes text,
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (organization_id, prescription_code)
);
create index idx_prescriptions_patient on public.prescriptions (patient_id, issued_at desc);

create table public.prescription_items (
  id text primary key,
  prescription_id text not null references public.prescriptions(id) on delete cascade,
  medication_name text not null,
  dosage text not null,
  frequency text not null,
  duration text not null,
  route text default 'Oral',
  instructions text
);
create index idx_prescription_items_rx on public.prescription_items (prescription_id);

-- ============================================================================
-- Phase 4: Notifications & Reminders
-- ============================================================================

create table public.notification_templates (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  code text not null,
  name text not null,
  channel notification_channel not null,
  subject text,
  body text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, code, channel)
);

create table public.notification_logs (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  branch_id text not null references public.branches(id) on delete restrict,
  patient_id text references public.patients(id) on delete set null,
  appointment_id text references public.appointments(id) on delete set null,
  channel notification_channel not null,
  recipient text not null,
  message text not null,
  status notification_status not null default 'PENDING',
  provider_message_id text,
  error_message text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_notification_logs_branch on public.notification_logs (branch_id, created_at desc);

-- ============================================================================
-- Phase 5: Billing & Payments
-- ============================================================================

create table public.invoices (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  branch_id text not null references public.branches(id) on delete restrict,
  invoice_code text not null,
  patient_id text not null references public.patients(id) on delete restrict,
  appointment_id text references public.appointments(id) on delete set null,
  treatment_plan_id text references public.treatment_plans(id) on delete set null,
  subtotal integer not null default 0,
  discount integer not null default 0,
  tax integer not null default 0,
  total integer not null default 0,
  paid_amount integer not null default 0,
  balance_due integer not null default 0,
  status invoice_status not null default 'ISSUED',
  due_date timestamptz,
  notes text,
  created_by_id text references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, invoice_code)
);
create index idx_invoices_branch_status on public.invoices (branch_id, status, created_at desc);
create index idx_invoices_patient on public.invoices (patient_id, created_at desc);

create table public.invoice_items (
  id text primary key,
  invoice_id text not null references public.invoices(id) on delete cascade,
  description text not null,
  tooth_number text,
  quantity integer not null default 1,
  unit_price integer not null,
  discount integer not null default 0,
  line_total integer not null
);
create index idx_invoice_items_invoice on public.invoice_items (invoice_id);

create table public.payments (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  branch_id text not null references public.branches(id) on delete restrict,
  invoice_id text not null references public.invoices(id) on delete restrict,
  patient_id text not null references public.patients(id) on delete restrict,
  amount integer not null,
  method payment_method not null default 'CASH',
  reference_number text,
  is_refund boolean not null default false,
  notes text,
  received_by_id text references public.users(id) on delete set null,
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index idx_payments_invoice on public.payments (invoice_id, paid_at desc);
create index idx_payments_branch on public.payments (branch_id, paid_at desc);

-- ============================================================================
-- Phase 6: Dental Laboratory, Pharmacy & Inventory
-- ============================================================================

create table public.lab_orders (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  branch_id text not null references public.branches(id) on delete restrict,
  lab_order_code text not null,
  patient_id text not null references public.patients(id) on delete restrict,
  doctor_id text not null references public.doctors(id) on delete restrict,
  lab_name text not null,
  work_type text not null,
  tooth_numbers text,
  shade text,
  material text,
  status lab_order_status not null default 'ORDERED',
  cost integer not null default 0,
  due_date timestamptz,
  delivered_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, lab_order_code)
);
create index idx_lab_orders_branch_status on public.lab_orders (branch_id, status);

create table public.inventory_items (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  sku text not null,
  name text not null,
  category text not null,
  is_medication boolean not null default false,
  unit text not null default 'pcs',
  reorder_level integer not null default 10,
  unit_cost integer not null default 0,
  selling_price integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, sku)
);

create table public.inventory_batches (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  branch_id text not null references public.branches(id) on delete restrict,
  item_id text not null references public.inventory_items(id) on delete cascade,
  batch_number text not null,
  quantity integer not null default 0,
  expiry_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_inventory_batches_branch_item on public.inventory_batches (branch_id, item_id);
-- DaVinci Dental PMS — Atomic PostgreSQL RPC Functions for Supabase
-- Replaces multi-statement Prisma $transaction blocks for sequence generation,
-- advisory-locked appointment booking, and atomic invoice payments.

create or replace function public.next_sequence_code(
  p_organization_id text,
  p_key text,
  p_fallback_prefix text,
  p_padding integer default 4
)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_prefix text;
  v_value integer;
  v_pad integer;
begin
  insert into public.sequence_counters (
    id, organization_id, key, prefix, current_value, padding, updated_at
  )
  values (
    gen_random_uuid()::text, p_organization_id, p_key, p_fallback_prefix, 1, p_padding, now()
  )
  on conflict (organization_id, key)
  do update set
    current_value = public.sequence_counters.current_value + 1,
    updated_at = now()
  returning prefix, current_value, padding
  into v_prefix, v_value, v_pad;

  return v_prefix || '-' || lpad(v_value::text, v_pad, '0');
end;
$$;

create or replace function public.book_appointment_atomic(
  p_id text,
  p_organization_id text,
  p_branch_id text,
  p_patient_id text,
  p_doctor_id text,
  p_appointment_type_id text,
  p_type appointment_type_code,
  p_is_walk_in boolean,
  p_scheduled_start timestamptz,
  p_scheduled_end timestamptz,
  p_duration_minutes integer,
  p_reason text,
  p_notes text,
  p_created_by_id text
)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_tz text;
  v_date_key text;
  v_lock_key text;
  v_conflict_code text;
  v_apt_code text;
begin
  select coalesce(timezone, 'Asia/Karachi')
  into v_tz
  from public.branches
  where id = p_branch_id and organization_id = p_organization_id;

  if not found then
    raise exception 'Branch not found for organization';
  end if;

  v_date_key := to_char(p_scheduled_start at time zone v_tz, 'YYYY-MM-DD');
  v_lock_key := 'davinci:apt:' || p_doctor_id || ':' || v_date_key;
  perform pg_advisory_xact_lock(hashtext(v_lock_key));

  -- Check doctor double-booking across all branches
  select appointment_code into v_conflict_code
  from public.appointments
  where organization_id = p_organization_id
    and doctor_id = p_doctor_id
    and status not in ('CANCELLED', 'NO_SHOW')
    and scheduled_start < p_scheduled_end
    and scheduled_end > p_scheduled_start
  limit 1;

  if v_conflict_code is not null then
    raise exception 'CONFLICT: Doctor already has overlapping appointment %', v_conflict_code;
  end if;

  -- Check patient overlap
  select appointment_code into v_conflict_code
  from public.appointments
  where organization_id = p_organization_id
    and patient_id = p_patient_id
    and status not in ('CANCELLED', 'NO_SHOW')
    and scheduled_start < p_scheduled_end
    and scheduled_end > p_scheduled_start
  limit 1;

  if v_conflict_code is not null then
    raise exception 'CONFLICT: Patient already has overlapping appointment %', v_conflict_code;
  end if;

  v_apt_code := public.next_sequence_code(p_organization_id, 'APPOINTMENT', 'APT', 6);

  insert into public.appointments (
    id, organization_id, appointment_code, branch_id, patient_id, doctor_id,
    appointment_type_id, type, status, is_walk_in, scheduled_start, scheduled_end,
    duration_minutes, reason, notes, created_by_id
  )
  values (
    p_id, p_organization_id, v_apt_code, p_branch_id, p_patient_id, p_doctor_id,
    p_appointment_type_id, p_type, 'SCHEDULED', p_is_walk_in, p_scheduled_start, p_scheduled_end,
    p_duration_minutes, p_reason, p_notes, p_created_by_id
  );

  insert into public.appointment_status_history (
    id, appointment_id, from_status, to_status, changed_by_id
  )
  values (
    gen_random_uuid()::text, p_id, null, 'SCHEDULED', p_created_by_id
  );

  return v_apt_code;
end;
$$;
-- DaVinci Dental PMS — Row-Level Security (RLS) Policies
-- Defense-in-depth multi-tenant & multi-branch isolation on Supabase Postgres.
-- Follows Supabase RLS best practices:
--   - Uses `TO authenticated` (never deprecated auth.role())
--   - Wraps auth.uid() in `(select auth.uid())` for initPlan caching
--   - Includes both USING and WITH CHECK on UPDATE policies
--   - Keeps SECURITY DEFINER helper in non-exposed `private` schema with auth.uid() check

create schema if not exists private;

create or replace function private.current_user_org_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select u.organization_id
  from public.users u
  where u.auth_user_id = (select auth.uid())
    and u.status = 'ACTIVE'
  limit 1;
$$;

create or replace function private.user_has_branch_access(p_branch_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users u
    where u.auth_user_id = (select auth.uid())
      and u.status = 'ACTIVE'
      and (
        u.all_branches_access = true
        or exists (
          select 1
          from public.user_branches ub
          where ub.user_id = u.id
            and ub.branch_id = p_branch_id
            and ub.is_active = true
        )
      )
  );
$$;

-- Enable RLS on all public tables
alter table public.organizations enable row level security;
alter table public.branches enable row level security;
alter table public.users enable row level security;
alter table public.user_sessions enable row level security;
alter table public.login_history enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_branches enable row level security;
alter table public.audit_logs enable row level security;
alter table public.sequence_counters enable row level security;
alter table public.patients enable row level security;
alter table public.patient_contacts enable row level security;
alter table public.patient_branch_access enable row level security;
alter table public.patient_documents enable row level security;
alter table public.doctors enable row level security;
alter table public.doctor_branches enable row level security;
alter table public.doctor_schedules enable row level security;
alter table public.doctor_leaves enable row level security;
alter table public.appointment_types enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_status_history enable row level security;
alter table public.consultations enable row level security;
alter table public.odontogram_entries enable row level security;
alter table public.treatment_plans enable row level security;
alter table public.treatment_plan_items enable row level security;
alter table public.prescriptions enable row level security;
alter table public.prescription_items enable row level security;
alter table public.notification_templates enable row level security;
alter table public.notification_logs enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.payments enable row level security;
alter table public.lab_orders enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_batches enable row level security;

-- Organization-scoped read policies
create policy "org_select" on public.organizations
  for select to authenticated
  using (id = private.current_user_org_id());

create policy "branches_select" on public.branches
  for select to authenticated
  using (organization_id = private.current_user_org_id());

create policy "permissions_select" on public.permissions
  for select to authenticated
  using (true);

create policy "patients_org_select" on public.patients
  for select to authenticated
  using (organization_id = private.current_user_org_id());

create policy "patients_branch_insert" on public.patients
  for insert to authenticated
  with check (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(registered_branch_id)
  );

create policy "patients_org_update" on public.patients
  for update to authenticated
  using (organization_id = private.current_user_org_id())
  with check (organization_id = private.current_user_org_id());

-- Branch-scoped clinical & operational policies
create policy "appointments_branch_select" on public.appointments
  for select to authenticated
  using (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  );

create policy "appointments_branch_insert" on public.appointments
  for insert to authenticated
  with check (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  );

create policy "appointments_branch_update" on public.appointments
  for update to authenticated
  using (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  )
  with check (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  );

create policy "consultations_branch_select" on public.consultations
  for select to authenticated
  using (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  );

create policy "consultations_branch_insert" on public.consultations
  for insert to authenticated
  with check (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  );

create policy "odontogram_branch_select" on public.odontogram_entries
  for select to authenticated
  using (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  );

create policy "prescriptions_branch_select" on public.prescriptions
  for select to authenticated
  using (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  );

create policy "invoices_branch_select" on public.invoices
  for select to authenticated
  using (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  );

create policy "payments_branch_select" on public.payments
  for select to authenticated
  using (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  );

create policy "lab_orders_branch_select" on public.lab_orders
  for select to authenticated
  using (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  );

create policy "inventory_batches_branch_select" on public.inventory_batches
  for select to authenticated
  using (
    organization_id = private.current_user_org_id()
    and private.user_has_branch_access(branch_id)
  );
-- Atomic Invoice Payment & Refund RPC for Supabase
create or replace function public.record_invoice_payment_atomic(
  p_payment_id text,
  p_organization_id text,
  p_invoice_id text,
  p_amount integer,
  p_method payment_method,
  p_reference_number text,
  p_is_refund boolean,
  p_notes text,
  p_received_by_id text
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_inv record;
  v_next_paid integer;
  v_balance_due integer;
  v_status invoice_status;
begin
  if p_amount <= 0 then
    raise exception 'VALIDATION: Payment amount must be greater than zero';
  end if;

  select * into v_inv
  from public.invoices
  where id = p_invoice_id and organization_id = p_organization_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Invoice not found';
  end if;

  if v_inv.status = 'VOID' then
    raise exception 'VALIDATION: Cannot record payment on a VOID invoice';
  end if;

  if p_is_refund then
    v_next_paid := v_inv.paid_amount - p_amount;
    if v_next_paid < 0 then
      raise exception 'VALIDATION: Refund amount exceeds total paid amount';
    end if;
  else
    v_next_paid := v_inv.paid_amount + p_amount;
    if v_next_paid > v_inv.total then
      raise exception 'VALIDATION: Payment amount exceeds remaining balance due';
    end if;
  end if;

  v_balance_due := greatest(0, v_inv.total - v_next_paid);

  if p_is_refund and v_next_paid = 0 then
    v_status := 'REFUNDED';
  elsif v_balance_due = 0 and v_inv.total > 0 then
    v_status := 'PAID';
  elsif v_next_paid > 0 then
    v_status := 'PARTIALLY_PAID';
  else
    v_status := 'ISSUED';
  end if;

  insert into public.payments (
    id, organization_id, branch_id, invoice_id, patient_id,
    amount, method, reference_number, is_refund, notes, received_by_id
  )
  values (
    p_payment_id, p_organization_id, v_inv.branch_id, p_invoice_id, v_inv.patient_id,
    p_amount, p_method, p_reference_number, p_is_refund, p_notes, p_received_by_id
  );

  update public.invoices
  set
    paid_amount = v_next_paid,
    balance_due = v_balance_due,
    status = v_status,
    updated_at = now()
  where id = p_invoice_id;

  return jsonb_build_object(
    'paymentId', p_payment_id,
    'invoiceId', p_invoice_id,
    'paidAmount', v_next_paid,
    'balanceDue', v_balance_due,
    'status', v_status
  );
end;
$$;
-- DaVinci Dental PMS — Patient Mobile Portal Migration (Phase 3)
-- Non-destructive extension to central Supabase PostgreSQL database.
-- Enables patient authentication, verified account linking, push tokens,
-- in-app notifications, feedback, and idempotency without altering staff workflows.

-- ============================================================================
-- 1. Patient Visibility Flags on Existing Clinical Tables
-- ============================================================================

alter table public.consultations
  add column if not exists patient_visible boolean not null default true;

alter table public.patient_documents
  add column if not exists patient_visible boolean not null default true;

-- ============================================================================
-- 2. Patient Accounts (1:1 Link to public.patients)
-- ============================================================================

create table if not exists public.patient_accounts (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  patient_id text not null unique references public.patients(id) on delete cascade,
  email text,
  phone text not null,
  normalized_phone text not null,
  password_hash text not null,
  is_email_verified boolean not null default false,
  is_phone_verified boolean not null default false,
  status user_status not null default 'ACTIVE',
  last_login_at timestamptz,
  password_changed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, normalized_phone)
);

create unique index if not exists idx_patient_accounts_org_email
  on public.patient_accounts (organization_id, lower(email))
  where email is not null;

create index if not exists idx_patient_accounts_patient
  on public.patient_accounts (patient_id);

-- ============================================================================
-- 3. Patient Sessions (Refresh Tokens & Device Tracking)
-- ============================================================================

create table if not exists public.patient_sessions (
  id text primary key,
  patient_account_id text not null references public.patient_accounts(id) on delete cascade,
  refresh_token_hash text not null unique,
  device_name text,
  platform text,
  ip_address text,
  user_agent text,
  last_active_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_patient_sessions_account_revoked
  on public.patient_sessions (patient_account_id, revoked_at);
create index if not exists idx_patient_sessions_expires
  on public.patient_sessions (expires_at);

-- ============================================================================
-- 4. OTP Verifications (Account Linking, Phone/Email Verify, Password Reset)
-- ============================================================================

create table if not exists public.patient_otp_verifications (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  target text not null,
  channel text not null check (channel in ('SMS', 'EMAIL', 'WHATSAPP')),
  purpose text not null check (purpose in ('REGISTER', 'LINK_ACCOUNT', 'RESET_PASSWORD', 'VERIFY_CONTACT')),
  code_hash text not null,
  patient_id text references public.patients(id) on delete cascade,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  expires_at timestamptz not null,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_patient_otp_target_purpose
  on public.patient_otp_verifications (organization_id, target, purpose, created_at desc);

-- ============================================================================
-- 5. Push Notification Tokens & In-App Patient Notification Center
-- ============================================================================

create table if not exists public.patient_push_tokens (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  patient_id text not null references public.patients(id) on delete cascade,
  expo_push_token text not null unique,
  platform text not null check (platform in ('ios', 'android')),
  device_id text,
  is_active boolean not null default true,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_patient_push_tokens_patient_active
  on public.patient_push_tokens (patient_id, is_active);

create table if not exists public.patient_notifications (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  patient_id text not null references public.patients(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  data jsonb,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_patient_notifications_patient_created
  on public.patient_notifications (patient_id, is_read, created_at desc);

-- ============================================================================
-- 6. Patient Feedback, Ratings & Support Requests
-- ============================================================================

create table if not exists public.patient_feedback (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete restrict,
  branch_id text references public.branches(id) on delete set null,
  patient_id text not null references public.patients(id) on delete cascade,
  appointment_id text references public.appointments(id) on delete set null,
  doctor_id text references public.doctors(id) on delete set null,
  category text not null check (category in ('APPOINTMENT', 'DOCTOR', 'CLINIC', 'SUGGESTION', 'SUPPORT')),
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  subject text,
  comment text not null,
  status text not null default 'OPEN' check (status in ('OPEN', 'REVIEWED', 'RESOLVED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_patient_feedback_org_created
  on public.patient_feedback (organization_id, created_at desc);
create index if not exists idx_patient_feedback_patient
  on public.patient_feedback (patient_id, created_at desc);

-- ============================================================================
-- 7. Mobile Idempotency Keys (Appointment Booking & Payment Safety)
-- ============================================================================

create table if not exists public.mobile_idempotency_keys (
  id text primary key,
  patient_id text not null references public.patients(id) on delete cascade,
  endpoint text not null,
  idempotency_key text not null,
  response_status integer not null,
  response_body jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (patient_id, endpoint, idempotency_key)
);

create index if not exists idx_mobile_idempotency_expires
  on public.mobile_idempotency_keys (expires_at);

-- ============================================================================
-- 8. Row-Level Security (Defense in Depth)
-- ============================================================================

alter table public.patient_accounts enable row level security;
alter table public.patient_sessions enable row level security;
alter table public.patient_otp_verifications enable row level security;
alter table public.patient_push_tokens enable row level security;
alter table public.patient_notifications enable row level security;
alter table public.patient_feedback enable row level security;
alter table public.mobile_idempotency_keys enable row level security;

-- Staff with active org membership can read patient feedback & notifications via portal
create policy "patient_feedback_org_select" on public.patient_feedback
  for select to authenticated
  using (organization_id = private.current_user_org_id());

create policy "patient_notifications_org_select" on public.patient_notifications
  for select to authenticated
  using (organization_id = private.current_user_org_id());
insert into public.organizations (id, name, slug, code, currency, timezone, tooth_numbering_system, phone, email, address) values ('org_davinci_pk', 'DaVinci Dental Clinics', 'davinci-dental', 'DAVINCI', 'PKR', 'Asia/Karachi', 'FDI', '+92-42-35710000', 'info@davincidental.pk', 'Gulberg III, Lahore, Pakistan') on conflict (id) do nothing;
insert into public.branches (id, organization_id, code, name, type, phone, email, address, city, is_headquarters, is_active) values
  ('branch_gulberg_hq', 'org_davinci_pk', 'DV-LHR-01', 'Gulberg III HQ', 'MAIN', '+92-42-35710001', 'gulberg@davincidental.pk', 'MM Alam Road, Gulberg III', 'Lahore', true, true),
  ('branch_dha_lhr', 'org_davinci_pk', 'DV-LHR-02', 'DHA Phase 6', 'CLINIC', '+92-42-35710002', 'dha@davincidental.pk', 'Sector C, DHA Phase 6', 'Lahore', false, true),
  ('branch_isb_f7', 'org_davinci_pk', 'DV-ISB-01', 'F-7 Markaz', 'CLINIC', '+92-51-2650001', 'islamabad@davincidental.pk', 'Jinnah Super, F-7 Markaz', 'Islamabad', false, true)
on conflict (id) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_dashboard_view', 'dashboard', 'VIEW', 'dashboard:view', 'View dashboard') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_branches_view', 'branches', 'VIEW', 'branches:view', 'View branches') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_branches_create', 'branches', 'CREATE', 'branches:create', 'Create branches') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_branches_edit', 'branches', 'EDIT', 'branches:edit', 'Edit branches') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_branches_delete', 'branches', 'DELETE', 'branches:delete', 'Delete / Deactivate branches') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_branches_manage', 'branches', 'MANAGE', 'branches:manage', 'Full Manage branches') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_users_view', 'users', 'VIEW', 'users:view', 'View staff & users') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_users_create', 'users', 'CREATE', 'users:create', 'Create staff & users') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_users_edit', 'users', 'EDIT', 'users:edit', 'Edit staff & users') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_users_delete', 'users', 'DELETE', 'users:delete', 'Delete / Deactivate staff & users') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_users_manage', 'users', 'MANAGE', 'users:manage', 'Full Manage staff & users') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_roles_view', 'roles', 'VIEW', 'roles:view', 'View roles & permissions') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_roles_create', 'roles', 'CREATE', 'roles:create', 'Create roles & permissions') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_roles_edit', 'roles', 'EDIT', 'roles:edit', 'Edit roles & permissions') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_roles_delete', 'roles', 'DELETE', 'roles:delete', 'Delete / Deactivate roles & permissions') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_roles_manage', 'roles', 'MANAGE', 'roles:manage', 'Full Manage roles & permissions') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_audit_logs_view', 'audit_logs', 'VIEW', 'audit_logs:view', 'View audit logs') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_audit_logs_export', 'audit_logs', 'EXPORT', 'audit_logs:export', 'Export audit logs') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_settings_view', 'settings', 'VIEW', 'settings:view', 'View settings') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_settings_edit', 'settings', 'EDIT', 'settings:edit', 'Edit settings') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_settings_manage', 'settings', 'MANAGE', 'settings:manage', 'Full Manage settings') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_patients_view', 'patients', 'VIEW', 'patients:view', 'View patients') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_patients_create', 'patients', 'CREATE', 'patients:create', 'Create patients') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_patients_edit', 'patients', 'EDIT', 'patients:edit', 'Edit patients') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_patients_delete', 'patients', 'DELETE', 'patients:delete', 'Delete / Deactivate patients') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_patients_export', 'patients', 'EXPORT', 'patients:export', 'Export patients') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_patients_manage', 'patients', 'MANAGE', 'patients:manage', 'Full Manage patients') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_appointments_view', 'appointments', 'VIEW', 'appointments:view', 'View appointments') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_appointments_create', 'appointments', 'CREATE', 'appointments:create', 'Create appointments') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_appointments_edit', 'appointments', 'EDIT', 'appointments:edit', 'Edit appointments') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_appointments_delete', 'appointments', 'DELETE', 'appointments:delete', 'Delete / Deactivate appointments') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_appointments_manage', 'appointments', 'MANAGE', 'appointments:manage', 'Full Manage appointments') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_doctors_view', 'doctors', 'VIEW', 'doctors:view', 'View doctors') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_doctors_create', 'doctors', 'CREATE', 'doctors:create', 'Create doctors') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_doctors_edit', 'doctors', 'EDIT', 'doctors:edit', 'Edit doctors') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_doctors_delete', 'doctors', 'DELETE', 'doctors:delete', 'Delete / Deactivate doctors') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_doctors_manage', 'doctors', 'MANAGE', 'doctors:manage', 'Full Manage doctors') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_dental_emr_view', 'dental_emr', 'VIEW', 'dental_emr:view', 'View dental emr & odontogram') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_dental_emr_create', 'dental_emr', 'CREATE', 'dental_emr:create', 'Create dental emr & odontogram') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_dental_emr_edit', 'dental_emr', 'EDIT', 'dental_emr:edit', 'Edit dental emr & odontogram') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_dental_emr_export', 'dental_emr', 'EXPORT', 'dental_emr:export', 'Export dental emr & odontogram') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_treatments_view', 'treatments', 'VIEW', 'treatments:view', 'View treatment plans') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_treatments_create', 'treatments', 'CREATE', 'treatments:create', 'Create treatment plans') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_treatments_edit', 'treatments', 'EDIT', 'treatments:edit', 'Edit treatment plans') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_treatments_delete', 'treatments', 'DELETE', 'treatments:delete', 'Delete / Deactivate treatment plans') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_laboratory_view', 'laboratory', 'VIEW', 'laboratory:view', 'View dental laboratory') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_laboratory_create', 'laboratory', 'CREATE', 'laboratory:create', 'Create dental laboratory') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_laboratory_edit', 'laboratory', 'EDIT', 'laboratory:edit', 'Edit dental laboratory') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_laboratory_delete', 'laboratory', 'DELETE', 'laboratory:delete', 'Delete / Deactivate dental laboratory') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_laboratory_manage', 'laboratory', 'MANAGE', 'laboratory:manage', 'Full Manage dental laboratory') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_pharmacy_view', 'pharmacy', 'VIEW', 'pharmacy:view', 'View pharmacy') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_pharmacy_create', 'pharmacy', 'CREATE', 'pharmacy:create', 'Create pharmacy') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_pharmacy_edit', 'pharmacy', 'EDIT', 'pharmacy:edit', 'Edit pharmacy') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_pharmacy_delete', 'pharmacy', 'DELETE', 'pharmacy:delete', 'Delete / Deactivate pharmacy') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_pharmacy_manage', 'pharmacy', 'MANAGE', 'pharmacy:manage', 'Full Manage pharmacy') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_inventory_view', 'inventory', 'VIEW', 'inventory:view', 'View inventory') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_inventory_create', 'inventory', 'CREATE', 'inventory:create', 'Create inventory') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_inventory_edit', 'inventory', 'EDIT', 'inventory:edit', 'Edit inventory') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_inventory_delete', 'inventory', 'DELETE', 'inventory:delete', 'Delete / Deactivate inventory') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_inventory_manage', 'inventory', 'MANAGE', 'inventory:manage', 'Full Manage inventory') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_billing_view', 'billing', 'VIEW', 'billing:view', 'View billing & finance') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_billing_create', 'billing', 'CREATE', 'billing:create', 'Create billing & finance') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_billing_edit', 'billing', 'EDIT', 'billing:edit', 'Edit billing & finance') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_billing_delete', 'billing', 'DELETE', 'billing:delete', 'Delete / Deactivate billing & finance') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_billing_export', 'billing', 'EXPORT', 'billing:export', 'Export billing & finance') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_billing_manage', 'billing', 'MANAGE', 'billing:manage', 'Full Manage billing & finance') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_reports_view', 'reports', 'VIEW', 'reports:view', 'View reports & analytics') on conflict (code) do nothing;
insert into public.permissions (id, module, action, code, description) values ('perm_reports_export', 'reports', 'EXPORT', 'reports:export', 'Export reports & analytics') on conflict (code) do nothing;
insert into public.roles (id, organization_id, code, name, description, scope, is_system, is_active) values ('role_super_admin', 'org_davinci_pk', 'SUPER_ADMIN', 'Super Admin', 'Organization-wide administrator with unrestricted access across all branches and system settings.', 'ORGANIZATION', true, true) on conflict (id) do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_dashboard_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_branches_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_branches_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_branches_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_branches_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_branches_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_users_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_users_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_users_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_users_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_users_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_roles_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_roles_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_roles_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_roles_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_roles_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_audit_logs_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_audit_logs_export') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_settings_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_settings_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_settings_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_patients_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_patients_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_patients_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_patients_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_patients_export') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_patients_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_appointments_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_appointments_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_appointments_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_appointments_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_appointments_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_doctors_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_doctors_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_doctors_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_doctors_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_doctors_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_dental_emr_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_dental_emr_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_dental_emr_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_dental_emr_export') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_treatments_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_treatments_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_treatments_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_treatments_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_laboratory_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_laboratory_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_laboratory_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_laboratory_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_laboratory_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_pharmacy_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_pharmacy_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_pharmacy_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_pharmacy_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_pharmacy_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_inventory_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_inventory_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_inventory_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_inventory_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_inventory_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_billing_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_billing_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_billing_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_billing_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_billing_export') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_billing_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_reports_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_super_admin', 'perm_reports_export') on conflict do nothing;
insert into public.roles (id, organization_id, code, name, description, scope, is_system, is_active) values ('role_branch_admin', 'org_davinci_pk', 'BRANCH_ADMIN', 'Branch Admin', 'Manages operations, staff, schedules, and reporting within assigned branches.', 'BRANCH', true, true) on conflict (id) do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_dashboard_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_branches_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_branches_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_users_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_users_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_users_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_roles_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_audit_logs_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_audit_logs_export') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_settings_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_patients_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_patients_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_patients_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_patients_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_patients_export') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_patients_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_appointments_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_appointments_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_appointments_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_appointments_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_appointments_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_doctors_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_doctors_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_doctors_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_doctors_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_dental_emr_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_treatments_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_laboratory_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_pharmacy_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_inventory_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_billing_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_billing_export') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_reports_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_branch_admin', 'perm_reports_export') on conflict do nothing;
insert into public.roles (id, organization_id, code, name, description, scope, is_system, is_active) values ('role_receptionist', 'org_davinci_pk', 'RECEPTIONIST', 'Receptionist', 'Handles patient registration, appointment booking, check-ins, and front-desk billing lookups.', 'BRANCH', true, true) on conflict (id) do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_dashboard_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_branches_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_patients_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_patients_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_patients_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_patients_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_appointments_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_appointments_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_appointments_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_appointments_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_appointments_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_doctors_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_billing_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_receptionist', 'perm_billing_create') on conflict do nothing;
insert into public.roles (id, organization_id, code, name, description, scope, is_system, is_active) values ('role_dentist', 'org_davinci_pk', 'DENTIST', 'Dentist', 'Clinical practitioner managing patient consultations, dental EMR, odontograms, treatment plans, and lab orders.', 'BRANCH', true, true) on conflict (id) do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_dashboard_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_branches_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_patients_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_patients_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_patients_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_appointments_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_appointments_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_appointments_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_doctors_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_dental_emr_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_dental_emr_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_dental_emr_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_dental_emr_export') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_treatments_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_treatments_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_treatments_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_laboratory_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_laboratory_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dentist', 'perm_pharmacy_view') on conflict do nothing;
insert into public.roles (id, organization_id, code, name, description, scope, is_system, is_active) values ('role_dental_assistant', 'org_davinci_pk', 'DENTAL_ASSISTANT', 'Dental Assistant', 'Assists dentists with assigned clinical tasks, patient preparation, and vitals recording.', 'BRANCH', true, true) on conflict (id) do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dental_assistant', 'perm_dashboard_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dental_assistant', 'perm_branches_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dental_assistant', 'perm_patients_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dental_assistant', 'perm_appointments_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dental_assistant', 'perm_appointments_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dental_assistant', 'perm_doctors_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dental_assistant', 'perm_dental_emr_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dental_assistant', 'perm_dental_emr_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dental_assistant', 'perm_treatments_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_dental_assistant', 'perm_laboratory_view') on conflict do nothing;
insert into public.roles (id, organization_id, code, name, description, scope, is_system, is_active) values ('role_accountant', 'org_davinci_pk', 'ACCOUNTANT', 'Accountant', 'Manages patient invoices, payments, refunds, outstanding balances, and financial reports.', 'BRANCH', true, true) on conflict (id) do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_accountant', 'perm_dashboard_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_accountant', 'perm_branches_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_accountant', 'perm_patients_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_accountant', 'perm_billing_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_accountant', 'perm_billing_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_accountant', 'perm_billing_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_accountant', 'perm_billing_export') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_accountant', 'perm_billing_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_accountant', 'perm_reports_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_accountant', 'perm_reports_export') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_accountant', 'perm_audit_logs_view') on conflict do nothing;
insert into public.roles (id, organization_id, code, name, description, scope, is_system, is_active) values ('role_lab_manager', 'org_davinci_pk', 'LAB_MANAGER', 'Lab Manager', 'Oversees dental laboratory orders, external vendors, technician assignments, and quality approvals.', 'BRANCH', true, true) on conflict (id) do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_manager', 'perm_dashboard_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_manager', 'perm_branches_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_manager', 'perm_patients_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_manager', 'perm_treatments_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_manager', 'perm_laboratory_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_manager', 'perm_laboratory_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_manager', 'perm_laboratory_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_manager', 'perm_laboratory_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_manager', 'perm_laboratory_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_manager', 'perm_reports_view') on conflict do nothing;
insert into public.roles (id, organization_id, code, name, description, scope, is_system, is_active) values ('role_lab_technician', 'org_davinci_pk', 'LAB_TECHNICIAN', 'Lab Technician', 'Executes assigned dental lab fabrication cases and updates production milestones.', 'BRANCH', true, true) on conflict (id) do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_technician', 'perm_dashboard_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_technician', 'perm_branches_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_technician', 'perm_laboratory_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_lab_technician', 'perm_laboratory_edit') on conflict do nothing;
insert into public.roles (id, organization_id, code, name, description, scope, is_system, is_active) values ('role_pharmacist', 'org_davinci_pk', 'PHARMACIST', 'Pharmacist', 'Manages medicine catalogue, prescription-linked dispensing, batch expiry, and pharmacy sales.', 'BRANCH', true, true) on conflict (id) do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_pharmacist', 'perm_dashboard_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_pharmacist', 'perm_branches_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_pharmacist', 'perm_patients_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_pharmacist', 'perm_pharmacy_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_pharmacist', 'perm_pharmacy_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_pharmacist', 'perm_pharmacy_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_pharmacist', 'perm_pharmacy_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_pharmacist', 'perm_inventory_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_pharmacist', 'perm_billing_view') on conflict do nothing;
insert into public.roles (id, organization_id, code, name, description, scope, is_system, is_active) values ('role_inventory_manager', 'org_davinci_pk', 'INVENTORY_MANAGER', 'Inventory Manager', 'Controls clinic stock levels, purchase records, suppliers, and inter-branch stock transfers.', 'BRANCH', true, true) on conflict (id) do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_inventory_manager', 'perm_dashboard_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_inventory_manager', 'perm_branches_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_inventory_manager', 'perm_pharmacy_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_inventory_manager', 'perm_pharmacy_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_inventory_manager', 'perm_inventory_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_inventory_manager', 'perm_inventory_create') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_inventory_manager', 'perm_inventory_edit') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_inventory_manager', 'perm_inventory_delete') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_inventory_manager', 'perm_inventory_manage') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_inventory_manager', 'perm_reports_view') on conflict do nothing;
insert into public.role_permissions (role_id, permission_id) values ('role_inventory_manager', 'perm_reports_export') on conflict do nothing;
insert into public.sequence_counters (id, organization_id, key, prefix, current_value, padding) values
  ('seq_emp', 'org_davinci_pk', 'EMPLOYEE', 'EMP', 1, 4),
  ('seq_pat', 'org_davinci_pk', 'PATIENT', 'PAT', 0, 6),
  ('seq_doc', 'org_davinci_pk', 'DOCTOR', 'DOC', 0, 4),
  ('seq_apt', 'org_davinci_pk', 'APPOINTMENT', 'APT', 0, 6),
  ('seq_inv', 'org_davinci_pk', 'INVOICE', 'INV', 0, 6),
  ('seq_lab', 'org_davinci_pk', 'LAB_ORDER', 'LAB', 0, 6),
  ('seq_rx', 'org_davinci_pk', 'PRESCRIPTION', 'RX', 0, 6)
on conflict (id) do nothing;
insert into public.appointment_types (id, organization_id, code, name, default_duration_minutes, color_hex) values
  ('apt_type_init', 'org_davinci_pk', 'INITIAL_CONSULTATION', 'Initial Consultation', 30, '#9B7C44'),
  ('apt_type_follow', 'org_davinci_pk', 'FOLLOW_UP', 'Follow-Up', 20, '#C9A96E'),
  ('apt_type_exam', 'org_davinci_pk', 'DENTAL_EXAMINATION', 'Dental Examination', 30, '#141413'),
  ('apt_type_clean', 'org_davinci_pk', 'CLEANING', 'Scaling & Polishing', 45, '#57534A'),
  ('apt_type_rct', 'org_davinci_pk', 'ROOT_CANAL', 'Root Canal Treatment', 60, '#7C6130'),
  ('apt_type_ext', 'org_davinci_pk', 'EXTRACTION', 'Extraction', 45, '#991B1B'),
  ('apt_type_other', 'org_davinci_pk', 'OTHER_PROCEDURE', 'Other Procedure', 30, '#57534A')
on conflict (id) do nothing;
insert into public.users (id, organization_id, employee_code, email, password_hash, first_name, last_name, job_title, status, all_branches_access, default_branch_id) values
  ('user_super_admin', 'org_davinci_pk', 'EMP-0001', 'admin@davincidental.pk', '$2b$10$MKaTu3uDMxEayHGnXNMeW.16oCCSl2a2a54BCHJ0iEehGh.s6LQ42', 'Ayesha', 'DaVinci', 'Clinical Director & Super Admin', 'ACTIVE', true, 'branch_gulberg_hq')
on conflict (id) do nothing;
insert into public.user_roles (id, user_id, role_id, branch_id) values
  ('ur_super_admin', 'user_super_admin', 'role_super_admin', null)
on conflict (id) do nothing;
insert into public.user_branches (id, user_id, branch_id, is_primary, is_active) values
  ('ub_admin_hq', 'user_super_admin', 'branch_gulberg_hq', true, true),
  ('ub_admin_dha', 'user_super_admin', 'branch_dha_lhr', false, true),
  ('ub_admin_isb', 'user_super_admin', 'branch_isb_f7', false, true)
on conflict (id) do nothing;


-- Active Doctors & Schedules for Mobile Booking
insert into public.doctors (id, organization_id, doctor_code, first_name, last_name, email, phone, qualifications, specialization, experience_years, default_consultation_fee, bio, status)
values
  ('doc_hamza_01', 'org_davinci_pk', 'DOC-0001', 'Hamza', 'Tariq', 'dr.hamza@davincidental.pk', '+92-300-4001122', 'BDS, FCPS (Prosthodontics)', 'Restorative & Implantology', 9, 3000, 'Lead restorative and dental implant specialist at DaVinci Dental.', 'ACTIVE'),
  ('doc_zara_02', 'org_davinci_pk', 'DOC-0002', 'Zara', 'Mansoor', 'dr.zara@davincidental.pk', '+92-300-4003344', 'BDS, MCPS (Orthodontics)', 'Orthodontics & Cosmetic Dentistry', 7, 3000, 'Specialist in clear aligners, smile design, and cosmetic dentistry.', 'ACTIVE')
on conflict (id) do nothing;

insert into public.doctor_branches (id, doctor_id, branch_id, consultation_fee, slot_duration_minutes, is_primary, is_active) values
  ('db_hamza_hq', 'doc_hamza_01', 'branch_gulberg_hq', 3000, 30, true, true),
  ('db_hamza_dha', 'doc_hamza_01', 'branch_dha_lhr', 3000, 30, false, true),
  ('db_zara_dha', 'doc_zara_02', 'branch_dha_lhr', 3000, 30, true, true),
  ('db_zara_isb', 'doc_zara_02', 'branch_isb_f7', 3500, 30, false, true)
on conflict (id) do nothing;

insert into public.doctor_schedules (id, doctor_id, branch_id, day_of_week, is_working, start_time, end_time, break_start_time, break_end_time, slot_duration_minutes) values
  ('ds_h_hq_1', 'doc_hamza_01', 'branch_gulberg_hq', 1, true, '10:00', '18:00', '13:30', '14:30', 30),
  ('ds_h_hq_2', 'doc_hamza_01', 'branch_gulberg_hq', 2, true, '10:00', '18:00', '13:30', '14:30', 30),
  ('ds_h_hq_3', 'doc_hamza_01', 'branch_gulberg_hq', 3, true, '10:00', '18:00', '13:30', '14:30', 30),
  ('ds_h_hq_4', 'doc_hamza_01', 'branch_gulberg_hq', 4, true, '10:00', '18:00', '13:30', '14:30', 30),
  ('ds_h_hq_5', 'doc_hamza_01', 'branch_gulberg_hq', 5, true, '10:00', '18:00', '13:00', '14:30', 30),
  ('ds_h_hq_6', 'doc_hamza_01', 'branch_gulberg_hq', 6, true, '11:00', '16:00', null, null, 30),
  ('ds_z_isb_1', 'doc_zara_02', 'branch_isb_f7', 1, true, '10:00', '18:00', '13:30', '14:30', 30),
  ('ds_z_isb_2', 'doc_zara_02', 'branch_isb_f7', 2, true, '10:00', '18:00', '13:30', '14:30', 30),
  ('ds_z_isb_4', 'doc_zara_02', 'branch_isb_f7', 4, true, '10:00', '18:00', '13:30', '14:30', 30),
  ('ds_z_isb_6', 'doc_zara_02', 'branch_isb_f7', 6, true, '11:00', '16:00', null, null, 30)
on conflict (id) do nothing;


-- Ensure service_role has full privileges on all public tables, sequences, and functions
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
