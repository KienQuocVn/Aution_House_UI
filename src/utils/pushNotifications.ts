import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { darkColors } from '../constants/darkColors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { pushTokenApi } from '../api/pushTokenApi';

const EXPO_PUSH_TOKEN_KEY = "f2876ccc6a73992e54caf5057b92c22afbbbf4b0f33b6557497a880cf2ba4b60";

export async function registerForPushNotificationsAsync(): Promise<
    string | null
> {
    if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("auction-alerts", {
            name: "Auction Alerts",
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: darkColors.primary,
            sound: "notification_alert.wav",
        });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== "granted") {
        return null;
    }

    const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ??
        Constants?.easConfig?.projectId;

    if (!projectId) {
        throw new Error(
            "Expo projectId not found. Run EAS init/build before testing push notifications.",
        );
    }

    const expoPushToken = (
        await Notifications.getExpoPushTokenAsync({
            projectId,
        })
    ).data;

    await AsyncStorage.setItem(EXPO_PUSH_TOKEN_KEY, expoPushToken);

    return expoPushToken;
}

export async function syncPushTokenWithBackend(): Promise<string | null> {
    const token = await registerForPushNotificationsAsync();

    if (!token) {
        return null;
    }

    await pushTokenApi.registerPushToken(token);

    return token;
}
export async function getStoredExpoPushToken(): Promise<string | null> {
    return AsyncStorage.getItem(EXPO_PUSH_TOKEN_KEY);
}
export async function unregisterPushTokenFromBackend(): Promise<void> {
    const token = await getStoredExpoPushToken();

    if (!token) {
        return;
    }

    await pushTokenApi.unregisterPushToken(token);
}