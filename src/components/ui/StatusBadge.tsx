import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Colors, Fonts, Radii, StatusStyles } from '@/theme';

interface StatusBadgeProps {
  status: string;
  labelOverride?: string;
  style?: ViewStyle;
}

export function StatusBadge({
  status,
  labelOverride,
  style,
}: StatusBadgeProps) {
  const normalized = status.toUpperCase();
  const token = StatusStyles[normalized] ?? {
    label: status.replace(/_/g, ' '),
    text: Colors.stone,
    bg: Colors.secondary,
    border: Colors.border,
  };

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: token.bg,
          borderColor: token.border,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: token.text }]}>
        {labelOverride ?? token.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
