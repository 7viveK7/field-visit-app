/// <reference types="jest" />
import {
  connectivity,
  finishedState,
  networkState,
  progressState,
  type SyncState,
} from '../src/ui/hooks/syncState';

const empty = { total: 0, succeeded: 0, failed: 0, remaining: 0 };
const success = { ...empty, total: 3, succeeded: 3 };
const offline: SyncState = { kind: 'offline' };

test('requires confirmed connection and reachability before uploading', () => {
  expect(connectivity({ isConnected: true, isInternetReachable: null })).toBe('checking');
  expect(connectivity({ isConnected: null, isInternetReachable: true })).toBe('checking');
  expect(connectivity({ isConnected: true, isInternetReachable: false })).toBe('offline');
  expect(connectivity({ isConnected: false, isInternetReachable: true })).toBe('offline');
  expect(connectivity({ isConnected: true, isInternetReachable: true })).toBe('online');
});

test('online startup with no work is silent', () => {
  const initial = networkState({ kind: 'checking' }, 'online');
  expect(finishedState(initial, empty)).toEqual({ kind: 'idle' });
});

test('reconnect waits for reachability and stays visible between POSTs', () => {
  expect(networkState(offline, 'checking')).toEqual(offline);
  const restored = networkState(offline, 'online');
  expect(finishedState(restored, empty)).toEqual({ kind: 'reconnected' });
  const uploading = progressState(restored, 'a');
  expect(progressState(uploading, null)).toEqual({ kind: 'syncing', reconnected: true, id: null });
  expect(finishedState(uploading, success)).toEqual({ kind: 'success', succeeded: 3 });
});

test('offline takes priority over late progress and completion events', () => {
  const disconnected = networkState({ kind: 'syncing', id: 'a', reconnected: false }, 'offline');
  expect(progressState(disconnected, 'b')).toEqual(offline);
  expect(finishedState(disconnected, success)).toEqual(offline);
});

test('HTTP failures retain online status and a retryable banner until resolved', () => {
  const uploading = progressState({ kind: 'idle' }, 'a');
  const partial = finishedState(uploading, { total: 3, succeeded: 2, failed: 1, remaining: 1 });
  expect(partial).toEqual({ kind: 'partial', succeeded: 2, failed: 1 });
  expect(finishedState(partial, { ...empty, remaining: 1 })).toBe(partial);
  expect(finishedState(uploading, { total: 3, succeeded: 0, failed: 3, remaining: 3 })).toEqual({
    kind: 'error',
    succeeded: 0,
    failed: 3,
  });
  expect(finishedState(partial, { ...empty, total: 1, succeeded: 1 })).toEqual({
    kind: 'success',
    succeeded: 1,
  });
});
