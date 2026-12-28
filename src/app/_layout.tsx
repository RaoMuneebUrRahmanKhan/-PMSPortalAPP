import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import {
  Oswald_500Medium,
  Oswald_600SemiBold,
} from '@expo-google-fonts/oswald';
import {
  Jost_400Regular,
  Jost_500Medium,
  Jost_600SemiBold,
  Jost_700Bold,
} from '@expo-google-fonts/jost';
import { BodyText, Button, Card, Heading, ToastProvider } from '@/components/ui';
import { AuthProvider } from '@/modules/auth/auth-context';
import { useAppStateFocusSync } from '@/services/app-focus';
import { Colors, Spacing } from '@/theme';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 2,
      refetchOnWindowFocus: true,
    },
  },
});

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.errorWrap}>
      <Card variant="dark" style={styles.errorCard}>
        <BodyText variant="label" color={Colors.goldLight}>
          DaVinci Dental
        </BodyText>
        <Heading level="h2" color={Colors.onDark}>
          Something Went Wrong
        </Heading>
        <BodyText variant="bodySmall" color={Colors.onDarkMuted}>
          {error.message || 'An unexpected error occurred. Please try again.'}
        </BodyText>
        <Button title="Try Again" variant="gold" size="md" onPress={retry} />
      </Card>
    </View>
  );
}

export default function RootLayout() {
  useAppStateFocusSync();

  const [fontsLoaded, fontError] = useFonts({
    Oswald_500Medium,
    Oswald_600SemiBold,
    Jost_400Regular,
    Jost_500Medium,
    Jost_600SemiBold,
    Jost_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: Colors.ivory },
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="book-appointment" />
              <Stack.Screen name="notifications" />
              <Stack.Screen name="doctors/index" />
              <Stack.Screen name="branches/index" />
              <Stack.Screen name="prescriptions/[id]" />
              <Stack.Screen name="feedback" />
            </Stack>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  errorWrap: {
    flex: 1,
    backgroundColor: Colors.ivory,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  errorCard: {
    gap: Spacing.md,
  },
});
