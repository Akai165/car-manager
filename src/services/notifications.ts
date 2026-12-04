import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Vehicle } from '../types/vehicle';
import {
  formatItalianShortDate,
  getNotificationTriggerDate,
  parseIsoDate,
} from '../utils/dateUtils';

const ANDROID_CHANNEL_ID = 'revisioni-flotta';

/**
 * Configures foreground notification presentation and Android notification channel.
 */
export async function configureNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
        name: 'Scadenze Revisioni',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#1E40AF',
      });
    }
  } catch (err) {
    console.warn('configureNotifications failed:', err);
  }
}

/**
 * Requests OS notification permissions on iOS and Android.
 * Returns true if granted, false otherwise (always false on web).
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;

    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    return requested.granted;
  } catch (err) {
    console.warn('requestNotificationPermissions failed:', err);
    return false;
  }
}

/**
 * Checks current notification permission status without prompting.
 */
export async function hasNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const settings = await Notifications.getPermissionsAsync();
    return settings.granted;
  } catch {
    return false;
  }
}

/**
 * Cancels a previously scheduled notification by ID.
 */
export async function cancelVehicleNotification(
  notificationId?: string
): Promise<void> {
  if (Platform.OS === 'web' || !notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore if already fired or not found
  }
}

/**
 * Schedules a local notification at 09:00 on the 1st day of the vehicle's
 * revision expiration month. If the vehicle is already in its revision month
 * and not yet expired, schedules a reminder 5 seconds from now.
 */
export async function scheduleVehicleNotification(
  vehicle: Pick<Vehicle, 'id' | 'plate' | 'nickname' | 'revisionDate' | 'notificationId'>
): Promise<string | undefined> {
  if (Platform.OS === 'web') return undefined;

  await cancelVehicleNotification(vehicle.notificationId);

  const granted = await hasNotificationPermission();
  if (!granted) return undefined;

  const now = new Date();
  const triggerDate = getNotificationTriggerDate(vehicle.revisionDate);
  const revisionEndOfDay = parseIsoDate(vehicle.revisionDate);
  revisionEndOfDay.setHours(23, 59, 59, 999);

  // Already expired -> do not schedule
  if (revisionEndOfDay.getTime() < now.getTime()) {
    return undefined;
  }

  let effectiveTrigger: Date;
  if (triggerDate.getTime() > now.getTime()) {
    effectiveTrigger = triggerDate;
  } else {
    // Already in the revision month: fire a reminder shortly after saving
    effectiveTrigger = new Date(now.getTime() + 5000);
  }

  const displayName =
    vehicle.nickname && vehicle.nickname !== vehicle.plate
      ? `${vehicle.nickname} (${vehicle.plate})`
      : vehicle.plate;

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Revisione in scadenza questo mese',
        body: `Il veicolo ${displayName} ha la revisione in scadenza il ${formatItalianShortDate(vehicle.revisionDate)}.`,
        sound: true,
        data: { vehicleId: vehicle.id, plate: vehicle.plate },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: effectiveTrigger,
        ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
      },
    });

    return id;
  } catch (err) {
    console.warn('scheduleVehicleNotification failed:', err);
    return undefined;
  }
}

/**
 * Sends a test notification in 2 seconds to verify device delivery.
 */
export async function sendTestNotification(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    const granted = await requestNotificationPermissions();
    if (!granted) return false;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Test Notifica — Papo Manager',
        body: 'Le notifiche di scadenza revisione funzionano correttamente su questo dispositivo.',
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + 2000),
        ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
      },
    });

    return true;
  } catch (err) {
    console.warn('sendTestNotification failed:', err);
    return false;
  }
}
