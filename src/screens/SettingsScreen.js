import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Switch,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { getSetting, setSetting } from '../db';
import {
  getReminderSettings,
  rescheduleAll,
  requestPermissions,
  sendTestNotification,
} from '../notifications';

const PRIMARY = '#2f5fd0';
const BG = '#f3f5fb';
const TEXT = '#1c2333';
const MUTED = '#6b7488';
const BORDER = '#e3e7f0';

const OPTIONS = [1, 3, 7, 14, 30];

const STYLES = [
  {
    key: 'notification',
    icon: '🔔',
    title: 'Notification',
    text: 'A normal notification at 9:00 AM.',
  },
  {
    key: 'alarm',
    icon: '⏰',
    title: 'Alarm',
    text: 'An alarm style notification that gets your attention.',
  },
  {
    key: 'call',
    icon: '📞',
    title: 'Phone call',
    text: 'Looks like an incoming call with Answer and Decline buttons.',
  },
];

export default function SettingsScreen() {
  const [enabled, setEnabled] = useState(true);
  const [daysBefore, setDaysBefore] = useState(7);
  const [style, setStyle] = useState('notification');

  useEffect(() => {
    getReminderSettings().then((s) => {
      setEnabled(s.enabled);
      setDaysBefore(s.daysBefore);
    });
    getSetting('reminderStyle', 'notification').then(setStyle);
  }, []);

  const toggle = async (value) => {
    if (value) {
      const ok = await requestPermissions();
      if (!ok) {
        Alert.alert('Permission needed', 'Please allow notifications in your phone settings.');
        return;
      }
    }
    setEnabled(value);
    await setSetting('remindersEnabled', value);
    await rescheduleAll();
  };

  const choose = async (days) => {
    setDaysBefore(days);
    await setSetting('daysBefore', days);
    await rescheduleAll();
  };

  const chooseStyle = async (key) => {
    setStyle(key);
    await setSetting('reminderStyle', key);
    await rescheduleAll();
  };

  const test = async () => {
    const ok = await requestPermissions();
    if (!ok) {
      Alert.alert('Permission needed', 'Please allow notifications in your phone settings.');
      return;
    }
    await sendTestNotification();
    Alert.alert('Test scheduled', 'A test reminder will appear in about 5 seconds. You can lock your phone to test.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={[styles.card, styles.shadow, styles.switchRow]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>Enable reminders</Text>
          <Text style={styles.cardText}>Get notified before your documents expire.</Text>
        </View>
        <Switch value={enabled} onValueChange={toggle} trackColor={{ true: PRIMARY }} />
      </View>

      <Text style={styles.section}>Remind me before expiry</Text>
      <View style={styles.chips}>
        {OPTIONS.map((d) => (
          <TouchableOpacity
            key={d}
            disabled={!enabled}
            style={[
              styles.chip,
              daysBefore === d && styles.chipActive,
              !enabled && { opacity: 0.4 },
            ]}
            onPress={() => choose(d)}
          >
            <Text style={[styles.chipText, daysBefore === d && { color: '#fff' }]}>
              {d} day{d > 1 ? 's' : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.section}>Reminder style</Text>
      {STYLES.map((s) => {
        const active = style === s.key;
        return (
          <TouchableOpacity
            key={s.key}
            disabled={!enabled}
            activeOpacity={0.85}
            style={[
              styles.styleCard,
              styles.shadow,
              active && styles.styleCardActive,
              !enabled && { opacity: 0.4 },
            ]}
            onPress={() => chooseStyle(s.key)}
          >
            <View style={[styles.styleIcon, active && { backgroundColor: '#dbe6ff' }]}>
              <Text style={{ fontSize: 22 }}>{s.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, active && { color: PRIMARY }]}>{s.title}</Text>
              <Text style={styles.cardText}>{s.text}</Text>
            </View>
            <View style={[styles.radio, active && styles.radioActive]}>
              {active ? <View style={styles.radioDot} /> : null}
            </View>
          </TouchableOpacity>
        );
      })}

      <Text style={styles.note}>
        Reminders are sent at 9:00 AM on the selected day, even when the phone is locked. All data
        stays on this phone.
      </Text>

      <TouchableOpacity style={[styles.testBtn, styles.shadow]} onPress={test}>
        <Text style={styles.testText}>Send test reminder</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  shadow: {
    shadowColor: '#1c2333',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16 },
  switchRow: { flexDirection: 'row', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: TEXT, marginBottom: 2 },
  cardText: { fontSize: 13, color: MUTED },
  section: { fontSize: 15, fontWeight: '700', color: TEXT, marginTop: 24, marginBottom: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: BORDER,
  },
  chipActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  chipText: { color: TEXT, fontWeight: '600' },
  styleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 14,
    marginBottom: 12,
  },
  styleCardActive: { borderColor: PRIMARY, backgroundColor: '#f2f6ff' },
  styleIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#c3cadb',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  radioActive: { borderColor: PRIMARY },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: PRIMARY },
  note: { marginTop: 8, color: MUTED, fontSize: 13, lineHeight: 19 },
  testBtn: {
    marginTop: 22,
    backgroundColor: PRIMARY,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  testText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});