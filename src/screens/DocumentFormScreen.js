import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { addDocument, updateDocument, deleteDocument, getDocument } from '../db';
import { scheduleReminder, cancelReminder } from '../notifications';
import { pickImage, recognizeText } from '../ocr';
import { extractDates } from '../dateParser';
import { CATEGORIES, toISODate, parseISODate } from '../utils';

const PRIMARY = '#2f5fd0';
const BG = '#f3f5fb';
const TEXT = '#1c2333';
const MUTED = '#6b7488';
const BORDER = '#e3e7f0';

const ICONS = {
  Passport: '🛂',
  'ID Card': '🆔',
  'Driving License': '🚗',
  Insurance: '🛡️',
  Certificate: '🎓',
  Other: '📄',
};

export default function DocumentFormScreen({ route, navigation }) {
  const id = route.params?.id;
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [issueDate, setIssueDate] = useState(new Date());
  const [expiryDate, setExpiryDate] = useState(new Date());
  const [picker, setPicker] = useState(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: id ? 'Edit Document' : 'Add Document' });
    if (id) {
      getDocument(id).then((d) => {
        if (!d) return;
        setName(d.name);
        setCategory(d.category);
        setIssueDate(parseISODate(d.issue_date));
        setExpiryDate(parseISODate(d.expiry_date));
      });
    }
  }, [id]);

  const applyDate = (which, date) => {
    if (which === 'issue') setIssueDate(date);
    if (which === 'expiry') setExpiryDate(date);
  };

  const openPicker = (which) => {
    const current = which === 'issue' ? issueDate : expiryDate;
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        onChange: (event, date) => {
          if (event.type !== 'set' || !date) return;
          applyDate(which, date);
        },
      });
    } else {
      setPicker(which);
    }
  };

  const onIosChange = (event, date) => {
    if (date) applyDate(picker, date);
  };

  const runScan = async (fromCamera) => {
    try {
      const base64 = await pickImage(fromCamera);
      if (!base64) return;
      setScanning(true);
      const text = await recognizeText(base64);
      const { issueDate: foundIssue, expiryDate: foundExpiry } = extractDates(text);

      if (!foundIssue && !foundExpiry) {
        Alert.alert(
          'No dates found',
          'Could not find any dates in the photo. Try a clearer photo or enter the dates manually.'
        );
        return;
      }

      if (foundIssue) setIssueDate(foundIssue);
      if (foundExpiry) {
        setExpiryDate(foundExpiry);
        if (!foundIssue && foundExpiry < issueDate) setIssueDate(foundExpiry);
      }

      Alert.alert(
        'Scan result',
        `Issue date: ${foundIssue ? toISODate(foundIssue) : 'not found'}\nExpiry date: ${
          foundExpiry ? toISODate(foundExpiry) : 'not found'
        }\n\nPlease check the dates before saving.`
      );
    } catch (e) {
      Alert.alert(
        'Scan failed',
        'Could not read the document. Check your internet connection or enter the dates manually.'
      );
    } finally {
      setScanning(false);
    }
  };

  const startScan = () => {
    Alert.alert('Scan document', 'Choose where to get the photo from.', [
      { text: 'Camera', onPress: () => runScan(true) },
      { text: 'Gallery', onPress: () => runScan(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const save = async () => {
    if (!name.trim()) {
      Alert.alert('Missing name', 'Please enter the document name.');
      return;
    }
    if (expiryDate < issueDate) {
      Alert.alert('Invalid dates', 'Expiry date cannot be before the issue date.');
      return;
    }
    const data = {
      name: name.trim(),
      category,
      issueDate: toISODate(issueDate),
      expiryDate: toISODate(expiryDate),
    };
    let docId = id;
    if (id) {
      await updateDocument(id, data);
    } else {
      docId = await addDocument(data);
    }
    const saved = await getDocument(docId);
    await scheduleReminder(saved);
    navigation.goBack();
  };

  const remove = () => {
    Alert.alert('Delete document', 'Are you sure you want to delete this document?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const doc = await getDocument(id);
          await cancelReminder(doc);
          await deleteDocument(id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <TouchableOpacity style={styles.scanBtn} onPress={startScan} disabled={scanning}>
        {scanning ? (
          <View style={styles.scanRow}>
            <ActivityIndicator color={PRIMARY} />
            <Text style={styles.scanText}>  Reading document...</Text>
          </View>
        ) : (
          <View style={styles.scanRow}>
            <Text style={styles.scanIcon}>📷</Text>
            <View>
              <Text style={styles.scanText}>Scan document</Text>
              <Text style={styles.scanSub}>Fill the dates automatically from a photo</Text>
            </View>
          </View>
        )}
      </TouchableOpacity>

      <View style={[styles.card, styles.shadow]}>
        <Text style={styles.label}>Document name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. My Passport"
          placeholderTextColor="#a3abbd"
        />

        <Text style={styles.label}>Category</Text>
        <View style={styles.chips}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.chip, category === c && styles.chipActive]}
              onPress={() => setCategory(c)}
            >
              <Text style={[styles.chipText, category === c && { color: '#fff' }]}>
                {ICONS[c] || '📄'} {c}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.dateRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Issue date</Text>
            <TouchableOpacity style={styles.dateBox} onPress={() => openPicker('issue')}>
              <Text style={styles.dateIcon}>📅</Text>
              <Text style={styles.dateText}>{toISODate(issueDate)}</Text>
            </TouchableOpacity>
          </View>
          <View style={{ width: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Expiry date</Text>
            <TouchableOpacity style={styles.dateBox} onPress={() => openPicker('expiry')}>
              <Text style={styles.dateIcon}>⏳</Text>
              <Text style={styles.dateText}>{toISODate(expiryDate)}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {Platform.OS === 'ios' && picker && (
          <View>
            <DateTimePicker
              value={picker === 'issue' ? issueDate : expiryDate}
              mode="date"
              display="inline"
              onChange={onIosChange}
            />
            <TouchableOpacity style={styles.doneBtn} onPress={() => setPicker(null)}>
              <Text style={styles.btnText}>Done</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <TouchableOpacity style={[styles.saveBtn, styles.shadow]} onPress={save}>
        <Text style={styles.btnText}>Save document</Text>
      </TouchableOpacity>

      {id ? (
        <TouchableOpacity style={styles.deleteBtn} onPress={remove}>
          <Text style={styles.deleteText}>Delete document</Text>
        </TouchableOpacity>
      ) : null}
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
  scanBtn: {
    backgroundColor: '#e8efff',
    borderWidth: 1.5,
    borderColor: PRIMARY,
    borderStyle: 'dashed',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  scanRow: { flexDirection: 'row', alignItems: 'center' },
  scanIcon: { fontSize: 28, marginRight: 14 },
  scanText: { color: PRIMARY, fontWeight: '700', fontSize: 16 },
  scanSub: { color: MUTED, fontSize: 12, marginTop: 2 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16 },
  label: { fontWeight: '600', color: TEXT, marginTop: 14, marginBottom: 8, fontSize: 14 },
  input: {
    backgroundColor: BG,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: BORDER,
    fontSize: 15,
    color: TEXT,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: BG,
    borderWidth: 1,
    borderColor: BORDER,
  },
  chipActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  chipText: { color: TEXT, fontSize: 13 },
  dateRow: { flexDirection: 'row' },
  dateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BG,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: BORDER,
  },
  dateIcon: { fontSize: 16, marginRight: 8 },
  dateText: { color: TEXT, fontSize: 14, fontWeight: '600' },
  saveBtn: {
    backgroundColor: PRIMARY,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 20,
  },
  doneBtn: {
    backgroundColor: '#555',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  deleteBtn: {
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1.5,
    borderColor: '#d64545',
    backgroundColor: '#fff',
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  deleteText: { color: '#d64545', fontWeight: '700', fontSize: 16 },
});