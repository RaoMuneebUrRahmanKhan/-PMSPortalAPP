import React from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, MapPin, Phone } from 'lucide-react-native';
import {
  BodyText,
  Button,
  Card,
  Heading,
  ScreenContainer,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { useBranches } from '@/services/api-hooks';
import { Colors, Radii, Spacing } from '@/theme';

export default function BranchesScreen() {
  const { data: branches = [], isLoading, isRefetching, refetch } = useBranches();

  return (
    <ScreenContainer refreshing={isRefetching} onRefresh={refetch}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={Colors.ink} />
        </Pressable>
        <Heading level="h1" style={styles.title}>
          Clinic Branches
        </Heading>
      </View>

      {isLoading ? (
        <Skeleton height={140} />
      ) : (
        branches.map((b) => (
          <Card key={b.id} style={styles.card}>
            <View style={styles.header}>
              <View style={styles.titleWrap}>
                <BodyText variant="label" color={Colors.goldDark}>
                  {b.code} · {b.city}
                </BodyText>
                <Heading level="h2">{b.name}</Heading>
              </View>
              <StatusBadge
                status={b.is_headquarters ? 'CONFIRMED' : 'ACTIVE'}
                labelOverride={b.is_headquarters ? 'HQ' : 'Clinic'}
              />
            </View>

            <View style={styles.metaRow}>
              <MapPin size={16} color={Colors.stone} />
              <BodyText variant="bodySmall" color={Colors.stone} style={styles.metaText}>
                {b.address}, {b.city}
              </BodyText>
            </View>

            {b.phone ? (
              <View style={styles.metaRow}>
                <Phone size={16} color={Colors.stone} />
                <BodyText variant="bodySmall" color={Colors.stone}>
                  {b.phone}
                </BodyText>
              </View>
            ) : null}

            <View style={styles.actions}>
              {b.phone ? (
                <Button
                  title="Call Clinic"
                  variant="outline"
                  size="sm"
                  onPress={() => Linking.openURL(`tel:${b.phone}`)}
                />
              ) : null}
              <Button
                title="Directions"
                variant="secondary"
                size="sm"
                onPress={() =>
                  Linking.openURL(
                    `https://maps.google.com/?q=${encodeURIComponent(
                      `DaVinci Dental ${b.address} ${b.city}`
                    )}`
                  )
                }
              />
              <Button
                title="Book Here"
                variant="primary"
                size="sm"
                onPress={() =>
                  router.push({
                    pathname: '/book-appointment',
                    params: { branchId: b.id },
                  })
                }
              />
            </View>
          </Card>
        ))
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
  card: {
    gap: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleWrap: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  metaText: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
});
