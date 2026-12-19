import { getDatabase } from './database';
import {
  isSyncStatus,
  localDayRange,
  shouldApplyRemote,
  type Visit,
} from '../domain/visit';

type VisitRow = {
  id: string;
  customer_name: string;
  notes: string;
  visited_at: string;
  sync_status: string;
  updated_at: string;
};

function toVisit(row: VisitRow): Visit {
  if (!isSyncStatus(row.sync_status)) {
    throw new Error(`Unknown sync status for visit ${row.id}.`);
  }

  return {
    id: row.id,
    customerName: row.customer_name,
    notes: row.notes,
    visitedAt: row.visited_at,
    updatedAt: row.updated_at,
    syncStatus: row.sync_status,
  };
}

export async function insertVisit(visit: Visit): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO visits (id, customer_name, notes, visited_at, sync_status, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    visit.id,
    visit.customerName,
    visit.notes,
    visit.visitedAt,
    visit.syncStatus,
    visit.updatedAt,
  );
}

export async function getVisit(id: string): Promise<Visit | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<VisitRow>('SELECT * FROM visits WHERE id = ?', id);
  return row ? toVisit(row) : null;
}

export async function listTodayVisits(now = new Date()): Promise<Visit[]> {
  const db = await getDatabase();
  const { start, end } = localDayRange(now);
  const rows = await db.getAllAsync<VisitRow>(
    `SELECT * FROM visits
     WHERE visited_at >= ? AND visited_at < ?
     ORDER BY visited_at DESC`,
    start,
    end,
  );
  return rows.map(toVisit);
}

export async function listPendingVisits(): Promise<Visit[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<VisitRow>(
    `SELECT * FROM visits
     WHERE sync_status = 'pending'
     ORDER BY updated_at ASC`,
  );
  return rows.map(toVisit);
}

export async function markVisitSynced(id: string, syncedAt: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE visits
     SET sync_status = 'synced', updated_at = ?
     WHERE id = ?`,
    syncedAt,
    id,
  );
}

export async function saveRemoteVisit(visit: Visit): Promise<void> {
  const existing = await getVisit(visit.id);
  if (!shouldApplyRemote(existing)) {
    return;
  }

  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO visits (id, customer_name, notes, visited_at, sync_status, updated_at)
     VALUES (?, ?, ?, ?, 'synced', ?)
     ON CONFLICT(id) DO UPDATE SET
       customer_name = excluded.customer_name,
       notes = excluded.notes,
       visited_at = excluded.visited_at,
       sync_status = 'synced',
       updated_at = excluded.updated_at
     WHERE visits.sync_status != 'pending'`,
    visit.id,
    visit.customerName,
    visit.notes,
    visit.visitedAt,
    visit.updatedAt,
  );
}
