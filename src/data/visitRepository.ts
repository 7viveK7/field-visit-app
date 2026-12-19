import { randomUUID } from 'expo-crypto';
import { localDayRange, outcomes, type NewVisitInput, type Visit } from '../domain/visit';
import { getDatabase } from './database';

export async function createVisit(input: NewVisitInput) {
  const name = input.shopName.trim();
  if (!name || !outcomes.includes(input.outcome)) throw new Error('Invalid visit');
  const createdAt = Date.now();
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO visits (id, shopName, outcome, note, createdAt) VALUES (?, ?, ?, ?, ?)',
    randomUUID(),
    name,
    input.outcome,
    input.note.trim(),
    createdAt,
  );
}

export async function getTodayVisits(now: Date) {
  const db = await getDatabase();
  const { start, end } = localDayRange(now);
  return db.getAllAsync<Visit>(
    'SELECT * FROM visits WHERE createdAt >= ? AND createdAt < ? ORDER BY createdAt DESC, rowid DESC',
    start,
    end,
  );
}

export async function getQueue() {
  const db = await getDatabase();
  return db.getFirstAsync<{ count: number; next: number | null }>(
    "SELECT COUNT(*) AS count, MIN(nextRetryAt) AS next FROM visits WHERE syncStatus != 'synced'",
  );
}

export async function getVisitsDueForSync(now: number) {
  const db = await getDatabase();
  return db.getAllAsync<Visit>(
    `SELECT * FROM visits WHERE syncStatus != 'synced' AND nextRetryAt <= ?
     ORDER BY nextRetryAt, createdAt LIMIT 20`,
    now,
  );
}

export async function markVisitSynced(id: string) {
  const db = await getDatabase();
  await db.runAsync("UPDATE visits SET syncStatus = 'synced', nextRetryAt = 0 WHERE id = ?", id);
}

export async function markVisitFailed(id: string, nextRetryAt: number) {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE visits SET syncStatus = 'failed', retryCount = retryCount + 1,
     nextRetryAt = ? WHERE id = ?`,
    nextRetryAt,
    id,
  );
}

export async function getFailedVisit(id: string) {
  const db = await getDatabase();
  return db.getFirstAsync<Visit>("SELECT * FROM visits WHERE id = ? AND syncStatus = 'failed'", id);
}
