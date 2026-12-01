import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getAllDocuments, getSetting, setNotificationId } from './db';
import { parseISODate } from './utils';

let channelId = null;
let categoriesReady = false;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function setupCategories() {
  if (categoriesReady) return;
  try {
    await Notifications.setNotificationCategoryAsync('call', [
      {
        identifier: 'answer',
        buttonTitle: 'Answer',
        options: { opensAppToForeground: true },
      },
      {
        identifier: 'decline',
        buttonTitle: 'Decline',
        options: { opensAppToForeground: false, isDestructive: true },
      },
    ]);
    categoriesReady = true;
  } catch (e) {}
}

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
    await setupCategories();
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
  const style = await getSetting('reminderStyle', 'notification');
  return { enabled, daysBefore, style };
}

export function buildContent(style, doc) {
  const data = {
    type: style,
    docId: doc.id,
    name: doc.name,
    category: doc.category,
    expiryDate: doc.expiry_date,
  };
  if (style === 'call') {
    return {
      title: 'Incoming reminder call',
      body: `${doc.name} (${doc.category}) expires on ${doc.expiry_date}.`,
      sound: 'default',
      categoryIdentifier: 'call',
      data,
    };
  }
  if (style === 'alarm') {
    return {
      title: 'Alarm: document expiring',
      body: `${doc.name} (${doc.category}) expires on ${doc.expiry_date}.`,
      sound: 'default',
      data,
    };
  }
  return {
    title: 'Document expiring soon',
    body: `${doc.name} (${doc.category}) expires on ${doc.expiry_date}.`,
    sound: 'default',
    data,
  };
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
  const { enabled, daysBefore, style } = await getReminderSettings();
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
    await setupCategories();
    const id = await Notifications.scheduleNotificationAsync({
      content: buildContent(style, doc),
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
  const { style } = await getReminderSettings();
  await setupCategories();
  const sample = {
    id: 0,
    name: 'Passport',
    category: 'Passport',
    expiry_date: 'in 7 days',
  };
  await Notifications.scheduleNotificationAsync({
    content: buildContent(style, sample),
    trigger: withChannel({
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
    }),
  });
}