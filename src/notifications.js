import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getAllDocuments, setNotificationId, getSetting } from './db';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let channelId = null;

export async function requestPermissions() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('reminders', {
        name: 'Document reminders',
        importance: Notifications.AndroidImportance.MAX,
      });
      channelId = 'reminders';
    }
  } catch (e) {
    channelId = null;
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

function withChannel(trigger) {
  return channelId ? { ...trigger, channelId } : trigger;
}

export async function getReminderSettings() {
  const enabledRaw = await getSetting('remindersEnabled', true);
  const daysRaw = await getSetting('daysBefore', 7);
  const enabled = !(enabledRaw === false || enabledRaw === 'false' || enabledRaw === 0 || enabledRaw === '0');
  const daysBefore = Number(daysRaw) || 7;
  return { enabled, daysBefore };
}

export async function cancelReminder(doc) {
  if (doc && doc.notification_id) {
    try {
      await Notifications.cancelScheduledNotificationAsync(doc.notification_id);
    } catch (e) {}
  }
  if (doc && doc.id) {
    await setNotificationId(doc.id, null);
  }
}

export async function scheduleReminder(doc) {
  await cancelReminder(doc);
  const { enabled, daysBefore } = await getReminderSettings();
  if (!enabled) return;

  const [y, m, d] = doc.expiry_date.split('-').map(Number);
  const when = new Date(y, m - 1, d - daysBefore, 9, 0, 0);
  if (when.getTime() <= Date.now()) return;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Document expiring soon',
      body: `${doc.name} (${doc.category}) expires on ${doc.expiry_date}.`,
      sound: true,
      data: { docId: doc.id },
    },
    trigger: withChannel({
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: when,
    }),
  });
  await setNotificationId(doc.id, id);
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
      title: 'Document expiring soon',
      body: 'Passport expires in 7 days. This is a test reminder.',
      sound: true,
    },
    trigger: withChannel({
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
    }),
  });
}