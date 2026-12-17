import React from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';
import { Colors, Typography } from '@/theme';

type HeadingLevel = 'display' | 'h1' | 'h2' | 'h3';

interface HeadingProps extends TextProps {
  level?: HeadingLevel;
  uppercase?: boolean;
  color?: string;
}

export function Heading({
  level = 'h1',
  uppercase = level !== 'h3',
  color = Colors.ink,
  style,
  children,
  ...rest
}: HeadingProps) {
  return (
    <Text
      style={[
        Typography[level],
        { color },
        uppercase && styles.uppercase,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}

type BodyVariant = 'body' | 'bodyMedium' | 'bodySmall' | 'caption' | 'label';

interface BodyTextProps extends TextProps {
  variant?: BodyVariant;
  color?: string;
  uppercase?: boolean;
}

export function BodyText({
  variant = 'body',
  color = Colors.ink,
  uppercase = variant === 'label',
  style,
  children,
  ...rest
}: BodyTextProps) {
  return (
    <Text
      style={[
        Typography[variant],
        { color },
        uppercase && styles.uppercase,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  uppercase: {
    textTransform: 'uppercase',
  },
});
