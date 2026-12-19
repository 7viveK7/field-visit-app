export type SyncStatus = 'pending' | 'synced';

export type Visit = {
  id: string;
  customerName: string;
  notes: string;
  visitedAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
};

export type NewVisitInput = {
  id: string;
  customerName: string;
  notes: string;
  visitedAt?: string;
};

export function createVisit(input: NewVisitInput, now = new Date().toISOString()): Visit {
  const customerName = input.customerName.trim();
  if (!customerName) {
    throw new Error('Customer name is required.');
  }

  const visitedAt = input.visitedAt ?? now;
  return {
    id: input.id,
    customerName,
    notes: input.notes.trim(),
    visitedAt,
    updatedAt: now,
    syncStatus: 'pending',
  };
}

export function isSyncStatus(value: string): value is SyncStatus {
  return value === 'pending' || value === 'synced';
}

/** Pending local edits stay on the device until they upload. */
export function shouldApplyRemote(local: Visit | null): boolean {
  return local == null || local.syncStatus !== 'pending';
}

export function localDayRange(now = new Date()): { start: string; end: string } {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}
