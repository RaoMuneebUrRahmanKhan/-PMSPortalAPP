import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CheckCircle2 } from 'lucide-react-native';
import {
  BodyText,
  Button,
  Card,
  Heading,
  Input,
  ScreenContainer,
  Skeleton,
} from '@/components/ui';
import { ApiError } from '@/services/api-client';
import {
  useAvailableSlots,
  useBookAppointment,
  useBranches,
  useDoctors,
} from '@/services/api-hooks';
import type { AppointmentTypeCode } from '@/types/api';
import { Colors, Radii, Spacing } from '@/theme';
import { formatPkr } from '@/utils/format';

const TYPES: { code: AppointmentTypeCode; label: string }[] = [
  { code: 'INITIAL_CONSULTATION', label: 'Initial Consultation' },
  { code: 'DENTAL_EXAMINATION', label: 'Dental Examination' },
  { code: 'CLEANING', label: 'Scaling & Cleaning' },
  { code: 'FOLLOW_UP', label: 'Follow-Up' },
  { code: 'ROOT_CANAL', label: 'Root Canal' },
  { code: 'EXTRACTION', label: 'Extraction' },
];

function getUpcomingDates(days = 10): { iso: string; label: string }[] {
  const list: { iso: string; label: string }[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(Date.now() + i * 86_400_000);
    list.push({
      iso: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-PK', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }),
    });
  }
  return list;
}

