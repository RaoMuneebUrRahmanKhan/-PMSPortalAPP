import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { CalendarCheck, FileHeart, ShieldCheck } from 'lucide-react-native';
import {
  BodyText,
  BrandHeader,
  Button,
  Card,
  Heading,
  ScreenContainer,
} from '@/components/ui';
import { useAuth } from '@/modules/auth/auth-context';
import { Colors, Radii, Spacing } from '@/theme';

const SLIDES = [
  {
    icon: <CalendarCheck size={30} color={Colors.goldLight} />,
    eyebrow: 'Effortless Scheduling',
    title: 'Precision Care Across Every Branch',
    body: 'Book, reschedule, or manage your appointments at Gulberg III HQ, DHA Phase 6, and F-7 Markaz Islamabad with real-time doctor availability.',
  },
  {
    icon: <FileHeart size={30} color={Colors.goldLight} />,
    eyebrow: 'Unified Clinical Records',
    title: 'Prescriptions, X-Rays & Treatment Plans',
    body: 'Access doctor-issued prescriptions, dental consultations, X-rays, and step-by-step treatment progress synced directly from your clinic.',
  },
  {
    icon: <ShieldCheck size={30} color={Colors.goldLight} />,
    eyebrow: 'Patient-First Privacy',
    title: 'Link Your Existing Clinic Profile',
    body: 'Already visited DaVinci Dental? Verify your identity with a one-time code to securely link your existing patient record without duplicates.',
  },
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const { completeOnboarding } = useAuth();
  const slide = SLIDES[step];

  const handleNext = async () => {
    if (step < SLIDES.length - 1) {
      setStep((s) => s + 1);
      return;
    }
    await completeOnboarding();
    router.replace('/(auth)/login');
  };

  const handleSkip = async () => {
    await completeOnboarding();
    router.replace('/(auth)/login');
  };

  return (
    <ScreenContainer
      scroll={false}
      backgroundColor={Colors.noir}
      edges={['top', 'bottom']}
      contentStyle={styles.container}
    >
      <View style={styles.topBar}>
        <BrandHeader dark subtitle="Patient Portal" />
        <Button
          title="Skip"
          variant="ghost"
          size="sm"
          onPress={handleSkip}
          style={styles.skipBtn}
        />
      </View>

      <View style={styles.center}>
        <Card variant="dark" style={styles.card}>
          <View style={styles.iconWrap}>{slide.icon}</View>
          <BodyText variant="label" color={Colors.goldLight}>
            {slide.eyebrow}
          </BodyText>
          <Heading level="display" color={Colors.onDark}>
            {slide.title}
          </Heading>
          <BodyText variant="body" color={Colors.onDarkMuted}>
            {slide.body}
          </BodyText>
        </Card>
      </View>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, idx) => (
            <View
              key={idx}
              style={[styles.dot, idx === step && styles.dotActive]}
            />
          ))}
        </View>
        <Button
          title={step === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          variant="gold"
          size="lg"
          fullWidth
          onPress={handleNext}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.base,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skipBtn: {
    backgroundColor: 'rgba(250, 248, 244, 0.08)',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
  card: {
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: Radii.lg,
    backgroundColor: Colors.goldTint,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  footer: {
    gap: Spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(250, 248, 244, 0.25)',
  },
  dotActive: {
    width: 24,
    backgroundColor: Colors.gold,
  },
});
