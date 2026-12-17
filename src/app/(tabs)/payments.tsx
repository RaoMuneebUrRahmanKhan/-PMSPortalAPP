import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CreditCard } from 'lucide-react-native';
import {
  BodyText,
  Card,
  EmptyState,
  Heading,
  ScreenContainer,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { useBilling } from '@/services/api-hooks';
import { Colors, Spacing } from '@/theme';
import { formatDate, formatPkr } from '@/utils/format';

export default function PaymentsScreen() {
  const { data, isLoading, isRefetching, refetch } = useBilling();

  return (
    <ScreenContainer refreshing={isRefetching} onRefresh={refetch}>
      <Heading level="h1">Billing & Payments</Heading>

      {isLoading ? (
        <Skeleton height={130} />
      ) : (
        <>
          <Card variant="dark" style={styles.summaryCard}>
            <BodyText variant="label" color={Colors.goldLight}>
              Outstanding Balance
            </BodyText>
            <Heading level="display" color={Colors.onDark}>
              {formatPkr(data?.summary.outstandingBalance ?? 0)}
            </Heading>
            <View style={styles.summaryRow}>
              <View>
                <BodyText variant="caption" color={Colors.onDarkMuted}>
                  Total Billed
                </BodyText>
                <BodyText variant="bodyMedium" color={Colors.onDark}>
                  {formatPkr(data?.summary.totalBilled ?? 0)}
                </BodyText>
              </View>
              <View>
                <BodyText variant="caption" color={Colors.onDarkMuted}>
                  Total Paid
                </BodyText>
                <BodyText variant="bodyMedium" color={Colors.goldLight}>
                  {formatPkr(data?.summary.totalPaid ?? 0)}
                </BodyText>
              </View>
            </View>
          </Card>

          <Heading level="h2">Invoices</Heading>
          {(data?.invoices.length ?? 0) === 0 ? (
            <EmptyState
              icon={<CreditCard size={24} color={Colors.goldDark} />}
              title="No Invoices"
              description="Your clinic invoices and treatment charges will appear here."
            />
          ) : (
            data!.invoices.map((inv) => (
              <Card key={inv.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <BodyText variant="label" color={Colors.goldDark}>
                    {inv.invoice_code}
                  </BodyText>
                  <StatusBadge status={inv.status} />
                </View>
                <View style={styles.rowBetween}>
                  <Heading level="h3" uppercase={false}>
                    {formatPkr(inv.total)}
                  </Heading>
                  <BodyText variant="caption" color={Colors.stone}>
                    Balance: {formatPkr(inv.balance_due)}
                  </BodyText>
                </View>
                <BodyText variant="caption" color={Colors.muted}>
                  {inv.branch?.name} · Issued {formatDate(inv.created_at)}
                </BodyText>
                {inv.items.map((item) => (
                  <View key={item.id} style={styles.lineItem}>
                    <BodyText variant="bodySmall" style={styles.flex1}>
                      {item.description} × {item.quantity}
                    </BodyText>
                    <BodyText variant="bodySmall">
                      {formatPkr(item.line_total)}
                    </BodyText>
                  </View>
                ))}
              </Card>
            ))
          )}

          {(data?.payments.length ?? 0) > 0 ? (
            <>
              <Heading level="h2">Payment History</Heading>
              {data!.payments.map((pay) => (
                <Card key={pay.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <BodyText variant="bodyMedium">
                      {pay.is_refund ? 'Refund' : 'Payment'} · {pay.method}
                    </BodyText>
                    <BodyText
                      variant="bodyMedium"
                      color={pay.is_refund ? Colors.destructive : Colors.success}
                    >
                      {pay.is_refund ? '-' : '+'}
                      {formatPkr(pay.amount)}
                    </BodyText>
                  </View>
                  <BodyText variant="caption" color={Colors.stone}>
                    {formatDate(pay.paid_at)}
                    {pay.reference_number ? ` · Ref: ${pay.reference_number}` : ''}
                  </BodyText>
                </Card>
              ))}
            </>
          ) : null}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    gap: Spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.goldBorder,
  },
  card: {
    gap: Spacing.xs,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  flex1: {
    flex: 1,
  },
});
