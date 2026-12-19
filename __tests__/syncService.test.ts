/// <reference types="jest" />
import * as repo from '../src/data/visitRepository';
import type { Visit } from '../src/domain/visit';
import { uploadVisit } from '../src/server/visitApi';
import { createSyncService } from '../src/sync/syncService';

jest.mock('../src/data/visitRepository', () => ({
  getVisitsDueForSync: jest.fn(),
  getQueue: jest.fn(),
  markVisitFailed: jest.fn(),
  markVisitSynced: jest.fn(),
}));
jest.mock('../src/server/visitApi', () => ({ uploadVisit: jest.fn() }));

const visit: Visit = {
  id: 'a',
  shopName: 'Market',
  note: '',
  outcome: 'No order',
  createdAt: 0,
  syncStatus: 'pending',
  retryCount: 0,
  nextRetryAt: 0,
};
const due = jest.mocked(repo.getVisitsDueForSync);
const upload = jest.mocked(uploadVisit);
const onError = jest.fn();
let sync: ReturnType<typeof createSyncService>;

beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers({ now: 1000 });
  sync = createSyncService(jest.fn(), onError);
  due.mockResolvedValue([]);
  jest.mocked(repo.getQueue).mockResolvedValue({ count: 0, next: null });
});

afterEach(() => {
  sync.setOnline(false);
  jest.useRealTimers();
});

test('marks the visit synced after acknowledgement', async () => {
  due.mockResolvedValueOnce([visit]);
  upload.mockImplementationOnce(async () => {
    expect(repo.markVisitSynced).not.toHaveBeenCalled();
  });
  await sync.setOnline(true);
  expect(upload).toHaveBeenCalledWith(visit);
  expect(repo.markVisitSynced).toHaveBeenCalledWith('a');
});

test.each([
  [0, 5000],
  [2, 20000],
  [7, 300000],
])('persists backoff for retry count %i', async (retryCount, delay) => {
  due.mockResolvedValueOnce([{ ...visit, retryCount }]);
  upload.mockRejectedValueOnce(new Error());
  await sync.setOnline(true);
  expect(repo.markVisitFailed).toHaveBeenCalledWith('a', 1000 + delay);
  expect(repo.markVisitSynced).not.toHaveBeenCalled();
});

test('offline saves do not start uploads', async () => {
  due.mockResolvedValueOnce([visit]);
  sync.setOnline(false);
  await sync.trigger();
  expect(upload).not.toHaveBeenCalled();
});

test('overlapping triggers share one upload', async () => {
  due.mockResolvedValueOnce([visit]);
  await Promise.all([sync.setOnline(true), sync.trigger(), sync.trigger()]);
  expect(upload).toHaveBeenCalledTimes(1);
});

test('continues after a rejected upload', async () => {
  due.mockResolvedValueOnce([visit, { ...visit, id: 'b' }]);
  upload.mockRejectedValueOnce(new Error());
  await sync.setOnline(true);
  expect(repo.markVisitSynced).toHaveBeenCalledWith('b');
});

test('honors a persisted deadline after restart', async () => {
  jest.mocked(repo.getQueue).mockResolvedValueOnce({ count: 1, next: 6000 });
  await sync.setOnline(true);
  due.mockResolvedValueOnce([{ ...visit, nextRetryAt: 6000, syncStatus: 'failed' }]);
  await jest.advanceTimersByTimeAsync(4999);
  expect(upload).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1);
  expect(due).toHaveBeenLastCalledWith(6000);
  expect(upload).toHaveBeenCalledTimes(1);
});

test('stops between uploads on disconnect', async () => {
  due.mockResolvedValueOnce([visit, { ...visit, id: 'b' }]);
  upload.mockImplementationOnce(async () => {
    sync.setOnline(false);
  });
  await sync.setOnline(true);
  expect(upload).toHaveBeenCalledTimes(1);
});

test('releases the lock after a database error', async () => {
  due.mockRejectedValueOnce(new Error()).mockResolvedValueOnce([visit]);
  await sync.setOnline(true);
  expect(onError).toHaveBeenCalled();
  await sync.trigger();
  expect(upload).toHaveBeenCalledTimes(1);
});
