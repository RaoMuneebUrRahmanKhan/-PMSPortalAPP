import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Calendar, CheckCircle2, Clock } from 'lucide-react-native';
import {
  AppointmentCalendar,
  BodyText,
  Button,
  Card,
  Heading,
  Input,
  ScreenContainer,
  Skeleton,
  useToast,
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
import { formatDate, formatPkr } from '@/utils/format';

const TYPES: { code: AppointmentTypeCode; label: string }[] = [
  { code: 'INITIAL_CONSULTATION', label: 'Initial Consultation' },
  { code: 'DENTAL_EXAMINATION', label: 'Dental Examination' },
  { code: 'CLEANING', label: 'Scaling & Cleaning' },
  { code: 'FOLLOW_UP', label: 'Follow-Up' },
  { code: 'ROOT_CANAL', label: 'Root Canal' },
  { code: 'EXTRACTION', label: 'Extraction' },
];

const HOURS_12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES = ['00', '15', '30', '45'] as const;
const DURATIONS = [20, 30, 45, 60] as const;

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function buildCustomTimeIso(
  dateIso: string,
  hour12: number,
  minuteStr: string,
  period: 'AM' | 'PM'
): string {
  let hour24 = hour12 % 12;
  if (period === 'PM') hour24 += 12;
  const local = `${dateIso}T${String(hour24).padStart(2, '0')}:${minuteStr}:00+05:00`;
  return new Date(local).toISOString();
}

export default function BookAppointmentScreen() {
  const { showToast } = useToast();
  const params = useLocalSearchParams<{ branchId?: string; doctorId?: string }>();
  const { data: branches = [] } = useBranches();
  const [branchId, setBranchId] = useState(params.branchId || '');
  const [doctorId, setDoctorId] = useState(params.doctorId || '');

  const [selectedDate, setSelectedDate] = useState(getTodayIso);
  const [renderedAt] = useState(() => Date.now());
  const [timeMode, setTimeMode] = useState<'slots' | 'custom'>('slots');
  const [selectedSlotIso, setSelectedSlotIso] = useState('');

  // Custom time controls
  const [customHour, setCustomHour] = useState(11);
  const [customMinute, setCustomMinute] = useState<(typeof MINUTES)[number]>('00');
  const [customPeriod, setCustomPeriod] = useState<'AM' | 'PM'>('AM');
  const [customDuration, setCustomDuration] = useState<(typeof DURATIONS)[number]>(30);

  const [appointmentType, setAppointmentType] =
    useState<AppointmentTypeCode>('INITIAL_CONSULTATION');
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bookedCode, setBookedCode] = useState<string | null>(null);

  const effectiveBranchId = branchId || branches[0]?.id || '';
  const { data: doctors = [], isLoading: docsLoading } = useDoctors(
    effectiveBranchId || undefined
  );
  const effectiveDoctorId = doctorId || doctors[0]?.id || '';

  const { data: slotsResult, isLoading: slotsLoading } = useAvailableSlots(
    effectiveBranchId,
    effectiveDoctorId,
    selectedDate,
    Boolean(effectiveBranchId && effectiveDoctorId && timeMode === 'slots')
  );

  const bookMutation = useBookAppointment();

  const customTimeIso = useMemo(
    () => buildCustomTimeIso(selectedDate, customHour, customMinute, customPeriod),
    [selectedDate, customHour, customMinute, customPeriod]
  );

  const isCustomTimeInFuture = new Date(customTimeIso).getTime() > renderedAt;
  const effectiveStartIso = timeMode === 'custom' ? customTimeIso : selectedSlotIso;

  const canSubmit =
    Boolean(effectiveBranchId && effectiveDoctorId && effectiveStartIso) &&
    (timeMode === 'slots' || isCustomTimeInFuture);

  const selectedTimeSummary =
    timeMode === 'custom'
      ? `${customHour}:${customMinute} ${customPeriod} (${customDuration} min · Custom)`
      : (slotsResult?.slots ?? []).find((s) => s.startIso === selectedSlotIso)
          ?.startTime ?? 'Not selected';

  const handleConfirm = async () => {
    if (!canSubmit) return;
    setErrorMsg(null);
    const idempotencyKey = `mob-${effectiveBranchId}-${effectiveDoctorId}-${effectiveStartIso}`;
    try {
      const res = await bookMutation.mutateAsync({
        branchId: effectiveBranchId,
        doctorId: effectiveDoctorId,
        type: appointmentType,
        scheduledStart: effectiveStartIso,
        durationMinutes: timeMode === 'custom' ? customDuration : undefined,
        isCustomTime: timeMode === 'custom',
        reason: reason.trim() || undefined,
        idempotencyKey,
      });
      setBookedCode(res.appointment.appointment_code);
      showToast('Appointment booked successfully!', 'success');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Unable to complete booking.';
      setErrorMsg(msg);
      showToast(msg, 'error');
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
          <BodyText
            variant="bodySmall"
            color={Colors.onDarkMuted}
            style={styles.centerText}
          >
            Scheduled for {formatDate(selectedDate)} at {selectedTimeSummary}.
            Synced with the DaVinci Dental clinic schedule.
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

  const openSlots = (slotsResult?.slots ?? []).filter(
    (s) => s.status === 'AVAILABLE'
  );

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
        <View style={styles.labelRow}>
          <Calendar size={15} color={Colors.goldDark} />
          <BodyText variant="label" color={Colors.goldDark}>
            3. Choose Date
          </BodyText>
        </View>
        <AppointmentCalendar
          selectedDate={selectedDate}
          onSelectDate={(iso) => {
            setSelectedDate(iso);
            setSelectedSlotIso('');
          }}
        />
        <BodyText variant="caption" color={Colors.stone}>
          Selected Date: {formatDate(selectedDate)}
        </BodyText>
      </Card>

      <Card style={styles.section}>
        <View style={styles.labelRow}>
          <Clock size={15} color={Colors.goldDark} />
          <BodyText variant="label" color={Colors.goldDark}>
            4. Choose Time
          </BodyText>
        </View>

        <View style={styles.modeToggle}>
          <Pressable
            onPress={() => setTimeMode('slots')}
            style={[styles.modeBtn, timeMode === 'slots' && styles.modeBtnActive]}
          >
            <BodyText
              variant="bodySmall"
              color={timeMode === 'slots' ? Colors.onDark : Colors.ink}
            >
              Clinic Slots
            </BodyText>
          </Pressable>
          <Pressable
            onPress={() => setTimeMode('custom')}
            style={[styles.modeBtn, timeMode === 'custom' && styles.modeBtnActive]}
          >
            <BodyText
              variant="bodySmall"
              color={timeMode === 'custom' ? Colors.onDark : Colors.ink}
            >
              Custom Time
            </BodyText>
          </Pressable>
        </View>

        {timeMode === 'slots' ? (
          slotsLoading ? (
            <Skeleton height={48} />
          ) : (
            <View style={styles.slotsGrid}>
              {openSlots.map((s) => {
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
              {openSlots.length === 0 ? (
                <View style={styles.emptySlotBox}>
                  <BodyText variant="bodySmall" color={Colors.stone}>
                    No preset slots available on this date. Pick another date or
                    request a Custom Time.
                  </BodyText>
                </View>
              ) : null}
            </View>
          )
        ) : (
          <View style={styles.customBox}>
            <BodyText variant="caption" color={Colors.stone}>
              Hour
            </BodyText>
            <View style={styles.slotsGrid}>
              {HOURS_12.map((h) => {
                const active = customHour === h;
                return (
                  <Pressable
                    key={h}
                    onPress={() => setCustomHour(h)}
                    style={[styles.numChip, active && styles.slotBtnActive]}
                  >
                    <BodyText
                      variant="caption"
                      color={active ? Colors.onDark : Colors.ink}
                    >
                      {h}
                    </BodyText>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <BodyText variant="caption" color={Colors.stone}>
                  Minutes
                </BodyText>
                <View style={styles.slotsGrid}>
                  {MINUTES.map((m) => {
                    const active = customMinute === m;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setCustomMinute(m)}
                        style={[styles.numChip, active && styles.slotBtnActive]}
                      >
                        <BodyText
                          variant="caption"
                          color={active ? Colors.onDark : Colors.ink}
                        >
                          :{m}
                        </BodyText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.col}>
                <BodyText variant="caption" color={Colors.stone}>
                  AM / PM
                </BodyText>
                <View style={styles.slotsGrid}>
                  {(['AM', 'PM'] as const).map((p) => {
                    const active = customPeriod === p;
                    return (
                      <Pressable
                        key={p}
                        onPress={() => setCustomPeriod(p)}
                        style={[styles.numChip, active && styles.slotBtnActive]}
                      >
                        <BodyText
                          variant="caption"
                          color={active ? Colors.onDark : Colors.ink}
                        >
                          {p}
                        </BodyText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            <BodyText variant="caption" color={Colors.stone}>
              Preferred Duration
            </BodyText>
            <View style={styles.slotsGrid}>
              {DURATIONS.map((d) => {
                const active = customDuration === d;
                return (
                  <Pressable
                    key={d}
                    onPress={() => setCustomDuration(d)}
                    style={[styles.slotBtn, active && styles.slotBtnActive]}
                  >
                    <BodyText
                      variant="caption"
                      color={active ? Colors.onDark : Colors.ink}
                    >
                      {d} min
                    </BodyText>
                  </Pressable>
                );
              })}
            </View>

            {!isCustomTimeInFuture ? (
              <BodyText variant="caption" color={Colors.destructive}>
                Please choose a future date and time (PKT).
              </BodyText>
            ) : (
              <BodyText variant="caption" color={Colors.goldDark}>
                Selected: {formatDate(selectedDate)} at {customHour}:
                {customMinute} {customPeriod} ({customDuration} min)
              </BodyText>
            )}
          </View>
        )}
      </Card>

      <Card style={styles.section}>
        <BodyText variant="label" color={Colors.goldDark}>
          5. Visit Type & Notes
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
          disabled={!canSubmit}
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
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.secondary,
    borderRadius: Radii.md,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.sm + 2,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: Colors.obsidian,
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
  numChip: {
    minWidth: 42,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
  },
  emptySlotBox: {
    width: '100%',
    padding: Spacing.sm,
  },
  customBox: {
    gap: Spacing.sm,
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  col: {
    flex: 1,
    gap: Spacing.xs,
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
