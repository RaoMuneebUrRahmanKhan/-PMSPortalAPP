import React, { useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { ArrowLeft, Download, Share2 } from 'lucide-react-native';
import {
  BodyText,
  Button,
  Card,
  EmptyState,
  Heading,
  ScreenContainer,
  useToast,
} from '@/components/ui';
import { usePrescriptions } from '@/services/api-hooks';
import type { Prescription } from '@/types/api';
import { Colors, Radii, Spacing } from '@/theme';
import { formatDate } from '@/utils/format';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPrescriptionHtml(rx: Prescription): string {
  const rows = rx.items
    .map(
      (item, idx) => `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #E1DDD6;">${idx + 1}</td>
        <td style="padding:10px;border-bottom:1px solid #E1DDD6;"><strong>${escapeHtml(item.medication_name)}</strong><br/><span style="color:#7A7469;font-size:11px;">${escapeHtml(item.route || 'Oral')}</span></td>
        <td style="padding:10px;border-bottom:1px solid #E1DDD6;">${escapeHtml(item.dosage)}</td>
        <td style="padding:10px;border-bottom:1px solid #E1DDD6;">${escapeHtml(item.frequency)}</td>
        <td style="padding:10px;border-bottom:1px solid #E1DDD6;">${escapeHtml(item.duration)}</td>
        <td style="padding:10px;border-bottom:1px solid #E1DDD6;">${escapeHtml(item.instructions || '—')}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #111110; margin: 0; padding: 32px; background: #FAF8F4; }
        .sheet { background: #FFFFFF; border: 1px solid #E1DDD6; border-radius: 12px; overflow: hidden; }
        .header { background: #141413; color: #FAF8F4; padding: 24px 28px; border-bottom: 3px solid #C9A96E; display: flex; justify-content: space-between; align-items: center; }
        .brand { font-size: 20px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase; }
        .sub { font-size: 11px; color: #DFC38C; letter-spacing: 2px; text-transform: uppercase; margin-top: 4px; }
        .body { padding: 24px 28px; }
        .meta { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 13px; color: #57534A; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 12px; }
        th { background: #F3EFE7; text-align: left; padding: 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #57534A; border-bottom: 1px solid #C9A96E; }
        .notes { margin-top: 20px; padding: 14px; background: #FAF8F4; border-left: 3px solid #C9A96E; font-size: 13px; color: #57534A; }
        .footer { padding: 16px 28px; font-size: 11px; color: #7A7469; border-top: 1px solid #E1DDD6; display: flex; justify-content: space-between; }
      </style>
    </head>
    <body>
      <div class="sheet">
        <div class="header">
          <div>
            <div class="brand">DaVinci Dental</div>
            <div class="sub">${escapeHtml(rx.branch?.name || 'Dental Clinic')}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:13px;color:#DFC38C;letter-spacing:1.5px;">${escapeHtml(rx.prescription_code)}</div>
            <div style="font-size:12px;color:#FAF8F4;opacity:0.8;">${escapeHtml(formatDate(rx.issued_at))}</div>
          </div>
        </div>
        <div class="body">
          <div class="meta">
            <div>
              <strong style="color:#111110;">Prescribing Doctor</strong><br/>
              Dr. ${escapeHtml(rx.doctor?.first_name || '')} ${escapeHtml(rx.doctor?.last_name || '')}<br/>
              ${escapeHtml(rx.doctor?.qualifications || rx.doctor?.specialization || 'Dentist')}
            </div>
            <div style="text-align:right;">
              <strong style="color:#111110;">Diagnosis / Indication</strong><br/>
              ${escapeHtml(rx.diagnosis || 'Dental Prescription')}
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Medication</th>
                <th>Dosage</th>
                <th>Frequency</th>
                <th>Duration</th>
                <th>Instructions</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          ${rx.notes ? `<div class="notes"><strong>Doctor Notes:</strong> ${escapeHtml(rx.notes)}</div>` : ''}
        </div>
        <div class="footer">
          <span>Read-only patient copy · Issued by DaVinci Dental PMS</span>
          <span>${escapeHtml(rx.branch?.phone || '')}</span>
        </div>
      </div>
    </body>
  </html>`;
}

export default function PrescriptionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: prescriptions = [] } = usePrescriptions();
  const { showToast } = useToast();
  const [exporting, setExporting] = useState(false);

  const rx = prescriptions.find((p) => p.id === id);

  const handleExportPdf = async () => {
    if (!rx) return;
    setExporting(true);
    try {
      const html = buildPrescriptionHtml(rx);
      const { uri } = await Print.printToFileAsync({ html });
      if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(uri, {
          UTI: '.pdf',
          mimeType: 'application/pdf',
          dialogTitle: `DaVinci Prescription ${rx.prescription_code}`,
        });
        showToast('Prescription PDF ready to save or share.', 'success');
      } else {
        await Print.printAsync({ html });
      }
    } catch {
      showToast('Unable to generate PDF. Falling back to text share.', 'error');
      const text = [
        `DaVinci Dental — ${rx.prescription_code}`,
        `Date: ${formatDate(rx.issued_at)}`,
        `Doctor: Dr. ${rx.doctor?.first_name ?? ''} ${rx.doctor?.last_name ?? ''}`,
        ...rx.items.map(
          (m, idx) =>
            `${idx + 1}. ${m.medication_name} — ${m.dosage}, ${m.frequency} for ${m.duration}`
        ),
      ].join('\n');
      await Share.share({ message: text });
    } finally {
      setExporting(false);
    }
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
            title="PDF"
            variant="gold"
            size="sm"
            loading={exporting}
            leftIcon={<Download size={15} color={Colors.noir} />}
            onPress={handleExportPdf}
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
              Dr. {rx.doctor?.first_name} {rx.doctor?.last_name} (
              {rx.doctor?.qualifications || 'Dentist'})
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

          <Button
            title="Download / Share Branded PDF"
            variant="primary"
            size="lg"
            loading={exporting}
            leftIcon={<Download size={18} color={Colors.onDark} />}
            onPress={handleExportPdf}
          />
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
