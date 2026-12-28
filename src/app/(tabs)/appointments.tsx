import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Calendar, CalendarPlus, MapPin, User } from 'lucide-react-native';
import {
  BodyText,
  Button,
  Card,
  EmptyState,
  Heading,
  Input,
  ModalSheet,
  ScreenContainer,
  Skeleton,
  StatusBadge,
  useToast,
} from '@/components/ui';
import { ApiError } from '@/services/api-client';
import {
  useAppointments,
  useAvailableSlots,
  useCancelAppointment,
  useRescheduleAppointment,
} from '@/services/api-hooks';
import type { Appointment } from '@/types/api';
import { Colors, Radii, Spacing } from '@/theme';
import { formatAppointmentType, formatDateTime } from '@/utils/format';

type FilterTab = 'upcoming' | 'completed' | 'cancelled' | 'all';

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'all', label: 'All' },
];

function nextDays(count = 7): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(Date.now() + i * 86_400_000);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export default function AppointmentsScreen() {
  const { showToast } = useToast();
  const [filter, setFilter] = useState<FilterTab>('upcoming');
  const { data: appointments = [], isLoading, isRefetching, refetch } =
    useAppointments(filter);

  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const cancelMutation = useCancelAppointment();

  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(nextDays(1)[0]);
  const [rescheduleSlotIso, setRescheduleSlotIso] = useState<string | null>(null);
  const rescheduleMutation = useRescheduleAppointment();

  const { data: slotData, isLoading: slotsLoading } = useAvailableSlots(
    rescheduleTarget?.branch_id ?? '',
    rescheduleTarget?.doctor_id ?? '',
    rescheduleDate,
    Boolean(rescheduleTarget)
  );

  const handleConfirmCancel = async () => {
    if (!cancelTarget || cancelReason.trim().length < 2) return;
    try {
      await cancelMutation.mutateAsync({
        id: cancelTarget.id,
        reason: cancelReason.trim(),
      });
      showToast('Appointment cancelled successfully.', 'success');
      setCancelTarget(null);
      setCancelReason('');
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Unable to cancel appointment.',
        'error'
      );
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleTarget || !rescheduleSlotIso) return;
    try {
      await rescheduleMutation.mutateAsync({
        id: rescheduleTarget.id,
        scheduledStart: rescheduleSlotIso,
        reason: 'Rescheduled by patient via mobile app',
      });
      showToast('Appointment rescheduled successfully.', 'success');
      setRescheduleTarget(null);
      setRescheduleSlotIso(null);
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Unable to reschedule appointment.',
        'error'
      );
    }
  };

  return (
    <ScreenContainer refreshing={isRefetching} onRefresh={refetch}>
      <View style={styles.headerRow}>
        <Heading level="h1">Appointments</Heading>
        <Button
          title="Book"
          variant="primary"
          size="sm"
          leftIcon={<CalendarPlus size={16} color={Colors.onDark} />}
          onPress={() => router.push('/book-appointment')}
        />
      </View>

      <View style={styles.tabsRow}>
        {TABS.map((t) => {
          const active = filter === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setFilter(t.key)}
              style={[styles.tabPill, active && styles.tabPillActive]}
            >
              <BodyText
                variant="caption"
                color={active ? Colors.onDark : Colors.stone}
              >
                {t.label}
              </BodyText>
            </Pressable>
          );
        })}
      </View>

      {isLoading ? (
        <View style={styles.skeletons}>
          <Skeleton height={130} />
          <Skeleton height={130} />
        </View>
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={<Calendar size={24} color={Colors.goldDark} />}
          title="No Appointments Found"
          description="You have no appointments in this category."
          actionLabel="Book Appointment"
          onAction={() => router.push('/book-appointment')}
        />
      ) : (
        appointments.map((apt) => {
          const canModify = ['SCHEDULED', 'CONFIRMED'].includes(apt.status);
          return (
            <Card key={apt.id} style={styles.card}>
              <View style={styles.cardTop}>
                <BodyText variant="label" color={Colors.goldDark}>
                  {apt.appointment_code} · {formatAppointmentType(apt.type)}
                </BodyText>
                <StatusBadge status={apt.status} />
              </View>

              <Heading level="h3" uppercase={false}>
                {formatDateTime(apt.scheduled_start)}
              </Heading>

              <View style={styles.metaRow}>
                <User size={15} color={Colors.stone} />
                <BodyText variant="bodySmall" color={Colors.stone}>
                  Dr. {apt.doctor?.first_name} {apt.doctor?.last_name} ·{' '}
                  {apt.doctor?.specialization}
                </BodyText>
              </View>

              <View style={styles.metaRow}>
                <MapPin size={15} color={Colors.stone} />
                <BodyText variant="bodySmall" color={Colors.stone}>
                  {apt.branch?.name} ({apt.branch?.city})
                </BodyText>
              </View>

              {apt.reason ? (
                <BodyText variant="caption" color={Colors.muted}>
                  Reason: {apt.reason}
                </BodyText>
              ) : null}

              {canModify ? (
                <View style={styles.actionsRow}>
                  <Button
                    title="Reschedule"
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      setRescheduleTarget(apt);
                      setRescheduleSlotIso(null);
                    }}
                    style={styles.actionBtn}
                  />
                  <Button
                    title="Cancel"
                    variant="destructive"
                    size="sm"
                    onPress={() => setCancelTarget(apt)}
                    style={styles.actionBtn}
                  />
                </View>
              ) : null}
            </Card>
          );
        })
      )}

      <ModalSheet
        visible={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Appointment"
      >
        <View style={styles.modalBody}>
          <BodyText variant="bodySmall" color={Colors.stone}>
            Cancelling {cancelTarget?.appointment_code} will immediately free the slot in the clinic schedule.
          </BodyText>
          <Input
            label="Cancellation Reason"
            placeholder="e.g. Schedule conflict"
            value={cancelReason}
            onChangeText={setCancelReason}
          />
          <Button
            title="Confirm Cancellation"
            variant="destructive"
            size="lg"
            fullWidth
            loading={cancelMutation.isPending}
            disabled={cancelReason.trim().length < 2}
            onPress={handleConfirmCancel}
          />
        </View>
      </ModalSheet>

      <ModalSheet
        visible={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Appointment"
      >
        <View style={styles.modalBody}>
          <BodyText variant="bodySmall" color={Colors.stone}>
            Select a new date and available time slot:
          </BodyText>
          <View style={styles.dateRow}>
            {nextDays(5).map((d) => {
              const active = rescheduleDate === d;
              return (
                <Pressable
                  key={d}
                  onPress={() => {
                    setRescheduleDate(d);
                    setRescheduleSlotIso(null);
                  }}
                  style={[styles.dateChip, active && styles.dateChipActive]}
                >
                  <BodyText
                    variant="caption"
                    color={active ? Colors.onDark : Colors.ink}
                  >
                    {d.slice(5)}
                  </BodyText>
                </Pressable>
              );
            })}
          </View>

          {slotsLoading ? (
            <Skeleton height={44} />
          ) : (
            <View style={styles.slotsWrap}>
              {(slotData?.slots ?? [])
                .filter((s) => s.status === 'AVAILABLE')
                .slice(0, 12)
                .map((slot) => {
                  const active = rescheduleSlotIso === slot.startIso;
                  return (
                    <Pressable
                      key={slot.startIso}
                      onPress={() => setRescheduleSlotIso(slot.startIso)}
                      style={[styles.slotChip, active && styles.slotChipActive]}
                    >
                      <BodyText
                        variant="caption"
                        color={active ? Colors.onDark : Colors.ink}
                      >
                        {slot.startTime}
                      </BodyText>
                    </Pressable>
                  );
                })}
            </View>
          )}

          <Button
            title="Confirm Reschedule"
            variant="primary"
            size="lg"
            fullWidth
            loading={rescheduleMutation.isPending}
            disabled={!rescheduleSlotIso}
            onPress={handleConfirmReschedule}
          />
        </View>
      </ModalSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  skeletons: {
    gap: Spacing.base,
  },
  card: {
    gap: Spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  actionBtn: {
    flex: 1,
  },
  modalBody: {
    gap: Spacing.base,
  },
  dateRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  dateChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
  },
  dateChipActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  slotsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  slotChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  slotChipActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.gold,
  },
});
