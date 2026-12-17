import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { Colors, Radii, Shadows, Spacing } from '@/theme';

export type CardVariant = 'default' | 'dark' | 'gold' | 'flat';

interface CardProps extends ViewProps {
  variant?: CardVariant;
  padded?: boolean;
}

export function Card({
  variant = 'default',
  padded = true,
  style,
  children,
  ...rest
}: CardProps) {
  return (
    <View
      style={[
        styles.base,
        variant === 'default' && styles.default,
        variant === 'dark' && styles.dark,
        variant === 'gold' && styles.gold,
        variant === 'flat' && styles.flat,
        padded && styles.padded,
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  padded: {
    padding: Spacing.base,
  },
  default: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  dark: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.goldBorder,
    ...Shadows.elevated,
  },
  gold: {
    backgroundColor: Colors.surface,
    borderColor: Colors.gold,
    ...Shadows.card,
  },
  flat: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.border,
  },
});