export default function BookAppointmentScreen() {
  const params = useLocalSearchParams<{ branchId?: string; doctorId?: string }>();
  const { data: branches = [] } = useBranches();
  const [branchId, setBranchId] = useState(params.branchId || '');
  const [doctorId, setDoctorId] = useState(params.doctorId || '');
  const dates = useMemo(() => getUpcomingDates(10), []);
  const [selectedDate, setSelectedDate] = useState(dates[0].iso);
  const [selectedSlotIso, setSelectedSlotIso] = useState('');
  const [appointmentType, setAppointmentType] =
    useState<AppointmentTypeCode>('INITIAL_CONSULTATION');
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bookedCode, setBookedCode] = useState<string | null>(null);

  const effectiveBranchId = branchId || branches[0]?.id || '';
  const { data: doctors = [], isLoading: docsLoading } =
    useDoctors(effectiveBranchId || undefined);
  const effectiveDoctorId = doctorId || doctors[0]?.id || '';

  const { data: slotsResult, isLoading: slotsLoading } = useAvailableSlots(
    effectiveBranchId,
    effectiveDoctorId,
    selectedDate,
    Boolean(effectiveBranchId && effectiveDoctorId)
  );

  const bookMutation = useBookAppointment();

  const handleConfirm = async () => {
    if (!effectiveBranchId || !effectiveDoctorId || !selectedSlotIso) return;
    setErrorMsg(null);
    const idempotencyKey = `mob-${effectiveBranchId}-${effectiveDoctorId}-${selectedSlotIso}`;
    try {
      const res = await bookMutation.mutateAsync({
        branchId: effectiveBranchId,
        doctorId: effectiveDoctorId,
        type: appointmentType,
        scheduledStart: selectedSlotIso,
        reason: reason.trim() || undefined,
        idempotencyKey,
      });
      setBookedCode(res.appointment.appointment_code);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Unable to complete booking.'
      );
    }
  };

  if (bookedCode) {
    return (
      <ScreenContainer scroll={false} contentStyle={styles.successWrap}>
        <Card variant="dark" style={styles.successCard}>
          <CheckCircle2 size={44} color={Colors.goldLight} />
          <Heading level="h1" color={Colors.onDark}>
            Appointment Confirmed
          </Heading>
          <BodyText variant="label" color={Colors.goldLight}>
            {bookedCode}
          </BodyText>
          <BodyText variant="bodySmall" color={Colors.onDarkMuted} style={styles.centerText}>
            Your appointment is synced with the DaVinci Dental clinic schedule.
          </BodyText>
          <Button
            title="View My Appointments"
            variant="gold"
            size="lg"
            fullWidth
            onPress={() => router.replace('/(tabs)/appointments')}
          />
        </Card>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer keyboardAware>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={Colors.ink} />
        </Pressable>
        <Heading level="h1">Book Appointment</Heading>
      </View>

      {errorMsg ? (
        <View style={styles.errorBox}>
          <BodyText variant="bodySmall" color={Colors.destructive}>
            {errorMsg}
          </BodyText>
        </View>
      ) : null}

      <Card style={styles.section}>
        <BodyText variant="label" color={Colors.goldDark}>
          1. Clinic Branch
        </BodyText>
        <View style={styles.list}>
          {branches.map((b) => {
            const active = effectiveBranchId === b.id;
            return (
              <Pressable
                key={b.id}
                onPress={() => {
                  setBranchId(b.id);
                  setDoctorId('');
                  setSelectedSlotIso('');
                }}
                style={[styles.choice, active && styles.choiceActive]}
              >
                <BodyText
                  variant="bodyMedium"
                  color={active ? Colors.onDark : Colors.ink}
                >
                  {b.name}
                </BodyText>
                <BodyText
                  variant="caption"
                  color={active ? Colors.goldLight : Colors.stone}
                >
                  {b.address}, {b.city}
                </BodyText>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={styles.section}>
        <BodyText variant="label" color={Colors.goldDark}>
          2. Select Doctor
        </BodyText>
        {docsLoading ? (
          <Skeleton height={64} />
        ) : (
          <View style={styles.list}>
            {doctors.map((d) => {
              const active = effectiveDoctorId === d.id;
              const fee =
                d.doctor_branches.find((db) => db.branch_id === effectiveBranchId)
                  ?.consultation_fee ?? d.default_consultation_fee;
              return (
                <Pressable
                  key={d.id}
                  onPress={() => {
                    setDoctorId(d.id);
                    setSelectedSlotIso('');
                  }}
                  style={[styles.choice, active && styles.choiceActive]}
                >
                  <BodyText
                    variant="bodyMedium"
                    color={active ? Colors.onDark : Colors.ink}
                  >
                    Dr. {d.first_name} {d.last_name}
                  </BodyText>
                  <BodyText
                    variant="caption"
                    color={active ? Colors.goldLight : Colors.stone}
                  >
                    {d.specialization} · {formatPkr(fee)}
                  </BodyText>
                </Pressable>
              );
            })}
          </View>
        )}
      </Card>

      <Card style={styles.section}>
        <BodyText variant="label" color={Colors.goldDark}>
          3. Date & Available Slot
        </BodyText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalRow}
        >
          {dates.map((d) => {
            const active = selectedDate === d.iso;
            return (
              <Pressable
                key={d.iso}
                onPress={() => {
                  setSelectedDate(d.iso);
                  setSelectedSlotIso('');
                }}
                style={[styles.pill, active && styles.pillActive]}
              >
                <BodyText
                  variant="caption"
                  color={active ? Colors.onDark : Colors.ink}
                >
                  {d.label}
                </BodyText>
              </Pressable>
            );
          })}
        </ScrollView>

        {slotsLoading ? (
          <Skeleton height={48} />
        ) : (
          <View style={styles.slotsGrid}>
            {(slotsResult?.slots ?? [])
              .filter((s) => s.status === 'AVAILABLE')
              .map((s) => {
                const active = selectedSlotIso === s.startIso;
                return (
                  <Pressable
                    key={s.startIso}
                    onPress={() => setSelectedSlotIso(s.startIso)}
                    style={[styles.slotBtn, active && styles.slotBtnActive]}
                  >
                    <BodyText
                      variant="caption"
                      color={active ? Colors.onDark : Colors.ink}
                    >
                      {s.startTime}
                    </BodyText>
                  </Pressable>
                );
              })}
            {(slotsResult?.slots ?? []).filter((s) => s.status === 'AVAILABLE')
              .length === 0 ? (
              <BodyText variant="bodySmall" color={Colors.stone}>
                No open slots on this date. Please try another day.
              </BodyText>
            ) : null}
          </View>
        )}
      </Card>

      <Card style={styles.section}>
        <BodyText variant="label" color={Colors.goldDark}>
          4. Visit Type & Notes
        </BodyText>
        <View style={styles.slotsGrid}>
          {TYPES.map((t) => {
            const active = appointmentType === t.code;
            return (
              <Pressable
                key={t.code}
                onPress={() => setAppointmentType(t.code)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <BodyText
                  variant="caption"
                  color={active ? Colors.onDark : Colors.ink}
                >
                  {t.label}
                </BodyText>
              </Pressable>
            );
          })}
        </View>
        <Input
          label="Reason / Notes (Optional)"
          placeholder="Describe your dental concern..."
          value={reason}
          onChangeText={setReason}
        />
        <Button
          title="Confirm Booking"
          variant="primary"
          size="lg"
          fullWidth
          loading={bookMutation.isPending}
          disabled={!selectedSlotIso}
          onPress={handleConfirm}
        />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    backgroundColor: Colors.destructiveBg,
    borderColor: Colors.destructiveBorder,
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  section: {
    gap: Spacing.md,
  },
  list: {
    gap: Spacing.sm,
  },
  choice: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.ivory,
    gap: 2,
  },
  choiceActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.gold,
  },
  horizontalRow: {
    gap: Spacing.sm,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  pillActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  slotBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  slotBtnActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.gold,
  },
  successWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.base,
  },
  successCard: {
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  centerText: {
    textAlign: 'center',
  },
});
