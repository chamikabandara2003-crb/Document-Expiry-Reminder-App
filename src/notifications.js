import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getAllDocuments, getSetting, setNotificationId } from './db';
import { parseISODate } from './utils';

let channelId = null;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestPermissions() {
  try {
    if (Platform.OS === 'android' && !channelId) {
      try {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Document reminders',
          importance: Notifications.AndroidImportance.HIGH,
        });
        channelId = 'default';
      } catch (e) {
        channelId = null;
      }
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch (e) {
    return false;
  }
}

function withChannel(trigger) {
  return channelId ? { ...trigger, channelId } : trigger;
}

export async function getReminderSettings() {
  const enabled = (await getSetting('remindersEnabled', 'true')) === 'true';
  const daysBefore = parseInt(await getSetting('daysBefore', '7'), 10);
  return { enabled, daysBefore };
}

export async function cancelReminder(doc) {
  if (doc && doc.notification_id) {
    try {
      await Notifications.cancelScheduledNotificationAsync(doc.notification_id);
    } catch (e) {}
  }
}

export async function scheduleReminder(doc) {
  await cancelReminder(doc);
  const { enabled, daysBefore } = await getReminderSettings();
  if (!enabled) {
    await setNotificationId(doc.id, null);
    return;
  }

  const trigger = parseISODate(doc.expiry_date);
  trigger.setDate(trigger.getDate() - daysBefore);
  trigger.setHours(9, 0, 0, 0);

  if (trigger.getTime() <= Date.now()) {
    await setNotificationId(doc.id, null);
    return;
  }

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Document expiring soon',
        body: `${doc.name} (${doc.category}) expires on ${doc.expiry_date}.`,
      },
      trigger: withChannel({
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: trigger,
      }),
    });
    await setNotificationId(doc.id, id);
  } catch (e) {
    await setNotificationId(doc.id, null);
  }
}

export async function rescheduleAll() {
  const docs = await getAllDocuments();
  for (const doc of docs) {
    await scheduleReminder(doc);
  }
}

export async function sendTestNotification() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Test reminder',
      body: 'Notifications are working.',
    },
    trigger: withChannel({
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
    }),
  });
}