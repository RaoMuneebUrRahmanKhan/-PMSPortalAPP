import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from './api-client';
import type {
  Appointment,
  Branch,
  Consultation,
  DashboardPayload,
  Doctor,
  Invoice,
  PatientContact,
  PatientDocument,
  PatientNotification,
  PatientSummary,
  PaymentRecord,
  Prescription,
  TimeSlot,
  TreatmentPlan,
} from '@/types/api';

export const QueryKeys = {
  dashboard: ['dashboard'] as const,
  branches: ['branches'] as const,
  doctors: (branchId?: string) => ['doctors', branchId ?? 'all'] as const,
  slots: (branchId: string, doctorId: string, date: string) =>
    ['slots', branchId, doctorId, date] as const,
  appointments: (filter: string) => ['appointments', filter] as const,
  prescriptions: ['prescriptions'] as const,
  records: ['records'] as const,
  treatments: ['treatments'] as const,
  billing: ['billing'] as const,
  profile: ['profile'] as const,
  notifications: ['notifications'] as const,
  feedback: ['feedback'] as const,
};

export function useDashboard() {
  return useQuery({
    queryKey: QueryKeys.dashboard,
    queryFn: () => apiRequest<DashboardPayload>('/api/mobile/v1/dashboard'),
  });
}

export function useBranches() {
  return useQuery({
    queryKey: QueryKeys.branches,
    queryFn: async () => {
      const res = await apiRequest<{ branches: Branch[] }>(
        '/api/mobile/v1/branches',
        { auth: false }
      );
      return res.branches;
    },
  });
}

export function useDoctors(branchId?: string) {
  return useQuery({
    queryKey: QueryKeys.doctors(branchId),
    queryFn: async () => {
      const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
      const res = await apiRequest<{ doctors: Doctor[] }>(
        `/api/mobile/v1/doctors${qs}`
      );
      return res.doctors;
    },
  });
}

export function useAvailableSlots(
  branchId: string,
  doctorId: string,
  date: string,
  enabled = true
) {
  return useQuery({
    queryKey: QueryKeys.slots(branchId, doctorId, date),
    enabled: Boolean(branchId && doctorId && date && enabled),
    queryFn: () =>
      apiRequest<{ slots: TimeSlot[] }>(
        `/api/mobile/v1/appointments/slots?branchId=${encodeURIComponent(branchId)}&doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(date)}`
      ),
  });
}

export function useAppointments(
  filter: 'upcoming' | 'completed' | 'cancelled' | 'all' = 'all'
) {
  return useQuery({
    queryKey: QueryKeys.appointments(filter),
    queryFn: async () => {
      const res = await apiRequest<{ appointments: Appointment[] }>(
        `/api/mobile/v1/appointments?filter=${filter}`
      );
      return res.appointments;
    },
  });
}

export function useBookAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      branchId: string;
      doctorId: string;
      type: string;
      scheduledStart: string;
      durationMinutes?: number;
      isCustomTime?: boolean;
      reason?: string;
      notes?: string;
      idempotencyKey: string;
    }) => {
      const { idempotencyKey, ...body } = payload;
      return apiRequest<{ appointment: Appointment }>(
        '/api/mobile/v1/appointments',
        {
          method: 'POST',
          body,
          idempotencyKey,
        }
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['appointments'] });
      qc.invalidateQueries({ queryKey: QueryKeys.dashboard });
      qc.invalidateQueries({ queryKey: ['slots'] });
      qc.invalidateQueries({ queryKey: QueryKeys.notifications });
    },
  });
}

export function useRescheduleAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      id: string;
      scheduledStart: string;
      reason?: string;
    }) =>
      apiRequest<{ appointment: Appointment }>(
        `/api/mobile/v1/appointments/${payload.id}/reschedule`,
        {
          method: 'POST',
          body: {
            scheduledStart: payload.scheduledStart,
            reason: payload.reason,
          },
        }
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['appointments'] });
      qc.invalidateQueries({ queryKey: QueryKeys.dashboard });
      qc.invalidateQueries({ queryKey: ['slots'] });
      qc.invalidateQueries({ queryKey: QueryKeys.notifications });
    },
  });
}

