import type { Visit } from '../domain/visit';

export type SyncResult = {
  online: boolean;
  pushed: number;
  failed: number;
  pulled: number;
  pullFailed: boolean;
};

export type SyncClient = {
  isOnline: () => Promise<boolean>;
  listPending: () => Promise<Visit[]>;
  pushVisit: (visit: Visit) => Promise<void>;
  markSynced: (id: string, syncedAt: string) => Promise<void>;
  pullVisits?: () => Promise<Visit[]>;
  saveRemote?: (visit: Visit) => Promise<void>;
  now?: () => string;
};

export async function syncVisits(client: SyncClient): Promise<SyncResult> {
  const online = await client.isOnline();
  if (!online) {
    return { online: false, pushed: 0, failed: 0, pulled: 0, pullFailed: false };
  }

  const pending = await client.listPending();
  let pushed = 0;
  let failed = 0;

  for (const visit of pending) {
    try {
      await client.pushVisit(visit);
      await client.markSynced(visit.id, client.now?.() ?? new Date().toISOString());
      pushed += 1;
    } catch {
      failed += 1;
    }
  }

  let pulled = 0;
  let pullFailed = false;
  if (client.pullVisits && client.saveRemote) {
    try {
      const remote = await client.pullVisits();
      for (const visit of remote) {
        await client.saveRemote(visit);
        pulled += 1;
      }
    } catch {
      pullFailed = true;
    }
  }

  return { online: true, pushed, failed, pulled, pullFailed };
}

export async function runSync(): Promise<SyncResult> {
  const NetInfo = (await import('@react-native-community/netinfo')).default;
  const { listPendingVisits, markVisitSynced, saveRemoteVisit } = await import(
    '../data/visitRepository'
  );
  const { pullVisits, pushVisit } = await import('../server/visitApi');

  return syncVisits({
    isOnline: async () => {
      const state = await NetInfo.fetch();
      return state.isConnected === true && state.isInternetReachable !== false;
    },
    listPending: listPendingVisits,
    pushVisit,
    markSynced: markVisitSynced,
    pullVisits,
    saveRemote: saveRemoteVisit,
  });
}
