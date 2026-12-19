import { useCallback, useState } from 'react';
import * as Crypto from 'expo-crypto';

import { insertVisit, listPendingVisits, listTodayVisits } from '../../data/visitRepository';
import { createVisit, type Visit } from '../../domain/visit';
import { runSync, type SyncResult } from '../../sync/syncService';

type UseVisits = {
  visits: Visit[];
  pendingCount: number;
  loading: boolean;
  syncing: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  sync: () => Promise<SyncResult | null>;
  logVisit: (customerName: string, notes: string) => Promise<void>;
};

export function useVisits(): UseVisits {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [today, pending] = await Promise.all([listTodayVisits(), listPendingVisits()]);
    setVisits(today);
    setPendingCount(pending.length);
    setError(null);
  }, []);

  const sync = useCallback(async () => {
    setSyncing(true);
    try {
      const result = await runSync();
      await refresh();
      return result;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sync visits.');
      return null;
    } finally {
      setSyncing(false);
    }
  }, [refresh]);

  const logVisit = useCallback(
    async (customerName: string, notes: string) => {
      const visit = createVisit({
        id: Crypto.randomUUID(),
        customerName,
        notes,
      });
      await insertVisit(visit);
      await refresh();
      await sync();
    },
    [refresh, sync],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load visits.');
    } finally {
      setLoading(false);
    }
  }, [refresh]);

  return {
    visits,
    pendingCount,
    loading,
    syncing,
    error,
    refresh: load,
    sync,
    logVisit,
  };
}
