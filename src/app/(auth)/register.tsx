import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  BodyText,
  BrandHeader,
  Button,
  Card,
  Heading,
  Input,
  ModalSheet,
  ScreenContainer,
} from '@/components/ui';
import { useAuth } from '@/modules/auth/auth-context';
import { ApiError, apiRequest } from '@/services/api-client';
import { useBranches } from '@/services/api-hooks';
import { Colors, Radii, Spacing } from '@/theme';

const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  dateOfBirth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY']),
  phone: z.string().trim().min(7, 'Valid phone number is required'),
  email: z.string().trim().email('Enter a valid email').optional().or(z.literal('')),
  branchId: z.string().min(1, 'Select your preferred branch'),
  existingPatientCode: z.string().trim().optional(),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Include 1 uppercase letter')
    .regex(/[a-z]/, 'Include 1 lowercase letter')
    .regex(/[0-9]/, 'Include 1 number'),
});

type RegisterValues = z.infer<typeof registerSchema>;

const GENDERS: { value: RegisterValues['gender']; label: string }[] = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];

export default function RegisterScreen() {
  const { signInWithTokens } = useAuth();
  const { data: branches = [] } = useBranches();
  const [serverError, setServerError] = useState<string | null>(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpInfo, setOtpInfo] = useState<string | null>(null);
  const [pendingPayload, setPendingPayload] = useState<RegisterValues | null>(null);
  const [linkingBusy, setLinkingBusy] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      gender: 'MALE',
      phone: '',
      email: '',
      branchId: 'branch_gulberg_hq',
      existingPatientCode: '',
      password: '',
    },
  });

  const selectedGender = useWatch({ control, name: 'gender' });
  const selectedBranch = useWatch({ control, name: 'branchId' });

  const submitRegistration = async (values: RegisterValues, otp?: string) => {
    setServerError(null);
    const res = await apiRequest<{
      accessToken: string;
      refreshToken: string;
    }>('/api/mobile/v1/auth/register', {
      method: 'POST',
      auth: false,
      body: {
        ...values,
        email: values.email || undefined,
        existingPatientCode: values.existingPatientCode || undefined,
        otpCode: otp,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
      },
    });
    await signInWithTokens(res.accessToken, res.refreshToken);
    router.replace('/(tabs)');
  };

  const onSubmit = async (values: RegisterValues) => {
    try {
      await submitRegistration(values);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EXISTING_PATIENT_LINK_REQUIRED') {
        setPendingPayload(values);
        setOtpModalOpen(true);
        try {
          const otpRes = await apiRequest<{ devOtpPreview?: string }>(
            '/api/mobile/v1/auth/request-otp',
            {
              method: 'POST',
              auth: false,
              body: {
                target: values.phone,
                channel: 'SMS',
                purpose: 'LINK_ACCOUNT',
              },
            }
          );
          setOtpInfo(
            otpRes.devOtpPreview
              ? `Verification code sent (Dev preview: ${otpRes.devOtpPreview})`
              : 'A 6-digit verification code has been sent to your phone.'
          );
        } catch {
          setOtpInfo('Enter the 6-digit verification code sent to your phone.');
        }
      } else if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Registration failed. Please check your connection.');
      }
    }
  };

  const handleConfirmLink = async () => {
    if (!pendingPayload || otpCode.trim().length !== 6) return;
    setLinkingBusy(true);
    try {
      await submitRegistration(pendingPayload, otpCode.trim());
      setOtpModalOpen(false);
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : 'Invalid verification code.'
      );
      setOtpModalOpen(false);
    } finally {
      setLinkingBusy(false);
    }
  };

  return (
    <ScreenContainer keyboardAware edges={['top', 'bottom']}>
      <BrandHeader subtitle="Patient Registration" />

      <View style={styles.header}>
        <Heading level="h1">Create or Link Account</Heading>
        <BodyText variant="bodySmall" color={Colors.stone}>
          New patients receive a DaVinci Patient ID. Existing clinic patients can securely link their record via OTP.
        </BodyText>
      </View>

      <Card style={styles.card}>
        {serverError ? (
          <View style={styles.errorBox}>
            <BodyText variant="bodySmall" color={Colors.destructive}>
              {serverError}
            </BodyText>
          </View>
        ) : null}

        <View style={styles.row}>
          <View style={styles.half}>
            <Controller
              control={control}
              name="firstName"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="First Name"
                  placeholder="Ayesha"
                  value={value}
                  onChangeText={onChange}
                  error={errors.firstName?.message}
                />
              )}
            />
          </View>
          <View style={styles.half}>
            <Controller
              control={control}
              name="lastName"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Last Name"
                  placeholder="Khan"
                  value={value}
                  onChangeText={onChange}
                  error={errors.lastName?.message}
                />
              )}
            />
          </View>
        </View>

        <Controller
          control={control}
          name="dateOfBirth"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Date of Birth"
              placeholder="YYYY-MM-DD (e.g. 1994-05-18)"
              value={value}
              onChangeText={onChange}
              error={errors.dateOfBirth?.message}
            />
          )}
        />

        <View style={styles.fieldGroup}>
          <BodyText variant="bodySmall" color={Colors.ink}>
            Gender
          </BodyText>
          <View style={styles.chipsRow}>
            {GENDERS.map((g) => {
              const active = selectedGender === g.value;
              return (
                <Pressable
                  key={g.value}
                  onPress={() => setValue('gender', g.value)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <BodyText
                    variant="bodySmall"
                    color={active ? Colors.onDark : Colors.ink}
                  >
                    {g.label}
                  </BodyText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Controller
          control={control}
          name="phone"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Phone Number"
              placeholder="+92 300 1234567"
              keyboardType="phone-pad"
              value={value}
              onChangeText={onChange}
              error={errors.phone?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Email (Optional)"
              placeholder="patient@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={value}
              onChangeText={onChange}
              error={errors.email?.message}
            />
          )}
        />

        <View style={styles.fieldGroup}>
          <BodyText variant="bodySmall" color={Colors.ink}>
            Preferred Clinic Branch
          </BodyText>
          <View style={styles.branchList}>
            {branches.map((b) => {
              const active = selectedBranch === b.id;
              return (
                <Pressable
                  key={b.id}
                  onPress={() => setValue('branchId', b.id)}
                  style={[styles.branchItem, active && styles.branchItemActive]}
                >
                  <BodyText
                    variant="bodyMedium"
                    color={active ? Colors.onDark : Colors.ink}
                  >
                    {b.name}
                  </BodyText>
                  <BodyText
                    variant="caption"
                    color={active ? Colors.goldLight : Colors.stone}
                  >
                    {b.city} · {b.code}
                  </BodyText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Controller
          control={control}
          name="existingPatientCode"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Existing Patient ID (Optional)"
              placeholder="e.g. PAT-000041 (if you visited before)"
              autoCapitalize="characters"
              value={value}
              onChangeText={onChange}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Password"
              placeholder="Min 8 chars, upper, lower & number"
              isPassword
              value={value}
              onChangeText={onChange}
              error={errors.password?.message}
            />
          )}
        />

        <Button
          title="Create Patient Account"
          variant="primary"
          size="lg"
          fullWidth
          loading={isSubmitting}
          onPress={() => handleSubmit(onSubmit)()}
        />
      </Card>

      <View style={styles.loginRow}>
        <BodyText variant="bodySmall" color={Colors.stone}>
          Already have a patient account?
        </BodyText>
        <Link href="/(auth)/login" asChild>
          <Pressable>
            <BodyText variant="bodySmall" color={Colors.goldDark}>
              Sign In
            </BodyText>
          </Pressable>
        </Link>
      </View>

      <ModalSheet
        visible={otpModalOpen}
        onClose={() => setOtpModalOpen(false)}
        title="Verify Existing Record"
      >
        <View style={styles.modalBody}>
          <BodyText variant="bodySmall" color={Colors.stone}>
            {otpInfo ??
              'We found an existing DaVinci patient profile matching your details. Enter the 6-digit OTP to link it securely.'}
          </BodyText>
          <Input
            label="6-Digit OTP Code"
            placeholder="123456"
            keyboardType="number-pad"
            maxLength={6}
            value={otpCode}
            onChangeText={setOtpCode}
          />
          <Button
            title="Verify & Link Account"
            variant="gold"
            size="lg"
            fullWidth
            loading={linkingBusy}
            onPress={handleConfirmLink}
          />
        </View>
      </ModalSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.xs,
  },
  card: {
    gap: Spacing.md,
  },
  errorBox: {
    backgroundColor: Colors.destructiveBg,
    borderColor: Colors.destructiveBorder,
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  half: {
    flex: 1,
  },
  fieldGroup: {
    gap: 6,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  chip: {
    flex: 1,
    height: 40,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  branchList: {
    gap: Spacing.sm,
  },
  branchItem: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    gap: 2,
  },
  branchItemActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.gold,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  modalBody: {
    gap: Spacing.base,
  },
});
