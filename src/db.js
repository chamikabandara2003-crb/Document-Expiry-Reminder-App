import * as SQLite from 'expo-sqlite';

let dbPromise = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('documents.db');
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS documents (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          category TEXT NOT NULL,
          issue_date TEXT NOT NULL,
          expiry_date TEXT NOT NULL,
          notification_id TEXT
        );
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

export async function addDocument({ name, category, issueDate, expiryDate }) {
  const db = await getDb();
  const result = await db.runAsync(
    'INSERT INTO documents (name, category, issue_date, expiry_date) VALUES (?, ?, ?, ?)',
    [name, category, issueDate, expiryDate]
  );
  return result.lastInsertRowId;
}

export async function getAllDocuments() {
  const db = await getDb();
  return db.getAllAsync('SELECT * FROM documents ORDER BY expiry_date ASC');
}

export async function getDocument(id) {
  const db = await getDb();
  return db.getFirstAsync('SELECT * FROM documents WHERE id = ?', [id]);
}

export async function updateDocument(id, { name, category, issueDate, expiryDate }) {
  const db = await getDb();
  await db.runAsync(
    'UPDATE documents SET name = ?, category = ?, issue_date = ?, expiry_date = ? WHERE id = ?',
    [name, category, issueDate, expiryDate, id]
  );
}

export async function deleteDocument(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM documents WHERE id = ?', [id]);
}

export async function setNotificationId(id, notificationId) {
  const db = await getDb();
  await db.runAsync('UPDATE documents SET notification_id = ? WHERE id = ?', [
    notificationId,
    id,
  ]);
}

export async function getSetting(key, defaultValue) {
  const db = await getDb();
  const row = await db.getFirstAsync('SELECT value FROM settings WHERE key = ?', [key]);
  return row ? row.value : defaultValue;
}

export async function setSetting(key, value) {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [
    key,
    String(value),
  ]);
}