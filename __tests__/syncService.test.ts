import { syncVisits, type SyncResult } from '../src/sync/syncService';
import type { Visit } from '../src/domain/visit';

function visit(id: string, syncStatus: Visit['syncStatus'] = 'pending'): Visit {
  return {
    id,
    customerName: `Customer ${id}`,
    notes: 'Checked stock',
    visitedAt: '2026-12-19T09:00:00.000Z',
    updatedAt: '2026-12-19T09:00:00.000Z',
    syncStatus,
  };
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  assert(left === right, `${message}\n expected ${right}\n actual   ${left}`);
}

async function offlineSkipsUpload(): Promise<void> {
  const pushed: string[] = [];
  const result = await syncVisits({
    isOnline: async () => false,
    listPending: async () => [visit('a')],
    pushVisit: async (item) => {
      pushed.push(item.id);
    },
    markSynced: async () => {
      throw new Error('should not mark synced while offline');
    },
  });

  assertEqual(pushed, [], 'offline sync does not upload');
  assertEqual(
    result,
    { online: false, pushed: 0, failed: 0, pulled: 0, pullFailed: false },
    'offline result',
  );
}

async function uploadsPendingThenMarksSynced(): Promise<void> {
  const pending = [visit('a'), visit('b')];
  const pushed: string[] = [];
  const synced: Array<[string, string]> = [];

  const result = await syncVisits({
    isOnline: async () => true,
    listPending: async () => pending,
    pushVisit: async (item) => {
      pushed.push(item.id);
    },
    markSynced: async (id, syncedAt) => {
      synced.push([id, syncedAt]);
    },
    now: () => '2026-12-19T10:00:00.000Z',
  });

  assertEqual(pushed, ['a', 'b'], 'uploads every pending visit');
  assertEqual(
    synced,
    [
      ['a', '2026-12-19T10:00:00.000Z'],
      ['b', '2026-12-19T10:00:00.000Z'],
    ],
    'marks each upload synced',
  );
  assertEqual(result.pushed, 2, 'pushed count');
  assertEqual(result.failed, 0, 'failed count');
}

async function keepsFailedVisitPending(): Promise<void> {
  const synced: string[] = [];
  const result = await syncVisits({
    isOnline: async () => true,
    listPending: async () => [visit('ok'), visit('bad')],
    pushVisit: async (item) => {
      if (item.id === 'bad') {
        throw new Error('server down');
      }
    },
    markSynced: async (id) => {
      synced.push(id);
    },
  });

  assertEqual(synced, ['ok'], 'failed visit stays pending');
  assertEqual(result.pushed, 1, 'pushed count');
  assertEqual(result.failed, 1, 'failed count');
}

async function savesRemoteVisitsAfterUpload(): Promise<void> {
  const saved: Visit[] = [];
  const remote = [visit('remote', 'synced')];
  const result = await syncVisits({
    isOnline: async () => true,
    listPending: async () => [],
    pushVisit: async () => undefined,
    markSynced: async () => undefined,
    pullVisits: async () => remote,
    saveRemote: async (item) => {
      saved.push(item);
    },
  });

  assertEqual(saved, remote, 'stores downloaded visits');
  assertEqual(result.pulled, 1, 'pulled count');
  assertEqual(result.pullFailed, false, 'pull succeeded');
}

async function reportsPullFailureWithoutDroppingUploads(): Promise<void> {
  const result = await syncVisits({
    isOnline: async () => true,
    listPending: async () => [visit('a')],
    pushVisit: async () => undefined,
    markSynced: async () => undefined,
    pullVisits: async () => {
      throw new Error('download failed');
    },
    saveRemote: async () => undefined,
  });

  assertEqual<SyncResult>(
    result,
    { online: true, pushed: 1, failed: 0, pulled: 0, pullFailed: true },
    'upload stands when download fails',
  );
}

const tests: Array<[string, () => Promise<void>]> = [
  ['skips upload while offline', offlineSkipsUpload],
  ['uploads pending visits and marks them synced', uploadsPendingThenMarksSynced],
  ['leaves a failed visit pending', keepsFailedVisitPending],
  ['saves visits downloaded from the server', savesRemoteVisitsAfterUpload],
  ['keeps a successful upload when download fails', reportsPullFailureWithoutDroppingUploads],
];

export async function runSyncServiceTests(): Promise<void> {
  const failures: string[] = [];
  for (const [name, test] of tests) {
    try {
      await test();
      console.log(`ok ${name}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${name}: ${message}`);
      console.error(`fail ${name}\n${message}`);
    }
  }

  if (failures.length > 0) {
    throw new Error(`${failures.length} test(s) failed`);
  }
}

void runSyncServiceTests();
