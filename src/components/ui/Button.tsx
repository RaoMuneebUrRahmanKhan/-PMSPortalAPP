import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Colors, Fonts, Radii, Spacing } from '@/theme';

export type ButtonVariant =
  | 'primary'
  | 'gold'
  | 'outline'
  | 'secondary'
  | 'ghost'
  | 'destructive';

export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<PressableProps, 'style'> {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

const VARIANT_STYLES: Record<
  ButtonVariant,
  { bg: string; border?: string; text: string; spinner: string }
> = {
  primary: {
    bg: Colors.obsidian,
    text: Colors.onDark,
    spinner: Colors.onDark,
  },
  gold: {
    bg: Colors.gold,
    text: Colors.noir,
    spinner: Colors.noir,
  },
  outline: {
    bg: Colors.surface,
    border: Colors.border,
    text: Colors.ink,
    spinner: Colors.ink,
  },
  secondary: {
    bg: Colors.secondary,
    text: Colors.ink,
    spinner: Colors.ink,
  },
  ghost: {
    bg: 'transparent',
    text: Colors.ink,
    spinner: Colors.ink,
  },
  destructive: {
    bg: Colors.destructive,
    text: '#FFFFFF',
    spinner: '#FFFFFF',
  },
};

const SIZE_STYLES: Record<
  ButtonSize,
  { height: number; paddingHorizontal: number; fontSize: number }
> = {
  sm: { height: 36, paddingHorizontal: Spacing.md, fontSize: 13 },
  md: { height: 44, paddingHorizontal: Spacing.base, fontSize: 14 },
  lg: { height: 50, paddingHorizontal: Spacing.lg, fontSize: 15 },
};

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  style,
  onPress,
  ...rest
}: ButtonProps) {
  const v = VARIANT_STYLES[variant];
  const s = SIZE_STYLES[size];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={(event) => {
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
        onPress?.(event);
      }}
      style={({ pressed }) => [
        styles.base,
        {
          height: s.height,
          paddingHorizontal: s.paddingHorizontal,
          backgroundColor: v.bg,
          borderColor: v.border ?? 'transparent',
          borderWidth: v.border ? 1 : 0,
          opacity: isDisabled ? 0.55 : pressed ? 0.86 : 1,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={v.spinner} />
      ) : (
        <View style={styles.content}>
          {leftIcon}
          <Text
            style={[
              styles.text,
              { color: v.text, fontSize: s.fontSize },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {rightIcon}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  text: {
    fontFamily: Fonts.bodyMedium,
    letterSpacing: 0.3,
  },
});
