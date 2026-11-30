import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllDocuments } from '../db';
import { getStatus, describeDays, STATUS, STATUS_COLORS } from '../utils';

export default function HomeScreen({ navigation }) {
  const [docs, setDocs] = useState([]);

  useFocusEffect(
    useCallback(() => {
      getAllDocuments().then(setDocs);
    }, [])
  );

  const withStatus = docs.map((d) => ({ ...d, status: getStatus(d.expiry_date) }));
  const count = (s) => withStatus.filter((d) => d.status === s).length;

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('Form', { id: item.id })}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.sub}>
          {item.category} · Expires {item.expiry_date}
        </Text>
        <Text style={styles.sub}>{describeDays(item.expiry_date)}</Text>
      </View>
      <View style={[styles.badge, { backgroundColor: STATUS_COLORS[item.status] }]}>
        <Text style={styles.badgeText}>{item.status}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.summaryRow}>
        {[STATUS.VALID, STATUS.EXPIRING, STATUS.EXPIRED].map((s) => (
          <View key={s} style={[styles.summary, { borderColor: STATUS_COLORS[s] }]}>
            <Text style={[styles.summaryNum, { color: STATUS_COLORS[s] }]}>{count(s)}</Text>
            <Text style={styles.summaryLabel}>{s}</Text>
          </View>
        ))}
      </View>

      <FlatList
        data={withStatus}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No documents yet. Tap "+ Add Document" to add your first one.
          </Text>
        }
      />

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.btn, { flex: 1 }]}
          onPress={() => navigation.navigate('Form', {})}
        >
          <Text style={styles.btnText}>+ Add Document</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.btnAlt]}
          onPress={() => navigation.navigate('Settings')}
        >
          <Text style={styles.btnText}>Settings</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6fa', padding: 16 },
  summaryRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  summary: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  summaryNum: { fontSize: 24, fontWeight: '700' },
  summaryLabel: { fontSize: 12, color: '#555' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  name: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
  sub: { fontSize: 13, color: '#666' },
  badge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  empty: { textAlign: 'center', marginTop: 60, color: '#777', fontSize: 15 },
  footer: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    gap: 8,
  },
  btn: {
    backgroundColor: '#2f5fd0',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnAlt: { backgroundColor: '#555' },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});