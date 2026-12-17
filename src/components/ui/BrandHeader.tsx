import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Colors, Radii, Spacing } from '@/theme';
import { BodyText, Heading } from './AppText';

interface BrandHeaderProps {
  subtitle?: string;
  dark?: boolean;
}

export function BrandHeader({
  subtitle = 'Patient Care Portal',
  dark = false,
}: BrandHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.logoFrame}>
        <Image
          source={require('@/assets/images/davinci-logo.jpg')}
          style={styles.logo}
          contentFit="cover"
        />
      </View>
      <View>
        <Heading
          level="h2"
          color={dark ? Colors.onDark : Colors.ink}
          style={styles.wordmark}
        >
          DaVinci Dental
        </Heading>
        <BodyText
          variant="label"
          color={dark ? Colors.goldLight : Colors.goldDark}
        >
          {subtitle}
        </BodyText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  logoFrame: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    backgroundColor: Colors.obsidian,
    overflow: 'hidden',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  wordmark: {
    letterSpacing: 2.2,
  },
});
