/// <reference types="node" />
/// <reference types="jest" />
import { DatabaseSync } from 'node:sqlite';
import { createVisit, getTodayVisits } from '../src/data/visitRepository';
import { createSyncService } from '../src/sync/syncService';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'synthetic-uuid' }));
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

afterAll(() => {
  mockDb.close();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('an offline save stays visible and reconnect uploads its original UUID once', async () => {
  jest.useFakeTimers({ now: new Date(2026, 5, 1, 12) });
  const post = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response('{"id":101}', { status: 201 }));
  const sync = createSyncService(jest.fn(), jest.fn(), jest.fn());
  sync.setOnline(false);
  await createVisit({ shopName: ' Test shop ', outcome: 'Follow up', note: '' });
  await sync.trigger();
  const savedDay = new Date();
  expect(await getTodayVisits(savedDay)).toMatchObject([
    { id: 'synthetic-uuid', syncStatus: 'pending', shopName: 'Test shop' },
  ]);
  expect(post).not.toHaveBeenCalled();

  jest.setSystemTime(new Date(2026, 5, 2, 12));
  expect(await getTodayVisits(new Date())).toEqual([]);
  await sync.setOnline(true);
  await sync.trigger();
  expect(post).toHaveBeenCalledTimes(1);
  expect(await getTodayVisits(savedDay)).toMatchObject([
    { id: 'synthetic-uuid', syncStatus: 'synced' },
  ]);
  sync.setOnline(false);
});
