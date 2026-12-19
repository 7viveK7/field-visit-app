import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { createVisit, getQueue, getTodayVisits } from '../../data/visitRepository';
import { localDayRange, type NewVisitInput, type Visit } from '../../domain/visit';
import { createSyncService } from '../../sync/syncService';

import {
  connectivity,
  finishedState,
  networkState,
  progressState,
  type SyncState,
} from './syncState';

export function useVisitStore() {
  const [today, setToday] = useState(new Date());
  const [visits, setVisits] = useState<Visit[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [banner, setBanner] = useState<SyncState>({ kind: 'checking' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const manualRetry = useRef(() => {});
  const afterSave = useRef(() => {});

  useEffect(() => {
    if (banner.kind !== 'success' && banner.kind !== 'reconnected') return;
    const timer = setTimeout(() => {
      setBanner((current) => (current === banner ? { kind: 'idle' } : current));
    }, 3000);
    return () => clearTimeout(timer);
  }, [banner]);

  useEffect(() => {
    let active = true;
    let foreground = AppState.currentState !== 'background';
    let network: ReturnType<typeof connectivity> = 'checking';
    let revision = 0;
    let version = 0;
    let midnight: ReturnType<typeof setTimeout>;

    async function refresh() {
      const current = ++version;
      const now = new Date();
      try {
        const [rows, queue] = await Promise.all([getTodayVisits(now), getQueue()]);
        if (current !== version) return;
        setToday(now);
        setVisits(rows);
        setPendingCount(queue?.count ?? 0);
        setError('');
      } catch {
        if (current === version) setError('Could not read visits. Pull down to retry.');
      } finally {
        if (current === version) setLoading(false);
      }
    }

    const sync = createSyncService(
      () => {
        if (active) void refresh();
      },
      () => {
        if (!active) return;
        setBanner((current) => (current.kind === 'syncing' ? { kind: 'idle' } : current));
        setError('Sync interrupted. Retrying shortly.');
      },
      (id) => {
        if (active) setBanner((current) => progressState(current, id));
      },
      (result) => {
        if (active) setBanner((current) => finishedState(current, result));
      },
    );

    manualRetry.current = sync.retry;

    function resetDay() {
      clearTimeout(midnight);
      midnight = setTimeout(resetDay, localDayRange().end - Date.now());
      void refresh();
    }

    function updateNetwork(state: NetInfoState) {
      if (!active || !foreground) return;
      revision++;
      const next = connectivity(state);
      if (network === next) return;
      network = next;
      setBanner((current) => networkState(current, next));
      void sync.setOnline(next === 'online');
    }

    async function checkNetwork(resume: boolean) {
      const request = ++revision;
      try {
        const state = await (resume ? NetInfo.refresh() : NetInfo.fetch());
        if (request === revision) updateNetwork(state);
      } catch {
        // A failed check is inconclusive. Wait for the next native event.
        if (active && request === revision) {
          network = 'checking';
          sync.setOnline(false);
          setBanner((current) => networkState(current, 'checking'));
        }
      }
    }

    afterSave.current = () => {
      void refresh();
      void sync.trigger();
    };
    resetDay();
    void checkNetwork(false);
    const unsubscribe = NetInfo.addEventListener(updateNetwork);
    const subscription = AppState.addEventListener('change', (state) => {
      const resumed = state === 'active';
      if (foreground === resumed) return;
      foreground = resumed;
      revision++;
      if (foreground) {
        resetDay();
        void checkNetwork(true);
      } else {
        network = 'checking';
        sync.setOnline(false);
        setBanner((current) => (current.kind === 'syncing' ? { kind: 'idle' } : current));
        clearTimeout(midnight);
      }
    });

    return () => {
      active = false;
      manualRetry.current = () => {};
      version++;
      afterSave.current = () => {};
      sync.setOnline(false);
      clearTimeout(midnight);
      subscription.remove();
      unsubscribe();
    };
  }, []);

  async function logVisit(input: NewVisitInput) {
    await createVisit(input);
    afterSave.current();
  }

  return {
    today,
    visits,
    pendingCount,
    banner,
    retry: () => manualRetry.current(),
    loading,
    error,
    logVisit,
    refresh: () => afterSave.current(),
  };
}

export const VisitsContext = createContext<ReturnType<typeof useVisitStore> | null>(null);

export function useVisits() {
  const store = useContext(VisitsContext);
  if (!store) throw new Error('Missing visits provider');
  return store;
}
