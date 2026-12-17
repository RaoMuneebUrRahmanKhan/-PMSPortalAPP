import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Mail } from 'lucide-react-native';
import {
  BodyText,
  BrandHeader,
  Button,
  Card,
  Heading,
  Input,
  ScreenContainer,
} from '@/components/ui';
import { useAuth } from '@/modules/auth/auth-context';
import { ApiError, apiRequest } from '@/services/api-client';
import { Colors, Radii, Spacing } from '@/theme';

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or phone number'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const { signInWithTokens } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const res = await apiRequest<{
        accessToken: string;
        refreshToken: string;
      }>('/api/mobile/v1/auth/login', {
        method: 'POST',
        auth: false,
        body: {
          identifier: values.identifier,
          password: values.password,
          platform: Platform.OS === 'ios' ? 'ios' : 'android',
        },
      });
      await signInWithTokens(res.accessToken, res.refreshToken);
      router.replace('/(tabs)');
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Unable to reach DaVinci Dental servers. Please try again.');
      }
    }
  };

  return (
    <ScreenContainer keyboardAware edges={['top', 'bottom']}>
      <View style={styles.brandWrap}>
        <BrandHeader subtitle="Patient Portal" />
      </View>

      <View style={styles.headingWrap}>
        <BodyText variant="label" color={Colors.goldDark}>
          Welcome Back
        </BodyText>
        <Heading level="display">Sign In to Your Care</Heading>
        <BodyText variant="bodySmall" color={Colors.stone}>
          Access your appointments, prescriptions, dental records, and invoices.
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

        <Controller
          control={control}
          name="identifier"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Email or Phone Number"
              placeholder="e.g. +923001234567 or you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.identifier?.message}
              leftIcon={<Mail size={18} color={Colors.stone} />}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Password"
              placeholder="Enter your password"
              isPassword
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
              leftIcon={<Lock size={18} color={Colors.stone} />}
            />
          )}
        />

        <View style={styles.forgotRow}>
          <Link href="/(auth)/forgot-password" asChild>
            <Pressable hitSlop={8}>
              <BodyText variant="bodySmall" color={Colors.goldDark}>
                Forgot password?
              </BodyText>
            </Pressable>
          </Link>
        </View>

        <Button
          title="Sign In"
          variant="primary"
          size="lg"
          fullWidth
          loading={isSubmitting}
          onPress={() => handleSubmit(onSubmit)()}
        />
      </Card>

      <View style={styles.footerRow}>
        <BodyText variant="bodySmall" color={Colors.stone}>
          New to DaVinci Dental or linking an existing clinic record?
        </BodyText>
        <Link href="/(auth)/register" asChild>
          <Button
            title="Create / Link Patient Account"
            variant="outline"
            size="md"
            fullWidth
          />
        </Link>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  brandWrap: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.base,
  },
  headingWrap: {
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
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
  forgotRow: {
    alignItems: 'flex-end',
  },
  footerRow: {
    marginTop: Spacing.md,
    gap: Spacing.sm,
    alignItems: 'center',
  },
});
