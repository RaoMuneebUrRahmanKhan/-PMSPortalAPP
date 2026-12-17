import React from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Share2 } from 'lucide-react-native';
import {
  BodyText,
  Button,
  Card,
  EmptyState,
  Heading,
  ScreenContainer,
} from '@/components/ui';
import { usePrescriptions } from '@/services/api-hooks';
import { Colors, Radii, Spacing } from '@/theme';
import { formatDate } from '@/utils/format';

export default function PrescriptionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: prescriptions = [] } = usePrescriptions();
  const rx = prescriptions.find((p) => p.id === id);

  const handleShare = async () => {
    if (!rx) return;
    const lines = [
      `DaVinci Dental — Prescription ${rx.prescription_code}`,
      `Date: ${formatDate(rx.issued_at)}`,
      `Doctor: Dr. ${rx.doctor?.first_name ?? ''} ${rx.doctor?.last_name ?? ''}`,
      rx.diagnosis ? `Diagnosis: ${rx.diagnosis}` : '',
      '',
      'Medications:',
      ...rx.items.map(
        (m, idx) =>
          `${idx + 1}. ${m.medication_name} — ${m.dosage}, ${m.frequency} for ${m.duration}${m.instructions ? ` (${m.instructions})` : ''}`
      ),
    ].filter(Boolean);

    await Share.share({ message: lines.join('\n') });
  };

  return (
    <ScreenContainer>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={Colors.ink} />
        </Pressable>
        <Heading level="h1" style={styles.flex1}>
          Prescription
        </Heading>
        {rx ? (
          <Button
            title="Share"
            variant="outline"
            size="sm"
            leftIcon={<Share2 size={15} color={Colors.ink} />}
            onPress={handleShare}
          />
        ) : null}
      </View>

      {!rx ? (
        <EmptyState
          icon={<Share2 size={24} color={Colors.goldDark} />}
          title="Prescription Not Found"
          description="Return to Records and pull to refresh."
        />
      ) : (
        <>
          <Card variant="dark" style={styles.card}>
            <BodyText variant="label" color={Colors.goldLight}>
              {rx.prescription_code} · Read-Only
            </BodyText>
            <Heading level="h2" color={Colors.onDark}>
              {rx.diagnosis || 'Dental Prescription'}
            </Heading>
            <BodyText variant="bodySmall" color={Colors.onDarkMuted}>
              Dr. {rx.doctor?.first_name} {rx.doctor?.last_name} ({rx.doctor?.qualifications || 'Dentist'})
            </BodyText>
            <BodyText variant="caption" color={Colors.goldLight}>
              Issued {formatDate(rx.issued_at)} · {rx.branch?.name}
            </BodyText>
          </Card>

          <Heading level="h2">Prescribed Medications</Heading>

          {rx.items.map((item, idx) => (
            <Card key={item.id} style={styles.card}>
              <BodyText variant="label" color={Colors.goldDark}>
                Medication #{idx + 1} · {item.route || 'Oral'}
              </BodyText>
              <Heading level="h3" uppercase={false}>
                {item.medication_name}
              </Heading>
              <View style={styles.metaGrid}>
                <BodyText variant="bodySmall" color={Colors.stone}>
                  Dosage: {item.dosage}
                </BodyText>
                <BodyText variant="bodySmall" color={Colors.stone}>
                  Frequency: {item.frequency}
                </BodyText>
                <BodyText variant="bodySmall" color={Colors.stone}>
                  Duration: {item.duration}
                </BodyText>
              </View>
              {item.instructions ? (
                <BodyText variant="bodySmall" color={Colors.ink}>
                  Instructions: {item.instructions}
                </BodyText>
              ) : null}
            </Card>
          ))}

          {rx.notes ? (
            <Card variant="flat">
              <BodyText variant="label" color={Colors.stone}>
                Doctor Notes
              </BodyText>
              <BodyText variant="bodySmall">{rx.notes}</BodyText>
            </Card>
          ) : null}
        </>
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
  flex1: {
    flex: 1,
  },
  card: {
    gap: Spacing.xs,
  },
  metaGrid: {
    gap: 2,
    marginTop: 4,
  },
});
