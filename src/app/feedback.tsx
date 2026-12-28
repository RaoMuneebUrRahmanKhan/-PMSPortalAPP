import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, CheckCircle2, Star } from 'lucide-react-native';
import {
  BodyText,
  Button,
  Card,
  Heading,
  Input,
  ScreenContainer,
  useToast,
} from '@/components/ui';
import { ApiError } from '@/services/api-client';
import { useSubmitFeedback } from '@/services/api-hooks';
import { Colors, Radii, Spacing } from '@/theme';

const CATEGORIES = [
  { key: 'APPOINTMENT', label: 'Appointment' },
  { key: 'CLINIC', label: 'Clinic' },
  { key: 'SUGGESTION', label: 'Suggestion' },
  { key: 'SUPPORT', label: 'Support' },
] as const;

export default function FeedbackScreen() {
  const { showToast } = useToast();
  const [category, setCategory] =
    useState<(typeof CATEGORIES)[number]['key']>('CLINIC');
  const [rating, setRating] = useState(5);
  const [subject, setSubject] = useState('');
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const submitMutation = useSubmitFeedback();

  const handleSubmit = async () => {
    if (comment.trim().length < 3) return;
    try {
      await submitMutation.mutateAsync({
        category,
        rating: category === 'SUPPORT' ? undefined : rating,
        subject: subject.trim() || undefined,
        comment: comment.trim(),
      });
      showToast('Feedback submitted. Thank you!', 'success');
      setSubmitted(true);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Unable to submit feedback.',
        'error'
      );
    }
  };

  if (submitted) {
    return (
      <ScreenContainer scroll={false} contentStyle={styles.centerWrap}>
        <Card variant="dark" style={styles.successCard}>
          <CheckCircle2 size={40} color={Colors.goldLight} />
          <Heading level="h2" color={Colors.onDark}>
            Thank You
          </Heading>
          <BodyText variant="bodySmall" color={Colors.onDarkMuted} style={styles.centerText}>
            Your feedback has been sent to the DaVinci Dental team.
          </BodyText>
          <Button
            title="Done"
            variant="gold"
            size="md"
            fullWidth
            onPress={() => router.back()}
          />
        </Card>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer keyboardAware>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={Colors.ink} />
        </Pressable>
        <Heading level="h1">Feedback & Support</Heading>
      </View>

      <Card style={styles.card}>
        <BodyText variant="label" color={Colors.goldDark}>
          Category
        </BodyText>
        <View style={styles.chips}>
          {CATEGORIES.map((c) => {
            const active = category === c.key;
            return (
              <Pressable
                key={c.key}
                onPress={() => setCategory(c.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <BodyText
                  variant="caption"
                  color={active ? Colors.onDark : Colors.ink}
                >
                  {c.label}
                </BodyText>
              </Pressable>
            );
          })}
        </View>

        {category !== 'SUPPORT' ? (
          <View style={styles.ratingWrap}>
            <BodyText variant="bodySmall">Rating</BodyText>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} onPress={() => setRating(n)} hitSlop={6}>
                  <Star
                    size={28}
                    color={Colors.goldDark}
                    fill={n <= rating ? Colors.gold : 'transparent'}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <Input
          label="Subject (Optional)"
          placeholder="Brief summary"
          value={subject}
          onChangeText={setSubject}
        />
        <Input
          label="Message"
          placeholder="Share your experience or how we can help..."
          multiline
          numberOfLines={4}
          value={comment}
          onChangeText={setComment}
        />

        <Button
          title="Submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={submitMutation.isPending}
          disabled={comment.trim().length < 3}
          onPress={handleSubmit}
        />
      </Card>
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
  card: {
    gap: Spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  ratingWrap: {
    gap: Spacing.xs,
  },
  stars: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.base,
  },
  successCard: {
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  centerText: {
    textAlign: 'center',
  },
});