export function useCancelAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { id: string; reason: string }) =>
      apiRequest<{ cancelled: boolean }>(
        `/api/mobile/v1/appointments/${payload.id}/cancel`,
        {
          method: 'POST',
          body: { reason: payload.reason },
        }
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['appointments'] });
      qc.invalidateQueries({ queryKey: QueryKeys.dashboard });
      qc.invalidateQueries({ queryKey: ['slots'] });
      qc.invalidateQueries({ queryKey: QueryKeys.notifications });
    },
  });
}

export function usePrescriptions() {
  return useQuery({
    queryKey: QueryKeys.prescriptions,
    queryFn: async () => {
      const res = await apiRequest<{ prescriptions: Prescription[] }>(
        '/api/mobile/v1/prescriptions'
      );
      return res.prescriptions;
    },
  });
}

export function useRecords() {
  return useQuery({
    queryKey: QueryKeys.records,
    queryFn: () =>
      apiRequest<{
        medicalHistory: Record<string, unknown> | null;
        dentalHistory: Record<string, unknown> | null;
        bloodGroup: string | null;
        consultations: Consultation[];
        documents: PatientDocument[];
        odontogram: {
          id: string;
          tooth_number: string;
          surface?: string | null;
          condition: string;
          notes?: string | null;
          recorded_at: string;
        }[];
      }>('/api/mobile/v1/records'),
  });
}

export function useTreatments() {
  return useQuery({
    queryKey: QueryKeys.treatments,
    queryFn: async () => {
      const res = await apiRequest<{ treatmentPlans: TreatmentPlan[] }>(
        '/api/mobile/v1/treatments'
      );
      return res.treatmentPlans;
    },
  });
}

export function useBilling() {
  return useQuery({
    queryKey: QueryKeys.billing,
    queryFn: () =>
      apiRequest<{
        summary: {
          totalBilled: number;
          totalPaid: number;
          outstandingBalance: number;
        };
        invoices: Invoice[];
        payments: PaymentRecord[];
      }>('/api/mobile/v1/billing'),
  });
}

export function useProfile() {
  return useQuery({
    queryKey: QueryKeys.profile,
    queryFn: () =>
      apiRequest<{ patient: PatientSummary; contacts: PatientContact[] }>(
        '/api/mobile/v1/profile'
      ),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      phone?: string;
      email?: string;
      address?: string;
      city?: string;
      emergencyContact?: { name: string; relationship: string; phone: string };
    }) =>
      apiRequest<{ patient: PatientSummary; contacts: PatientContact[] }>(
        '/api/mobile/v1/profile',
        { method: 'PATCH', body }
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QueryKeys.profile });
      qc.invalidateQueries({ queryKey: QueryKeys.dashboard });
    },
  });
}

export function useNotifications() {
  return useQuery({
    queryKey: QueryKeys.notifications,
    queryFn: async () => {
      const res = await apiRequest<{ notifications: PatientNotification[] }>(
        '/api/mobile/v1/notifications'
      );
      return res.notifications;
    },
  });
}

export function useMarkNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (notificationId?: string) =>
      apiRequest<{ updated: boolean }>('/api/mobile/v1/notifications', {
        method: 'PATCH',
        body: notificationId ? { notificationId } : {},
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QueryKeys.notifications });
      qc.invalidateQueries({ queryKey: QueryKeys.dashboard });
    },
  });
}

export function useSubmitFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      branchId?: string;
      appointmentId?: string;
      doctorId?: string;
      category: 'APPOINTMENT' | 'DOCTOR' | 'CLINIC' | 'SUGGESTION' | 'SUPPORT';
      rating?: number;
      subject?: string;
      comment: string;
    }) =>
      apiRequest('/api/mobile/v1/feedback', {
        method: 'POST',
        body,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QueryKeys.feedback });
    },
  });
}

export function useDeleteAccount() {
  return useMutation({
    mutationFn: (password: string) =>
      apiRequest<{ deleted: boolean }>('/api/mobile/v1/profile', {
        method: 'DELETE',
        body: { password },
      }),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) =>
      apiRequest<{ changed: boolean }>('/api/mobile/v1/profile/password', {
        method: 'POST',
        body,
      }),
  });
}
