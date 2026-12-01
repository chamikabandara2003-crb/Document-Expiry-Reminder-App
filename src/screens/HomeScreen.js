import React, { useCallback, useLayoutEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllDocuments } from '../db';
import { getStatus, daysUntil, STATUS, STATUS_COLORS } from '../utils';

const PRIMARY = '#2f5fd0';
const BG = '#f3f5fb';
const TEXT = '#1c2333';
const MUTED = '#6b7488';

const STATUS_BG = {
  [STATUS.VALID]: '#e6f6ec',
  [STATUS.EXPIRING]: '#fdf3df',
  [STATUS.EXPIRED]: '#fbe9e9',
};

const ICONS = {
  Passport: '🛂',
  'ID Card': '🆔',
  'Driving License': '🚗',
  Insurance: '🛡️',
  Certificate: '🎓',
  Other: '📄',
};

const TILES = [STATUS.VALID, STATUS.EXPIRING, STATUS.EXPIRED];

export default function HomeScreen({ navigation }) {
  const [docs, setDocs] = useState([]);
  const [filter, setFilter] = useState(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => navigation.navigate('Settings')}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={{ fontSize: 22 }}>⚙️</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      getAllDocuments().then(setDocs);
    }, [])
  );

  const withStatus = docs.map((d) => ({ ...d, status: getStatus(d.expiry_date) }));
  const count = (s) => withStatus.filter((d) => d.status === s).length;
  const list = filter ? withStatus.filter((d) => d.status === filter) : withStatus;

  const renderItem = ({ item }) => {
    const color = STATUS_COLORS[item.status];
    const n = daysUntil(item.expiry_date);
    const big = Math.abs(n);
    const small = n < 0 ? 'days ago' : big === 1 ? 'day left' : 'days left';
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={[styles.card, styles.shadow]}
        onPress={() => navigation.navigate('Form', { id: item.id })}
      >
        <View style={[styles.iconWrap, { backgroundColor: STATUS_BG[item.status] }]}>
          <Text style={styles.icon}>{ICONS[item.category] || '📄'}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.sub}>{item.category}</Text>
          <View style={styles.metaRow}>
            <View style={[styles.dot, { backgroundColor: color }]} />
            <Text style={[styles.statusText, { color }]}>{item.status}</Text>
          </View>
          <Text style={styles.date}>Expires {item.expiry_date}</Text>
        </View>

        <View style={[styles.daysBox, { backgroundColor: STATUS_BG[item.status] }]}>
          {n === 0 ? (
            <Text style={[styles.daysSmall, { color, fontSize: 14, fontWeight: '800' }]}>Today</Text>
          ) : (
            <>
              <Text style={[styles.daysBig, { color }]}>{big}</Text>
              <Text style={[styles.daysSmall, { color }]}>{small}</Text>
            </>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>Your documents</Text>
        <Text style={styles.heroSub}>
          {docs.length} document{docs.length === 1 ? '' : 's'} tracked
        </Text>

        <View style={styles.tiles}>
          {TILES.map((s) => {
            const active = filter === s;
            return (
              <TouchableOpacity
                key={s}
                activeOpacity={0.85}
                style={[
                  styles.tile,
                  active && { borderColor: STATUS_COLORS[s], backgroundColor: STATUS_BG[s] },
                ]}
                onPress={() => setFilter(active ? null : s)}
              >
                <Text style={[styles.tileNum, { color: STATUS_COLORS[s] }]}>{count(s)}</Text>
                <Text style={styles.tileLabel}>{s}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <FlatList
        data={list}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyIcon}>📂</Text>
            <Text style={styles.emptyTitle}>
              {filter ? `No ${filter.toLowerCase()} documents` : 'No documents yet'}
            </Text>
            <Text style={styles.emptyText}>
              {filter
                ? 'Tap the tile again to see all documents.'
                : 'Tap "+ Add Document" to add your first one.'}
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        activeOpacity={0.9}
        style={[styles.fab, styles.shadow]}
        onPress={() => navigation.navigate('Form', {})}
      >
        <Text style={styles.fabText}>+ Add Document</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  shadow: {
    shadowColor: '#1c2333',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  hero: {
    backgroundColor: PRIMARY,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroTitle: { color: '#fff', fontSize: 26, fontWeight: '800' },
  heroSub: { color: '#cfdcff', fontSize: 14, marginTop: 2, marginBottom: 16 },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingVertical: 12,
    alignItems: 'center',
  },
  tileNum: { fontSize: 26, fontWeight: '800' },
  tileLabel: { fontSize: 12, color: MUTED, marginTop: 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  icon: { fontSize: 26 },
  name: { fontSize: 16, fontWeight: '700', color: TEXT },
  sub: { fontSize: 13, color: MUTED, marginTop: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  statusText: { fontSize: 12, fontWeight: '700' },
  date: { fontSize: 12, color: MUTED, marginTop: 2 },
  daysBox: {
    minWidth: 68,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 14,
    alignItems: 'center',
    marginLeft: 10,
  },
  daysBig: { fontSize: 24, fontWeight: '800' },
  daysSmall: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  emptyWrap: { alignItems: 'center', marginTop: 50, paddingHorizontal: 30 },
  emptyIcon: { fontSize: 54, marginBottom: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: TEXT, marginBottom: 6 },
  emptyText: { fontSize: 14, color: MUTED, textAlign: 'center' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 28,
    backgroundColor: PRIMARY,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 30,
  },
  fabText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});