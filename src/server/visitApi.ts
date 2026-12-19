import { isSyncStatus, type Visit } from '../domain/visit';

function apiBase(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (!configured) {
    throw new Error('Set EXPO_PUBLIC_API_URL before syncing visits.');
  }
  return configured.replace(/\/$/, '');
}

export async function pushVisit(visit: Visit): Promise<void> {
  const response = await fetch(`${apiBase()}/visits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(visit),
  });

  if (!response.ok) {
    throw new Error(`Could not upload visit (${response.status}).`);
  }
}

export async function pullVisits(): Promise<Visit[]> {
  const response = await fetch(`${apiBase()}/visits`, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Could not download visits (${response.status}).`);
  }

  const body: unknown = await response.json();
  if (!Array.isArray(body)) {
    throw new Error('Visit response was not a list.');
  }

  return body.map(parseVisit);
}

function parseVisit(value: unknown): Visit {
  if (!value || typeof value !== 'object') {
    throw new Error('Visit response had an invalid item.');
  }

  const record = value as Record<string, unknown>;
  const syncStatus = record.syncStatus;
  if (
    typeof record.id !== 'string' ||
    typeof record.customerName !== 'string' ||
    typeof record.notes !== 'string' ||
    typeof record.visitedAt !== 'string' ||
    typeof record.updatedAt !== 'string' ||
    typeof syncStatus !== 'string' ||
    !isSyncStatus(syncStatus)
  ) {
    throw new Error('Visit response had an invalid item.');
  }

  return {
    id: record.id,
    customerName: record.customerName,
    notes: record.notes,
    visitedAt: record.visitedAt,
    updatedAt: record.updatedAt,
    syncStatus,
  };
}
