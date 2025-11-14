import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import fetchWithAuth from '@/utils/fetchWithAuth';
import { authService } from './authService';

const DEVICE_TOKEN_KEY = 'melodia:device_push_token';
const USERS_BASE = process.env.EXPO_PUBLIC_API_GATEWAY_URL + '/users';

async function requestPermissions(): Promise<boolean> {
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) return true;
  const result = await Notifications.requestPermissionsAsync();
  return !!result.granted;
}

async function getDevicePushToken(): Promise<string | null> {
  if (!Device.isDevice) return null;
  try {
    const native = await Notifications.getDevicePushTokenAsync();
    return native.data;
  } catch {
    try {
      const expo = await Notifications.getExpoPushTokenAsync();
      return expo.data;
    } catch {
      return null;
    }
  }
}

async function saveLocalToken(token: string | null) {
  if (token) await AsyncStorage.setItem(DEVICE_TOKEN_KEY, token);
  else await AsyncStorage.removeItem(DEVICE_TOKEN_KEY);
}

async function readLocalToken() {
  return AsyncStorage.getItem(DEVICE_TOKEN_KEY);
}

async function registerTokenToBackend(token: string) {
  const res = await fetchWithAuth(`${USERS_BASE}/me/device-tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ device_token: token, platform: Platform.OS }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    console.warn('[Notification Service] registerTokenToBackend failed', res.status, text);
    throw new Error(`Register token failed ${res.status}`);
  }

  return res.json().catch(() => ({}));
}

async function unregisterTokenOnBackend(token: string) {
  const res = await fetchWithAuth(`${USERS_BASE}/me/device-tokens/${encodeURIComponent(token)}`, { method: 'DELETE' });
  return res.ok || res.status === 204;
}

export const notificationService = {
  async registerOnStartIfNeeded() {
    if (!(await authService.isAuthenticated())) {
      console.warn("[Notification Service] User not authenticated, skipping push token registration.");
      return null;
    }
    if (!(await requestPermissions())) {
      console.warn("[Notification Service] Push notification permissions not granted.");
      return null;
    }
    const token = await getDevicePushToken();
    if (!token) {
      console.warn("[Notification Service] Failed to get device push token.");
      return null;
    }
    const local = await readLocalToken();
    if (local === token) {
      console.warn("[Notification Service] Device push token unchanged, skipping registration.");
      return token;
    }

    try {
      await registerTokenToBackend(token);
      await saveLocalToken(token);
      console.info("[Notification Service] Device push token registered successfully.");
      return token;
    } catch (error) {
      console.warn(`[Notification Service] Error registering device push token: ${error}`);
      return null;
    }
  },
  async registerAfterLogin() {
    return this.registerOnStartIfNeeded();
  },
  async unregisterOnLogout() {
    const token = await readLocalToken();
    if (!token) return;
    if (await authService.isAuthenticated()) {
      try {
        const res = await fetchWithAuth(`${USERS_BASE}/me/device-tokens/logout`, { method: 'POST' });
        if (!res.ok) await unregisterTokenOnBackend(token);
        else console.info("[Notification Service] Device push token unregistered successfully on logout.");
      } catch {
        await unregisterTokenOnBackend(token);
      }
    }
    await saveLocalToken(null);
  },
  async clearLocalToken() {
    await saveLocalToken(null);
  },
};