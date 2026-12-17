import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, CalendarPlus, Stethoscope } from 'lucide-react-native';
import {
  Avatar,
  BodyText,
  Button,
  Card,
  EmptyState,
  Heading,
  ScreenContainer,
  Skeleton,
} from '@/components/ui';
import { useBranches, useDoctors } from '@/services/api-hooks';
import { Colors, Radii, Spacing } from '@/theme';
import { formatPkr } from '@/utils/format';

export default function DoctorsScreen() {
  const [branchId, setBranchId] = useState<string | undefined>(undefined);
  const { data: branches = [] } = useBranches();
  const { data: doctors = [], isLoading, isRefetching, refetch } = useDoctors(branchId);

  return (
    <ScreenContainer refreshing={isRefetching} onRefresh={refetch}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={Colors.ink} />
        </Pressable>
        <Heading level="h1" style={styles.title}>
          Our Specialists
        </Heading>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        <Pressable
          onPress={() => setBranchId(undefined)}
          style={[styles.chip, !branchId && styles.chipActive]}
        >
          <BodyText variant="bodySmall" color={!branchId ? Colors.onDark : Colors.ink}>
            All Branches
          </BodyText>
        </Pressable>
        {branches.map((b) => {
          const active = branchId === b.id;
          return (
            <Pressable
              key={b.id}
              onPress={() => setBranchId(b.id)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <BodyText variant="bodySmall" color={active ? Colors.onDark : Colors.ink}>
                {b.name}
              </BodyText>
            </Pressable>
          );
        })}
      </ScrollView>

      {isLoading ? (
        <Skeleton height={150} />
      ) : doctors.length === 0 ? (
        <EmptyState
          icon={<Stethoscope size={24} color={Colors.goldDark} />}
          title="No Doctors Available"
          description="No active specialists matched the selected branch."
        />
      ) : (
        doctors.map((doc) => {
          const fullName = `Dr. ${doc.first_name} ${doc.last_name}`;
          const fee =
            doc.doctor_branches.find((db) =>
              branchId ? db.branch_id === branchId : db.is_primary
            )?.consultation_fee ?? doc.default_consultation_fee;

          return (
            <Card key={doc.id} style={styles.docCard}>
              <View style={styles.docTop}>
                <Avatar name={fullName} size={52} variant="dark" />
                <View style={styles.docInfo}>
                  <BodyText variant="label" color={Colors.goldDark}>
                    {doc.doctor_code} · {doc.specialization}
                  </BodyText>
                  <Heading level="h3" uppercase={false}>
                    {fullName}
                  </Heading>
                  <BodyText variant="caption" color={Colors.stone}>
                    {doc.qualifications}
                    {doc.experience_years ? ` · ${doc.experience_years} yrs exp` : ''}
                  </BodyText>
                </View>
              </View>

              {doc.bio ? (
                <BodyText variant="bodySmall" color={Colors.stone}>
                  {doc.bio}
                </BodyText>
              ) : null}

              <View style={styles.docFooter}>
                <View>
                  <BodyText variant="caption" color={Colors.muted}>
                    Consultation Fee
                  </BodyText>
                  <BodyText variant="bodyMedium">{formatPkr(fee)}</BodyText>
                </View>
                <Button
                  title="Book Visit"
                  variant="primary"
                  size="sm"
                  leftIcon={<CalendarPlus size={16} color={Colors.onDark} />}
                  onPress={() =>
                    router.push({
                      pathname: '/book-appointment',
                      params: { doctorId: doc.id, branchId: branchId ?? '' },
                    })
                  }
                />
              </View>
            </Card>
          );
        })
      )}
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
  title: {
    flex: 1,
  },
  filterRow: {
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  docCard: {
    gap: Spacing.md,
  },
  docTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  docInfo: {
    flex: 1,
    gap: 2,
  },
  docFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
});
