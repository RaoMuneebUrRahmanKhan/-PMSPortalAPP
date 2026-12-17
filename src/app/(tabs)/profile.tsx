import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Building2, LogOut, MessageSquareHeart, Stethoscope } from 'lucide-react-native';
import {
  Avatar,
  BodyText,
  Button,
  Card,
  Heading,
  Input,
  ModalSheet,
  ScreenContainer,
  Skeleton,
} from '@/components/ui';
import { useAuth } from '@/modules/auth/auth-context';
import { useProfile, useUpdateProfile } from '@/services/api-hooks';
import { Colors, Spacing } from '@/theme';
import { formatDate } from '@/utils/format';

export default function ProfileScreen() {
  const { signOut } = useAuth();
  const { data, isLoading, isRefetching, refetch } = useProfile();
  const updateMutation = useUpdateProfile();
  const [editOpen, setEditOpen] = useState(false);

  const patient = data?.patient;
  const fullName = patient
    ? `${patient.first_name} ${patient.last_name}`
    : 'Patient';

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');

  const openEdit = () => {
    setPhone(patient?.phone ?? '');
    setEmail(patient?.email ?? '');
    setAddress(patient?.address ?? '');
    setCity(patient?.city ?? '');
    setEditOpen(true);
  };

  const handleSave = async () => {
    await updateMutation.mutateAsync({
      phone: phone.trim() || undefined,
      email: email.trim(),
      address: address.trim(),
      city: city.trim(),
    });
    setEditOpen(false);
  };

  return (
    <ScreenContainer refreshing={isRefetching} onRefresh={refetch}>
      <Heading level="h1">Patient Profile</Heading>

      {isLoading ? (
        <Skeleton height={150} />
      ) : (
        <>
          <Card variant="dark" style={styles.idCard}>
            <View style={styles.idRow}>
              <Avatar name={fullName} size={56} variant="gold" />
              <View style={styles.flex1}>
                <BodyText variant="label" color={Colors.goldLight}>
                  {patient?.patient_code ?? 'PAT-XXXXXX'}
                </BodyText>
                <Heading level="h2" color={Colors.onDark}>
                  {fullName}
                </Heading>
                <BodyText variant="caption" color={Colors.onDarkMuted}>
                  {patient?.registered_branch?.name ?? 'DaVinci Dental'}
                </BodyText>
              </View>
            </View>
            <Button
              title="Edit Contact Details"
              variant="gold"
              size="sm"
              onPress={openEdit}
            />
          </Card>

          <Card style={styles.card}>
            <BodyText variant="label" color={Colors.goldDark}>
              Personal Information
            </BodyText>
            <BodyText variant="bodySmall">Phone: {patient?.phone}</BodyText>
            <BodyText variant="bodySmall">
              Email: {patient?.email || 'Not set'}
            </BodyText>
            <BodyText variant="bodySmall">
              Date of Birth:{' '}
              {patient?.date_of_birth ? formatDate(patient.date_of_birth) : '—'}
            </BodyText>
            <BodyText variant="bodySmall">
              Address: {patient?.address || 'Not set'}
            </BodyText>
            <BodyText variant="bodySmall">
              Blood Group: {patient?.blood_group || 'Not recorded'}
            </BodyText>
          </Card>

          <Card style={styles.card}>
            <BodyText variant="label" color={Colors.goldDark}>
              Clinic & Support
            </BodyText>
            <Button
              title="Clinic Branches & Hours"
              variant="outline"
              size="md"
              leftIcon={<Building2 size={18} color={Colors.ink} />}
              onPress={() => router.push('/branches')}
            />
            <Button
              title="Our Dental Specialists"
              variant="outline"
              size="md"
              leftIcon={<Stethoscope size={18} color={Colors.ink} />}
              onPress={() => router.push('/doctors')}
            />
            <Button
              title="Feedback & Support"
              variant="outline"
              size="md"
              leftIcon={<MessageSquareHeart size={18} color={Colors.ink} />}
              onPress={() => router.push('/feedback')}
            />
          </Card>

          <Button
            title="Sign Out"
            variant="destructive"
            size="lg"
            leftIcon={<LogOut size={18} color="#FFFFFF" />}
            onPress={signOut}
          />
        </>
      )}

      <ModalSheet
        visible={editOpen}
        onClose={() => setEditOpen(false)}
        title="Update Contact Info"
      >
        <View style={styles.modalBody}>
          <Input label="Phone" value={phone} onChangeText={setPhone} />
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
          />
          <Input label="Address" value={address} onChangeText={setAddress} />
          <Input label="City" value={city} onChangeText={setCity} />
          <Button
            title="Save Changes"
            variant="primary"
            size="lg"
            fullWidth
            loading={updateMutation.isPending}
            onPress={handleSave}
          />
        </View>
      </ModalSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  idCard: {
    gap: Spacing.md,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  flex1: {
    flex: 1,
    gap: 2,
  },
  card: {
    gap: Spacing.sm,
  },
  modalBody: {
    gap: Spacing.md,
  },
});
