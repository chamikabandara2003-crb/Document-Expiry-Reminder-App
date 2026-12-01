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
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <TouchableOpacity style={styles.scanBtn} onPress={startScan} disabled={scanning}>
        {scanning ? (
          <View style={styles.scanRow}>
            <ActivityIndicator color="#2f5fd0" />
            <Text style={styles.scanText}>  Reading document...</Text>
          </View>
        ) : (
          <Text style={styles.scanText}>Scan document to fill dates</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.label}>Document name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="e.g. My Passport"
      />

      <Text style={styles.label}>Category</Text>
      <View style={styles.chips}>
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.chip, category === c && styles.chipActive]}
            onPress={() => setCategory(c)}
          >
            <Text style={[styles.chipText, category === c && { color: '#fff' }]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Issue date</Text>
      <TouchableOpacity style={styles.input} onPress={() => openPicker('issue')}>
        <Text>{toISODate(issueDate)}</Text>
      </TouchableOpacity>

      <Text style={styles.label}>Expiry date</Text>
      <TouchableOpacity style={styles.input} onPress={() => openPicker('expiry')}>
        <Text>{toISODate(expiryDate)}</Text>
      </TouchableOpacity>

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

      <TouchableOpacity style={styles.saveBtn} onPress={save}>
        <Text style={styles.btnText}>Save</Text>
      </TouchableOpacity>

      {id ? (
        <TouchableOpacity style={styles.deleteBtn} onPress={remove}>
          <Text style={styles.btnText}>Delete</Text>
        </TouchableOpacity>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6fa' },
  scanBtn: {
    backgroundColor: '#e8efff',
    borderWidth: 1,
    borderColor: '#2f5fd0',
    borderStyle: 'dashed',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  scanRow: { flexDirection: 'row', alignItems: 'center' },
  scanText: { color: '#2f5fd0', fontWeight: '600', fontSize: 15 },
  label: { fontWeight: '600', marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#dde1ea',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dde1ea',
  },
  chipActive: { backgroundColor: '#2f5fd0', borderColor: '#2f5fd0' },
  chipText: { color: '#333' },
  saveBtn: {
    backgroundColor: '#2f5fd0',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
  },
  doneBtn: {
    backgroundColor: '#555',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  deleteBtn: {
    backgroundColor: '#d64545',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});