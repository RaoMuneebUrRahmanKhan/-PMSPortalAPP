import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Colors, Fonts } from '@/theme';

interface AvatarProps {
  name: string;
  uri?: string | null;
  size?: number;
  variant?: 'gold' | 'dark';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({
  name,
  uri,
  size = 44,
  variant = 'gold',
}: AvatarProps) {
  const borderRadius = size / 2;

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[
          styles.image,
          { width: size, height: size, borderRadius },
        ]}
        contentFit="cover"
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor:
            variant === 'dark' ? Colors.obsidian : Colors.goldTint,
          borderColor:
            variant === 'dark' ? Colors.goldBorder : Colors.gold,
        },
      ]}
    >
      <Text
        style={[
          styles.initials,
          {
            fontSize: Math.round(size * 0.36),
            color: variant === 'dark' ? Colors.goldLight : Colors.goldDark,
          },
        ]}
      >
        {getInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    backgroundColor: Colors.secondary,
  },
  fallback: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: Fonts.bodySemiBold,
    letterSpacing: 0.6,
  },
});
