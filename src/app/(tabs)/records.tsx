import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FileText,
  Pill,
  Stethoscope,
} from 'lucide-react-native';
import {
  BodyText,
  Card,
  EmptyState,
  Heading,
  ScreenContainer,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import {
  usePrescriptions,
  useRecords,
  useTreatments,
} from '@/services/api-hooks';
import { Colors, Radii, Spacing } from '@/theme';
import { formatDate, formatPkr } from '@/utils/format';

type RecordsTab = 'prescriptions' | 'treatments' | 'history' | 'documents';

export default function RecordsScreen() {
  const [tab, setTab] = useState<RecordsTab>('prescriptions');
  const rxQuery = usePrescriptions();
  const txQuery = useTreatments();
  const recQuery = useRecords();

  const refreshing =
    rxQuery.isRefetching || txQuery.isRefetching || recQuery.isRefetching;
  const onRefresh = () => {
    rxQuery.refetch();
    txQuery.refetch();
    recQuery.refetch();
  };

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={onRefresh}>
      <Heading level="h1">Dental Records</Heading>

      <View style={styles.tabsRow}>
        {(
          [
            { key: 'prescriptions', label: 'Rx' },
            { key: 'treatments', label: 'Plans' },
            { key: 'history', label: 'EMR' },
            { key: 'documents', label: 'Files' },
          ] as const
        ).map((t) => {
          const active = tab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setTab(t.key)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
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

      {tab === 'prescriptions' ? (
        rxQuery.isLoading ? (
          <Skeleton height={120} />
        ) : (rxQuery.data?.length ?? 0) === 0 ? (
          <EmptyState
            icon={<Pill size={24} color={Colors.goldDark} />}
            title="No Prescriptions"
            description="Doctor-issued prescriptions will appear here automatically."
          />
        ) : (
          rxQuery.data!.map((rx) => (
            <Pressable
              key={rx.id}
              onPress={() => router.push(`/prescriptions/${rx.id}`)}
            >
              <Card style={styles.card}>
                <View style={styles.rowBetween}>
                  <BodyText variant="label" color={Colors.goldDark}>
                    {rx.prescription_code}
                  </BodyText>
                  <BodyText variant="caption" color={Colors.stone}>
                    {formatDate(rx.issued_at)}
                  </BodyText>
                </View>
                <Heading level="h3" uppercase={false}>
                  {rx.diagnosis || 'Dental Prescription'}
                </Heading>
                <BodyText variant="bodySmall" color={Colors.stone}>
                  Dr. {rx.doctor?.first_name} {rx.doctor?.last_name} ·{' '}
                  {rx.items.length} medication(s)
                </BodyText>
                <View style={styles.linkRow}>
                  <BodyText variant="caption" color={Colors.goldDark}>
                    View Medications & Instructions
                  </BodyText>
                  <ChevronRight size={16} color={Colors.goldDark} />
                </View>
              </Card>
            </Pressable>
          ))
        )
      ) : null}

      {tab === 'treatments' ? (
        txQuery.isLoading ? (
          <Skeleton height={130} />
        ) : (txQuery.data?.length ?? 0) === 0 ? (
          <EmptyState
            icon={<ClipboardList size={24} color={Colors.goldDark} />}
            title="No Treatment Plans"
            description="Active and completed treatment plans will appear here."
          />
        ) : (
          txQuery.data!.map((plan) => (
            <Card key={plan.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Heading level="h3" uppercase={false} style={styles.flex1}>
                  {plan.title}
                </Heading>
                <StatusBadge status={plan.status} />
              </View>
              <BodyText variant="caption" color={Colors.stone}>
                Dr. {plan.doctor?.first_name} {plan.doctor?.last_name} · Est.{' '}
                {formatPkr(plan.estimated_total)}
              </BodyText>
              <View style={styles.stepsList}>
                {plan.items.map((item, idx) => (
                  <View key={item.id} style={styles.stepRow}>
                    <View style={styles.stepNum}>
                      <BodyText variant="caption" color={Colors.goldDark}>
                        {idx + 1}
                      </BodyText>
                    </View>
                    <View style={styles.flex1}>
                      <BodyText variant="bodySmall">
                        {item.procedure_name}
                        {item.tooth_number ? ` (Tooth #${item.tooth_number})` : ''}
                      </BodyText>
                      <BodyText variant="caption" color={Colors.muted}>
                        {formatPkr(item.estimated_fee - item.discount)}
                      </BodyText>
                    </View>
                    <StatusBadge status={item.status} />
                  </View>
                ))}
              </View>
            </Card>
          ))
        )
      ) : null}

      {tab === 'history' ? (
        recQuery.isLoading ? (
          <Skeleton height={130} />
        ) : (recQuery.data?.consultations?.length ?? 0) === 0 ? (
          <EmptyState
            icon={<Stethoscope size={24} color={Colors.goldDark} />}
            title="No Consultation History"
            description="Clinical consultations, diagnoses, and follow-up notes will appear here."
          />
        ) : (
          recQuery.data!.consultations.map((c) => (
            <Card key={c.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <BodyText variant="label" color={Colors.goldDark}>
                  {c.branch?.name ?? 'Clinic Visit'}
                </BodyText>
                <BodyText variant="caption" color={Colors.stone}>
                  {formatDate(c.created_at)}
                </BodyText>
              </View>
              <Heading level="h3" uppercase={false}>
                {c.chief_complaint}
              </Heading>
              {c.diagnosis ? (
                <BodyText variant="bodySmall" color={Colors.ink}>
                  Diagnosis: {c.diagnosis}
                </BodyText>
              ) : null}
              {c.clinical_findings ? (
                <BodyText variant="bodySmall" color={Colors.stone}>
                  Findings: {c.clinical_findings}
                </BodyText>
              ) : null}
              {c.follow_up_notes ? (
                <BodyText variant="caption" color={Colors.goldDark}>
                  Follow-up: {c.follow_up_notes}
                </BodyText>
              ) : null}
            </Card>
          ))
        )
      ) : null}

      {tab === 'documents' ? (
        recQuery.isLoading ? (
          <Skeleton height={110} />
        ) : (recQuery.data?.documents?.length ?? 0) === 0 ? (
          <EmptyState
            icon={<FileText size={24} color={Colors.goldDark} />}
            title="No Reports or X-Rays"
            description="Dental X-rays, scans, and lab reports uploaded by your clinic will appear here."
          />
        ) : (
          recQuery.data!.documents.map((doc) => (
            <Pressable
              key={doc.id}
              onPress={() => {
                if (doc.signedUrl) Linking.openURL(doc.signedUrl);
              }}
            >
              <Card style={styles.card}>
                <View style={styles.rowBetween}>
                  <BodyText variant="label" color={Colors.goldDark}>
                    {doc.category.replace(/_/g, ' ')}
                  </BodyText>
                  <ExternalLink size={16} color={Colors.stone} />
                </View>
                <Heading level="h3" uppercase={false}>
                  {doc.title}
                </Heading>
                <BodyText variant="caption" color={Colors.stone}>
                  {doc.fileName} · {formatDate(doc.createdAt)}
                </BodyText>
              </Card>
            </Pressable>
          ))
        )
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  tabsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  card: {
    gap: Spacing.xs,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: Spacing.xs,
  },
  stepsList: {
    marginTop: Spacing.sm,
    gap: Spacing.sm,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: Radii.pill,
    backgroundColor: Colors.goldTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
