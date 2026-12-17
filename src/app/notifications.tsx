import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Bell, CheckCheck } from 'lucide-react-native';
import {
  BodyText,
  Button,
  Card,
  EmptyState,
  Heading,
  ScreenContainer,
  Skeleton,
} from '@/components/ui';
import {
  useMarkNotificationsRead,
  useNotifications,
} from '@/services/api-hooks';
import { Colors, Radii, Spacing } from '@/theme';
import { formatDateTime } from '@/utils/format';

export default function NotificationsScreen() {
  const { data: items = [], isLoading, isRefetching, refetch } = useNotifications();
  const markRead = useMarkNotificationsRead();

  return (
    <ScreenContainer refreshing={isRefetching} onRefresh={refetch}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={Colors.ink} />
        </Pressable>
        <Heading level="h1" style={styles.title}>
          Notifications
        </Heading>
        {items.some((n) => !n.is_read) ? (
          <Button
            title="Read All"
            variant="ghost"
            size="sm"
            leftIcon={<CheckCheck size={16} color={Colors.goldDark} />}
            onPress={() => markRead.mutate(undefined)}
          />
        ) : (
          <View style={styles.spacer} />
        )}
      </View>

      {isLoading ? (
        <Skeleton height={100} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell size={24} color={Colors.goldDark} />}
          title="No Notifications"
          description="Appointment confirmations, prescription updates, and clinic reminders will appear here."
        />
      ) : (
        items.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => {
              if (!item.is_read) markRead.mutate(item.id);
            }}
          >
            <Card variant={item.is_read ? 'default' : 'gold'}>
              <View style={styles.itemHeader}>
                <BodyText variant="label" color={Colors.goldDark}>
                  {item.type.replace(/_/g, ' ')}
                </BodyText>
                {!item.is_read ? <View style={styles.unreadDot} /> : null}
              </View>
              <Heading level="h3" uppercase={false} style={styles.itemTitle}>
                {item.title}
              </Heading>
              <BodyText variant="bodySmall" color={Colors.stone}>
                {item.body}
              </BodyText>
              <BodyText variant="caption" color={Colors.muted} style={styles.time}>
                {formatDateTime(item.created_at)}
              </BodyText>
            </Card>
          </Pressable>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  spacer: {
    width: 60,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.goldDark,
  },
  itemTitle: {
    marginTop: 4,
    marginBottom: 4,
  },
  time: {
    marginTop: Spacing.sm,
  },
});
