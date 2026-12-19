import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { createVisit, getQueue, getTodayVisits } from '../../data/visitRepository';
import { localDayRange, type NewVisitInput, type Visit } from '../../domain/visit';
import { createSyncService } from '../../sync/syncService';

export function useVisitStore() {
  const [today, setToday] = useState(new Date());
  const [visits, setVisits] = useState<Visit[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [online, setOnline] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const manualRetry = useRef<(id: string) => void>(() => {});
  const afterSave = useRef(() => {});

  useEffect(() => {
    let active = true;
    let foreground = AppState.currentState !== 'background';
    let connected = false;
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
      () => setError('Sync interrupted. Retrying shortly.'),
      (id) => {
        if (active) setSyncingId(id);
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
      const available = state.isConnected === true && state.isInternetReachable !== false;
      setOnline(available);
      if (connected === available) return;
      connected = available;
      sync.setOnline(connected);
    }

    afterSave.current = () => {
      void refresh();
      void sync.trigger();
    };
    resetDay();
    const unsubscribe = NetInfo.addEventListener(updateNetwork);
    const subscription = AppState.addEventListener('change', (state) => {
      foreground = state === 'active';
      connected = false;
      if (foreground) {
        resetDay();
        NetInfo.refresh()
          .then(updateNetwork)
          .catch(() => {
            if (active && foreground && !connected) setOnline(false);
          });
      } else {
        sync.setOnline(false);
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
    syncingId,
    retry: (id: string) => manualRetry.current(id),
    online,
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
