import * as SQLite from 'expo-sqlite';

let dbPromise = null;

// Opens the database. On the first run it also creates the table.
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
      `);
      return db;
    })();
  }
  return dbPromise;
}

// Adds a new document. Returns the id of the new row.
export async function addDocument({ name, category, issueDate, expiryDate }) {
  const db = await getDb();
  const result = await db.runAsync(
    'INSERT INTO documents (name, category, issue_date, expiry_date) VALUES (?, ?, ?, ?)',
    [name, category, issueDate, expiryDate]
  );
  return result.lastInsertRowId;
}

// Reads all documents, the ones expiring soonest first.
export async function getAllDocuments() {
  const db = await getDb();
  return db.getAllAsync('SELECT * FROM documents ORDER BY expiry_date ASC');
}