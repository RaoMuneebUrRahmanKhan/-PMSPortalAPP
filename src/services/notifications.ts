import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { apiRequest } from './api-client';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (!Device.isDevice) {
    return null;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'DaVinci Dental Reminders',
      importance: 4 as Notifications.AndroidImportance,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#C9A96E',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId;

  const tokenData = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined
  );
  const expoPushToken = tokenData.data;

  try {
    await apiRequest('/api/mobile/v1/notifications/push-token', {
      method: 'POST',
      body: {
        expoPushToken,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        deviceId: Device.modelName ?? undefined,
      },
    });
  } catch {
    // Token registration is non-fatal if backend is unreachable
  }

  return expoPushToken;
}
