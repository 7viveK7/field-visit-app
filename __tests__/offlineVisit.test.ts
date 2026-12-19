/// <reference types="node" />
/// <reference types="jest" />
import { DatabaseSync } from 'node:sqlite';
import { createVisit, getTodayVisits } from '../src/data/visitRepository';
import { createSyncService } from '../src/sync/syncService';

let mockId = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `synthetic-${++mockId}` }));
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => ({
    execAsync: (sql: string) => mockDb.exec(sql),
    withTransactionAsync: (run: () => Promise<void>) => run(),
    runAsync: (sql: string, ...args: string[]) => mockDb.prepare(sql).run(...args),
    getFirstAsync: (sql: string, ...args: string[]) => mockDb.prepare(sql).get(...args),
    getAllAsync: (sql: string, ...args: string[]) => mockDb.prepare(sql).all(...args),
  })),
  deleteDatabaseAsync: jest.fn(async () => {}),
}));

const mockDb = new DatabaseSync(':memory:');

afterAll(() => mockDb.close());

afterEach(() => {
  mockDb.exec('DELETE FROM visits');
  mockId = 0;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('an offline save stays visible and reconnect uploads its original UUID once', async () => {
  jest.useFakeTimers({ now: new Date(2026, 5, 1, 12) });
  const post = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response('{"id":101}', { status: 201 }));
  const sync = createSyncService(jest.fn(), jest.fn(), jest.fn(), jest.fn());
  sync.setOnline(false);
  await createVisit({ shopName: ' Test shop ', outcome: 'Follow up', note: '' });
  await sync.trigger();
  const savedDay = new Date();
  expect(await getTodayVisits(savedDay)).toMatchObject([
    { id: 'synthetic-1', syncStatus: 'pending', shopName: 'Test shop' },
  ]);
  expect(post).not.toHaveBeenCalled();

  jest.setSystemTime(new Date(2026, 5, 2, 12));
  expect(await getTodayVisits(new Date())).toEqual([]);
  await sync.setOnline(true);
  await sync.trigger();
  expect(post).toHaveBeenCalledTimes(1);
  expect(await getTodayVisits(savedDay)).toMatchObject([
    { id: 'synthetic-1', syncStatus: 'synced' },
  ]);
  sync.setOnline(false);
});

test('banner retry bypasses backoff only for the remaining SQLite row', async () => {
  jest.useFakeTimers({ now: new Date(2026, 5, 3, 12) });
  const post = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValue(new Response(null, { status: 201 }));
  const sync = createSyncService(jest.fn(), jest.fn(), jest.fn(), jest.fn());
  for (const shopName of ['Test A', 'Test B', 'Test C']) {
    await createVisit({ shopName, outcome: 'No order', note: '' });
  }
  expect(await sync.setOnline(true)).toEqual({ total: 3, succeeded: 2, failed: 1, remaining: 1 });
  const rows = await getTodayVisits(new Date());
  const failed = rows.find((row) => row.syncStatus === 'failed');
  expect(failed?.nextRetryAt).toBe(Date.now() + 5000);
  expect(await sync.retry()).toEqual({ total: 1, succeeded: 1, failed: 0, remaining: 0 });
  expect(JSON.parse(String(post.mock.calls[3][1]?.body)).visitId).toBe(failed?.id);
  await jest.advanceTimersByTimeAsync(5000);
  expect(post).toHaveBeenCalledTimes(4);
  expect((await getTodayVisits(new Date())).every((row) => row.syncStatus === 'synced')).toBe(true);
  sync.setOnline(false);
});
