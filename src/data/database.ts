import * as SQLite from 'expo-sqlite';

let database: Promise<SQLite.SQLiteDatabase> | undefined;

export function getDatabase() {
  database ??= openDatabase().catch((error) => {
    database = undefined;
    throw error;
  });
  return database;
}

async function openDatabase() {
  const db = await SQLite.openDatabaseAsync('field-visits.db');
  try {
    await db.execAsync('PRAGMA journal_mode = WAL');
    const legacy = await db.getFirstAsync(
      "SELECT 1 FROM pragma_table_info('visits') WHERE name = 'customer_name'",
    );
    await db.withTransactionAsync(async () => {
      if (legacy) await db.execAsync('ALTER TABLE visits RENAME TO visits_legacy');
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS visits (
          id TEXT PRIMARY KEY NOT NULL,
          shopName TEXT NOT NULL,
          outcome TEXT,
          note TEXT NOT NULL,
          createdAt INTEGER NOT NULL,
          syncStatus TEXT NOT NULL DEFAULT 'pending',
          retryCount INTEGER NOT NULL DEFAULT 0,
          nextRetryAt INTEGER NOT NULL DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS visit_date ON visits(createdAt);
        CREATE INDEX IF NOT EXISTS visit_queue ON visits(nextRetryAt, createdAt)
          WHERE syncStatus != 'synced';
      `);
      if (legacy) {
        await db.execAsync(`
          INSERT INTO visits (id, shopName, note, createdAt, syncStatus)
          SELECT id, customer_name, notes, ROUND(unixepoch(visited_at, 'subsec') * 1000),
                 sync_status FROM visits_legacy;
          DROP TABLE visits_legacy;
        `);
      }
    });
    // Older builds kept only simulated receipts in this separate file.
    void SQLite.deleteDatabaseAsync('mock-server.db').catch(() => {
      // The file is absent on new installs and after cleanup.
    });
    return db;
  } catch (error) {
    await db.closeAsync();
    throw error;
  }
}
