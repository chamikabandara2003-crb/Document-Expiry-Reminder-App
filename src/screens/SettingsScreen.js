import React, { useEffect, useState } from 'react';
import { View, Text, Switch, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { setSetting } from '../db';
import {
  getReminderSettings,
  rescheduleAll,
  requestPermissions,
  sendTestNotification,
} from '../notifications';

const OPTIONS = [1, 3, 7, 14, 30];

export default function SettingsScreen() {
  const [enabled, setEnabled] = useState(true);
  const [daysBefore, setDaysBefore] = useState(7);

  useEffect(() => {
    getReminderSettings().then((s) => {
      setEnabled(s.enabled);
      setDaysBefore(s.daysBefore);
    });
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

  const test = async () => {
    const ok = await requestPermissions();
    if (!ok) {
      Alert.alert('Permission needed', 'Please allow notifications in your phone settings.');
      return;
    }
    await sendTestNotification();
    Alert.alert('Test scheduled', 'A test notification will appear in about 5 seconds.');
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.title}>Enable reminders</Text>
        <Switch value={enabled} onValueChange={toggle} />
      </View>

      <Text style={styles.title}>Remind me before expiry</Text>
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

      <Text style={styles.note}>
        Reminders are sent at 9:00 AM on the selected day. All data stays on this phone.
      </Text>

      <TouchableOpacity style={styles.testBtn} onPress={test}>
        <Text style={styles.testText}>Send test notification</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6fa', padding: 16 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: { fontSize: 16, fontWeight: '600', marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dde1ea',
  },
  chipActive: { backgroundColor: '#2f5fd0', borderColor: '#2f5fd0' },
  chipText: { color: '#333' },
  note: { marginTop: 20, color: '#666', fontSize: 13 },
  testBtn: {
    marginTop: 30,
    backgroundColor: '#2f5fd0',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  testText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});