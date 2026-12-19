import type { NetInfoState } from '@react-native-community/netinfo';
import type { SyncResult } from '../../sync/syncService';

export type SyncState =
  | { kind: 'checking' | 'offline' | 'idle' | 'reconnected' }
  | { kind: 'syncing'; reconnected: boolean; id: string | null }
  | { kind: 'success'; succeeded: number }
  | { kind: 'partial' | 'error'; succeeded: number; failed: number };

export function connectivity(state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>) {
  if (state.isConnected === false || state.isInternetReachable === false) return 'offline';
  if (state.isConnected && state.isInternetReachable) return 'online';
  return 'checking';
}

export function networkState(
  previous: SyncState,
  network: ReturnType<typeof connectivity>,
): SyncState {
  if (network === 'offline') return { kind: 'offline' };
  if (network === 'checking') return previous.kind === 'offline' ? previous : { kind: 'checking' };
  if (previous.kind === 'offline') return { kind: 'syncing', reconnected: true, id: null };
  if (previous.kind === 'checking') return { kind: 'idle' };
  return previous;
}

export function progressState(previous: SyncState, id: string | null): SyncState {
  if (previous.kind === 'offline' || previous.kind === 'checking') return previous;
  const reconnected =
    previous.kind === 'reconnected' || (previous.kind === 'syncing' && previous.reconnected);
  return { kind: 'syncing', reconnected, id };
}

export function finishedState(previous: SyncState, result: SyncResult): SyncState {
  if (previous.kind === 'offline' || previous.kind === 'checking') return previous;
  const { succeeded, remaining } = result;
  if (remaining) {
    if (!result.total && (previous.kind === 'partial' || previous.kind === 'error'))
      return previous;
    return { kind: succeeded ? 'partial' : 'error', succeeded, failed: remaining };
  }
  if (succeeded) return { kind: 'success', succeeded };
  if (previous.kind === 'syncing' && previous.reconnected) return { kind: 'reconnected' };
  if (previous.kind === 'success' || previous.kind === 'reconnected') return previous;
  return { kind: 'idle' };
}
