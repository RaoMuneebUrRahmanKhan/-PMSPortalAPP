import React, { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  Building2,
  FileCheck2,
  KeyRound,
  LogOut,
  MessageSquareHeart,
  Shield,
  Stethoscope,
  Trash2,
} from 'lucide-react-native';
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
  useToast,
} from '@/components/ui';
import { useAuth } from '@/modules/auth/auth-context';
import { API_BASE_URL, ApiError } from '@/services/api-client';
import {
  useChangePassword,
  useDeleteAccount,
  useProfile,
  useUpdateProfile,
} from '@/services/api-hooks';
import { Colors, Radii, Spacing } from '@/theme';
import { formatDate } from '@/utils/format';

export default function ProfileScreen() {
  const { signOut } = useAuth();
  const { showToast } = useToast();
  const { data, isLoading, isRefetching, refetch } = useProfile();
  const updateMutation = useUpdateProfile();
  const deleteMutation = useDeleteAccount();
  const changePasswordMutation = useChangePassword();
  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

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
    try {
      await updateMutation.mutateAsync({
        phone: phone.trim() || undefined,
        email: email.trim(),
        address: address.trim(),
        city: city.trim(),
      });
      showToast('Contact details updated.', 'success');
      setEditOpen(false);
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Unable to update contact details.',
        'error'
      );
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) return;
    setPasswordError(null);
    try {
      await changePasswordMutation.mutateAsync({ currentPassword, newPassword });
      showToast('Password updated. Other devices were signed out.', 'success');
      setPasswordOpen(false);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPasswordError(
        err instanceof ApiError
          ? err.message
          : 'Unable to update password. Please try again.'
      );
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword.trim()) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deletePassword);
      setDeleteOpen(false);
      await signOut();
      router.replace('/(auth)/login');
    } catch (err) {
      setDeleteError(
        err instanceof ApiError
          ? err.message
          : 'Unable to delete account. Please try again.'
      );
    }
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

          <Card style={styles.card}>
            <BodyText variant="label" color={Colors.goldDark}>
              Security & Legal
            </BodyText>
            <Button
              title="Change Password"
              variant="outline"
              size="md"
              leftIcon={<KeyRound size={18} color={Colors.ink} />}
              onPress={() => {
                setCurrentPassword('');
                setNewPassword('');
                setPasswordError(null);
                setPasswordOpen(true);
              }}
            />
            <Button
              title="Privacy Policy"
              variant="outline"
              size="md"
              leftIcon={<Shield size={18} color={Colors.ink} />}
              onPress={() => Linking.openURL(`${API_BASE_URL}/privacy`)}
            />
            <Button
              title="Terms of Service"
              variant="outline"
              size="md"
              leftIcon={<FileCheck2 size={18} color={Colors.ink} />}
              onPress={() => Linking.openURL(`${API_BASE_URL}/terms`)}
            />
          </Card>

          <Button
            title="Sign Out"
            variant="primary"
            size="lg"
            leftIcon={<LogOut size={18} color={Colors.onDark} />}
            onPress={signOut}
          />

          <Button
            title="Delete Account"
            variant="destructive"
            size="md"
            leftIcon={<Trash2 size={16} color="#FFFFFF" />}
            onPress={() => {
              setDeletePassword('');
              setDeleteError(null);
              setDeleteOpen(true);
            }}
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

      <ModalSheet
        visible={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="Change Password"
      >
        <View style={styles.modalBody}>
          <BodyText variant="bodySmall" color={Colors.stone}>
            For security, updating your password will sign out any other active
            devices.
          </BodyText>
          {passwordError ? (
            <View style={styles.errorBox}>
              <BodyText variant="bodySmall" color={Colors.destructive}>
                {passwordError}
              </BodyText>
            </View>
          ) : null}
          <Input
            label="Current Password"
            placeholder="Enter current password"
            isPassword
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
          <Input
            label="New Password"
            placeholder="Min 8 chars, upper, lower & number"
            isPassword
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <Button
            title="Update Password"
            variant="primary"
            size="lg"
            fullWidth
            loading={changePasswordMutation.isPending}
            disabled={!currentPassword || newPassword.length < 8}
            onPress={handleChangePassword}
          />
        </View>
      </ModalSheet>

      <ModalSheet
        visible={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Mobile Account"
      >
        <View style={styles.modalBody}>
          <BodyText variant="bodySmall" color={Colors.stone}>
            This permanently revokes your mobile app login, removes your active
            sessions, and disables push notifications. Enter your password to
            confirm.
          </BodyText>
          {deleteError ? (
            <View style={styles.errorBox}>
              <BodyText variant="bodySmall" color={Colors.destructive}>
                {deleteError}
              </BodyText>
            </View>
          ) : null}
          <Input
            label="Confirm Password"
            placeholder="Enter your password"
            isPassword
            value={deletePassword}
            onChangeText={setDeletePassword}
          />
          <Button
            title="Permanently Delete Account"
            variant="destructive"
            size="lg"
            fullWidth
            loading={deleteMutation.isPending}
            disabled={!deletePassword.trim()}
            onPress={handleDeleteAccount}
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
  errorBox: {
    backgroundColor: Colors.destructiveBg,
    borderColor: Colors.destructiveBorder,
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
});
