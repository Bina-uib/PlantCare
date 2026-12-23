import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Request notification permissions
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    let permission = await Notifications.getPermissionsAsync();

    if (!permission.granted) {
      permission = await Notifications.requestPermissionsAsync();
    }

    if (!permission.granted) {
      console.warn('Notification permission was not granted.');
      return false;
    }

    // Request Android exact alarm permission when supported
    if (Platform.OS === 'android') {
      try {
        const exactPermission =
          await Notifications.getExactAlarmPermissionsAsync();

        if (!exactPermission.granted) {
          await Notifications.requestExactAlarmPermissionsAsync();
        }
      } catch (error) {
        console.warn(
          'Exact alarm permission unavailable:',
          error
        );
      }
    }

    return true;
  } catch (error) {
    console.error('Notification permission error:', error);
    return false;
  }
}

// Convert stored date and time into a Date object
function createNotificationDate(
  date: string,
  time: string
): Date {
  const result = new Date(`${date}T00:00:00`);

  const match = time.match(
    /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i
  );

  if (match) {
    let hours = Number(match[1]);
    const minutes = Number(match[2]);

    if (match[3].toUpperCase() === 'PM' && hours !== 12) {
      hours += 12;
    }

    if (match[3].toUpperCase() === 'AM' && hours === 12) {
      hours = 0;
    }

    result.setHours(hours, minutes, 0, 0);
  } else {
    const timeMatch = time.match(/^(\d{1,2}):(\d{2})$/);

    if (timeMatch) {
      result.setHours(
        Number(timeMatch[1]),
        Number(timeMatch[2]),
        0,
        0
      );
    } else {
      throw new Error(`Invalid notification time: ${time}`);
    }
  }

  if (Number.isNaN(result.getTime())) {
    throw new Error(`Invalid notification date: ${date}`);
  }

  return result;
}

// Schedule a plant care notification
export async function scheduleCareNotification(
  plantName: string,
  type: 'watering' | 'fertilizer',
  date: string,
  time: string
): Promise<string | undefined> {
  try {
    const allowed = await requestNotificationPermission();

    if (!allowed) {
      console.warn('Cannot schedule notification without permission.');
      return undefined;
    }

    const notificationDate = createNotificationDate(date, time);

    // Ignore dates that have already passed
    if (notificationDate.getTime() <= Date.now()) {
      console.warn(
        'Notification date is in the past:',
        notificationDate
      );
      return undefined;
    }

    const isWatering = type === 'watering';

    const notificationId =
      await Notifications.scheduleNotificationAsync({
        content: {
          title: isWatering
            ? 'Time to water your plant! 🌱'
            : 'Time to fertilize your plant! 🌿',

          body: isWatering
            ? `Don't forget to water ${plantName}.`
            : `It's time to give ${plantName} some fertilizer.`,

          sound: 'default',

          priority:
            Notifications.AndroidNotificationPriority.MAX,

          data: {
            plantName,
            careType: type,
          },
        },

        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: notificationDate,
        },
      });

    console.log(
      'Care notification scheduled:',
      notificationId
    );

    return notificationId;
  } catch (error) {
    console.error(
      'Failed to schedule care notification:',
      error
    );

    return undefined;
  }
}

// Cancel a previously scheduled notification
export async function cancelCareNotification(
  notificationId?: string
): Promise<void> {
  if (!notificationId) return;

  try {
    await Notifications.cancelScheduledNotificationAsync(
      notificationId
    );

    console.log(
      'Care notification cancelled:',
      notificationId
    );
  } catch (error) {
    console.error(
      'Failed to cancel care notification:',
      error
    );
  }
}

// Get all scheduled notifications
export async function getScheduledCareNotifications() {
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    console.error(
      'Failed to get scheduled notifications:',
      error
    );

    return [];
  }
}