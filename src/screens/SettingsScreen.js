import React, { useEffect, useState } from 'react';
import { View, Text, Switch, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { setSetting } from '../db';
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
            style={[styles.chip, daysBefore === d && styles.chipActive, !enabled && { opacity: 0.4 }]}
            onPress={() => choose(d)}
          >
            <Text style={[styles.chipText, daysBefore === d && { color: '#fff' }]}>
              {d} day{d > 1 ? 's' : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.note}>
        A notification is sent at 9:00 AM on the selected day, even when the phone is locked. All
        data stays on this phone.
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
  note: { marginTop: 20, color: MUTED, fontSize: 13, lineHeight: 19 },
  testBtn: {
    marginTop: 22,
    backgroundColor: PRIMARY,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  testText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});