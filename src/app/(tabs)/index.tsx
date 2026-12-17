import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  Building2,
  CalendarPlus,
  ChevronRight,
  CreditCard,
  FileText,
  Pill,
  Stethoscope,
} from 'lucide-react-native';
import {
  Avatar,
  BodyText,
  BrandHeader,
  Button,
  Card,
  Heading,
  ScreenContainer,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { useDashboard } from '@/services/api-hooks';
import { Colors, Radii, Spacing } from '@/theme';
import { formatDate, formatDateTime, formatPkr } from '@/utils/format';

export default function HomeScreen() {
  const { data, isLoading, isRefetching, refetch } = useDashboard();

  const patientName = data?.patient
    ? `${data.patient.first_name} ${data.patient.last_name}`
    : 'Patient';

  return (
    <ScreenContainer refreshing={isRefetching} onRefresh={refetch}>
      <View style={styles.headerRow}>
        <BrandHeader subtitle="Patient Portal" />
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => router.push('/notifications')}
            style={styles.bellBox}
            accessibilityLabel="Notifications"
          >
            <Bell size={20} color={Colors.ink} />
            {(data?.unreadNotificationsCount ?? 0) > 0 ? (
              <View style={styles.badgeDot}>
                <BodyText variant="caption" color="#FFFFFF" style={styles.badgeNum}>
                  {data!.unreadNotificationsCount > 9
                    ? '9+'
                    : data!.unreadNotificationsCount}
                </BodyText>
              </View>
            ) : null}
          </Pressable>
          <Pressable onPress={() => router.push('/(tabs)/profile')}>
            <Avatar name={patientName} size={38} variant="dark" />
          </Pressable>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.skeletonGroup}>
          <Skeleton height={160} borderRadius={Radii.lg} />
          <Skeleton height={110} borderRadius={Radii.lg} />
          <Skeleton height={110} borderRadius={Radii.lg} />
        </View>
      ) : (
        <>
          <Card variant="dark" style={styles.heroCard}>
            <View style={styles.heroTop}>
              <BodyText variant="label" color={Colors.goldLight}>
                {data?.patient?.patient_code ?? 'DaVinci Patient'}
              </BodyText>
              <StatusBadge status="ACTIVE" />
            </View>
            <Heading level="h1" color={Colors.onDark}>
              Welcome Back, {data?.patient?.first_name ?? 'Guest'}
            </Heading>

            {data?.nextAppointment ? (
              <View style={styles.nextAptBox}>
                <View style={styles.nextAptHeader}>
                  <BodyText variant="label" color={Colors.goldLight}>
                    Next Appointment
                  </BodyText>
                  <StatusBadge status={data.nextAppointment.status} />
                </View>
                <BodyText variant="bodyMedium" color={Colors.onDark}>
                  {formatDateTime(data.nextAppointment.scheduled_start)}
                </BodyText>
                <BodyText variant="bodySmall" color={Colors.onDarkMuted}>
                  Dr. {data.nextAppointment.doctor?.first_name}{' '}
                  {data.nextAppointment.doctor?.last_name} ·{' '}
                  {data.nextAppointment.branch?.name}
                </BodyText>
              </View>
            ) : (
              <BodyText variant="bodySmall" color={Colors.onDarkMuted}>
                No upcoming appointments scheduled. Book your next visit across our Lahore or Islamabad clinics.
              </BodyText>
            )}

            <View style={styles.heroBtns}>
              <Button
                title="Book Appointment"
                variant="gold"
                size="md"
                leftIcon={<CalendarPlus size={18} color={Colors.noir} />}
                onPress={() => router.push('/book-appointment')}
              />
              {data?.nextAppointment ? (
                <Button
                  title="Manage"
                  variant="outline"
                  size="md"
                  onPress={() => router.push('/(tabs)/appointments')}
                />
              ) : null}
            </View>
          </Card>

          <View style={styles.quickGrid}>
            <Pressable
              style={styles.quickItem}
              onPress={() => router.push('/doctors')}
            >
              <View style={styles.quickIcon}>
                <Stethoscope size={20} color={Colors.goldDark} />
              </View>
              <BodyText variant="bodySmall" color={Colors.ink}>
                Doctors
              </BodyText>
            </Pressable>
            <Pressable
              style={styles.quickItem}
              onPress={() => router.push('/branches')}
            >
              <View style={styles.quickIcon}>
                <Building2 size={20} color={Colors.goldDark} />
              </View>
              <BodyText variant="bodySmall" color={Colors.ink}>
                Branches
              </BodyText>
            </Pressable>
            <Pressable
              style={styles.quickItem}
              onPress={() => router.push('/(tabs)/records')}
            >
              <View style={styles.quickIcon}>
                <FileText size={20} color={Colors.goldDark} />
              </View>
              <BodyText variant="bodySmall" color={Colors.ink}>
                History
              </BodyText>
            </Pressable>
          </View>

          <Card>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleRow}>
                <CreditCard size={18} color={Colors.goldDark} />
                <Heading level="h3" uppercase={false}>
                  Billing Summary
                </Heading>
              </View>
              <Pressable onPress={() => router.push('/(tabs)/payments')}>
                <ChevronRight size={18} color={Colors.stone} />
              </Pressable>
            </View>
            <Heading level="h1" color={Colors.ink}>
              {formatPkr(data?.outstandingBalance ?? 0)}
            </Heading>
            <BodyText variant="bodySmall" color={Colors.stone}>
              {(data?.unpaidInvoicesCount ?? 0) > 0
                ? `${data?.unpaidInvoicesCount} invoice(s) awaiting payment`
                : 'All invoices are settled'}
            </BodyText>
          </Card>

          <Card>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleRow}>
                <Pill size={18} color={Colors.goldDark} />
                <Heading level="h3" uppercase={false}>
                  Recent Prescriptions
                </Heading>
              </View>
              <Pressable onPress={() => router.push('/(tabs)/records')}>
                <ChevronRight size={18} color={Colors.stone} />
              </Pressable>
            </View>
            {(data?.recentPrescriptions?.length ?? 0) === 0 ? (
              <BodyText variant="bodySmall" color={Colors.stone}>
                No prescriptions issued yet.
              </BodyText>
            ) : (
              data!.recentPrescriptions.map((rx) => (
                <Pressable
                  key={rx.id}
                  onPress={() => router.push(`/prescriptions/${rx.id}`)}
                  style={styles.listRow}
                >
                  <View style={styles.listRowMain}>
                    <BodyText variant="bodyMedium">
                      {rx.prescription_code} · {rx.diagnosis || 'Dental Prescription'}
                    </BodyText>
                    <BodyText variant="caption" color={Colors.stone}>
                      Dr. {rx.doctor?.first_name} {rx.doctor?.last_name} ·{' '}
                      {formatDate(rx.issued_at)}
                    </BodyText>
                  </View>
                  <ChevronRight size={16} color={Colors.stone} />
                </Pressable>
              ))
            )}
          </Card>

          {(data?.activeTreatmentPlans?.length ?? 0) > 0 ? (
            <Card>
              <View style={styles.cardHeader}>
                <Heading level="h3" uppercase={false}>
                  Ongoing Treatment Plans
                </Heading>
                <Pressable onPress={() => router.push('/(tabs)/records')}>
                  <ChevronRight size={18} color={Colors.stone} />
                </Pressable>
              </View>
              {data!.activeTreatmentPlans.map((plan) => {
                const done = plan.items.filter(
                  (i) => i.status === 'COMPLETED'
                ).length;
                return (
                  <View key={plan.id} style={styles.listRow}>
                    <View style={styles.listRowMain}>
                      <BodyText variant="bodyMedium">{plan.title}</BodyText>
                      <BodyText variant="caption" color={Colors.stone}>
                        {done} of {plan.items.length} procedures completed ·{' '}
                        {formatPkr(plan.estimated_total)}
                      </BodyText>
                    </View>
                    <StatusBadge status={plan.status} />
                  </View>
                );
              })}
            </Card>
          ) : null}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  bellBox: {
    width: 38,
    height: 38,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: Radii.pill,
    backgroundColor: Colors.destructive,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeNum: {
    fontSize: 10,
    lineHeight: 12,
  },
  skeletonGroup: {
    gap: Spacing.base,
  },
  heroCard: {
    gap: Spacing.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nextAptBox: {
    backgroundColor: 'rgba(250, 248, 244, 0.06)',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    padding: Spacing.md,
    gap: 4,
  },
  nextAptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBtns: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  quickItem: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    gap: 6,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: Colors.goldTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    gap: Spacing.sm,
  },
  listRowMain: {
    flex: 1,
    gap: 2,
  },
});
