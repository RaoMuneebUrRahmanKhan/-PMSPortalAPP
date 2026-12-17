import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  BodyText,
  BrandHeader,
  Button,
  Card,
  Heading,
  Input,
  ScreenContainer,
} from '@/components/ui';
import { ApiError, apiRequest } from '@/services/api-client';
import { Colors, Radii, Spacing } from '@/theme';

export default function ForgotPasswordScreen() {
  const [target, setTarget] = useState('');
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleRequestOtp = async () => {
    setError(null);
    setBusy(true);
    try {
      const channel = target.includes('@') ? 'EMAIL' : 'SMS';
      const res = await apiRequest<{ devOtpPreview?: string }>(
        '/api/mobile/v1/auth/request-otp',
        {
          method: 'POST',
          auth: false,
          body: { target, channel, purpose: 'RESET_PASSWORD' },
        }
      );
      setInfo(
        res.devOtpPreview
          ? `Reset code sent (Dev preview: ${res.devOtpPreview})`
          : 'A 6-digit reset code has been sent.'
      );
      setStep('reset');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to send code.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    setBusy(true);
    try {
      await apiRequest('/api/mobile/v1/auth/reset-password', {
        method: 'POST',
        auth: false,
        body: { target, code, newPassword },
      });
      router.replace('/(auth)/login');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reset password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer keyboardAware edges={['top', 'bottom']}>
      <BrandHeader subtitle="Account Recovery" />
      <Heading level="h1">Reset Password</Heading>
      <BodyText variant="bodySmall" color={Colors.stone}>
        {step === 'request'
          ? 'Enter your registered phone number or email to receive a 6-digit reset code.'
          : info ?? 'Enter your 6-digit code and choose a new password.'}
      </BodyText>

      <Card style={styles.card}>
        {error ? (
          <View style={styles.errorBox}>
            <BodyText variant="bodySmall" color={Colors.destructive}>
              {error}
            </BodyText>
          </View>
        ) : null}

        <Input
          label="Phone Number or Email"
          placeholder="+923001234567 or you@example.com"
          autoCapitalize="none"
          value={target}
          onChangeText={setTarget}
          editable={step === 'request'}
        />

        {step === 'reset' ? (
          <>
            <Input
              label="6-Digit OTP Code"
              placeholder="123456"
              keyboardType="number-pad"
              maxLength={6}
              value={code}
              onChangeText={setCode}
            />
            <Input
              label="New Password"
              placeholder="Min 8 chars, upper, lower & number"
              isPassword
              value={newPassword}
              onChangeText={setNewPassword}
            />
          </>
        ) : null}

        <Button
          title={step === 'request' ? 'Send Reset Code' : 'Update Password'}
          variant="primary"
          size="lg"
          fullWidth
          loading={busy}
          onPress={step === 'request' ? handleRequestOtp : handleReset}
        />

        <Button
          title="Back to Sign In"
          variant="ghost"
          size="sm"
          onPress={() => router.back()}
        />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.base,
  },
  errorBox: {
    backgroundColor: Colors.destructiveBg,
    borderColor: Colors.destructiveBorder,
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
});
