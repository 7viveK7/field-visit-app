/// <reference types="jest" />
import * as repo from '../src/data/visitRepository';
import type { Visit } from '../src/domain/visit';
import { createSyncService } from '../src/sync/syncService';

jest.mock('../src/data/visitRepository', () => ({
  getVisitsDueForSync: jest.fn(),
  getQueue: jest.fn(),
  makeFailuresDue: jest.fn(),
  markVisitFailed: jest.fn(),
  markVisitSynced: jest.fn(),
}));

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
const upload = jest.spyOn(globalThis, 'fetch');
const finish = jest.fn();
const progress = jest.fn();
afterAll(() => upload.mockRestore());
const onError = jest.fn();
let sync: ReturnType<typeof createSyncService>;

beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers({ now: 1000 });
  upload.mockResolvedValue(new Response(null, { status: 201 }));
  sync = createSyncService(jest.fn(), onError, progress, finish);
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
    return new Response(null, { status: 204 });
  });
  await sync.setOnline(true);
  const [url, options] = upload.mock.calls[0];
  expect(url).toBe('https://jsonplaceholder.typicode.com/posts');
  expect(options?.method).toBe('POST');
  expect(JSON.parse(String(options?.body))).toEqual({
    visitId: 'a',
    shopName: 'Market',
    note: '',
    outcome: 'No order',
    createdAt: 0,
  });
  expect(progress.mock.calls).toEqual([['a'], [null]]);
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
    return new Response(null, { status: 201 });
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

test('reconnect drains offline visits from earlier days in order', async () => {
  sync.setOnline(false);
  due.mockResolvedValueOnce([visit, { ...visit, id: 'b' }]);
  await sync.trigger();
  expect(due).not.toHaveBeenCalled();
  await sync.setOnline(true);
  expect(repo.markVisitSynced).toHaveBeenNthCalledWith(1, 'a');
  expect(repo.markVisitSynced).toHaveBeenNthCalledWith(2, 'b');
});

test('reports partial counts and retries remaining visits once despite repeated taps', async () => {
  due.mockResolvedValueOnce([visit, { ...visit, id: 'b' }, { ...visit, id: 'c' }]);
  upload.mockResolvedValueOnce(new Response(null, { status: 503 }));
  jest.mocked(repo.getQueue).mockResolvedValueOnce({ count: 1, next: 6000 });
  expect(await sync.setOnline(true)).toEqual({ total: 3, succeeded: 2, failed: 1, remaining: 1 });
  expect(repo.markVisitFailed).toHaveBeenCalledWith('a', 6000);
  due.mockResolvedValueOnce([{ ...visit, syncStatus: 'failed', retryCount: 1 }]);
  const [result] = await Promise.all([sync.retry(), sync.retry()]);
  expect(result).toEqual({ total: 1, succeeded: 1, failed: 0, remaining: 0 });
  expect(repo.makeFailuresDue).toHaveBeenCalledTimes(1);
  expect(upload).toHaveBeenCalledTimes(4);
  expect(repo.markVisitSynced).toHaveBeenLastCalledWith('a');
});

test('an empty queue cannot resend synced visits', async () => {
  await sync.setOnline(true);
  expect(await sync.retry()).toEqual({ total: 0, succeeded: 0, failed: 0, remaining: 0 });
  expect(upload).not.toHaveBeenCalled();
});

test('disconnect during a rejected request leaves the pending row untouched', async () => {
  due.mockResolvedValueOnce([visit]);
  upload.mockImplementationOnce(async () => {
    sync.setOnline(false);
    throw new Error('Offline');
  });
  await sync.setOnline(true);
  expect(repo.markVisitFailed).not.toHaveBeenCalled();
  expect(repo.markVisitSynced).not.toHaveBeenCalled();
});

test('aborts at ten seconds and schedules a retry', async () => {
  due.mockResolvedValueOnce([visit]);
  upload.mockImplementationOnce(
    (_, options) =>
      new Promise<Response>((resolve, reject) => {
        options?.signal?.addEventListener('abort', () => reject(new Error('Timeout')));
      }),
  );
  const run = sync.setOnline(true);
  await jest.advanceTimersByTimeAsync(9999);
  expect(repo.markVisitFailed).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1);
  await run;
  expect(repo.markVisitFailed).toHaveBeenCalledWith('a', 16000);
});

test('ignores a manual retry during automatic sync', async () => {
  due.mockResolvedValueOnce([visit]);
  upload.mockImplementationOnce(async () => {
    await sync.retry();
    return new Response(null, { status: 201 });
  });
  await sync.setOnline(true);
  expect(repo.makeFailuresDue).not.toHaveBeenCalled();
  expect(upload).toHaveBeenCalledTimes(1);
});

test('a stale acknowledgement after disconnect cannot publish success', async () => {
  due.mockResolvedValueOnce([visit]);
  upload.mockImplementationOnce(async () => {
    sync.setOnline(false);
    return new Response(null, { status: 201 });
  });
  await sync.setOnline(true);
  expect(repo.markVisitSynced).toHaveBeenCalledWith('a');
  expect(finish).not.toHaveBeenCalled();
});
