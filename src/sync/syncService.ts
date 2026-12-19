import {
  getQueue,
  getVisitsDueForSync,
  makeFailuresDue,
  markVisitFailed,
  markVisitSynced,
} from '../data/visitRepository';
import type { Visit } from '../domain/visit';
import { uploadVisit } from '../server/visitApi';

const initialDelay = 5000;
const maxDelay = 300000;

export type SyncResult = {
  total: number;
  succeeded: number;
  failed: number;
  remaining: number;
};

export function createSyncService(
  onChange: () => void,
  onError: () => void,
  onProgress: (id: string | null) => void,
  onFinish: (result: SyncResult) => void,
) {
  let online = false;
  let running = false;
  let requested = false;
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function send(visit: Visit, session: number) {
    onProgress(visit.id);
    try {
      await uploadVisit(visit);
    } catch {
      if (session !== generation) return;
      const delay = Math.min(initialDelay * 2 ** visit.retryCount, maxDelay);
      await markVisitFailed(visit.id, Date.now() + delay);
      return 'failed';
    }
    // Acknowledged uploads stay synced even if connectivity changed during the POST.
    await markVisitSynced(visit.id);
    return 'succeeded';
  }

  async function run(manual: boolean) {
    if (!online || running) return;
    running = true;
    clearTimeout(timer);
    const session = generation;
    const result: SyncResult = { total: 0, succeeded: 0, failed: 0, remaining: 0 };
    try {
      if (manual) await makeFailuresDue();
      // Freeze eligibility so a slow batch cannot retry its own failures.
      const cutoff = Date.now();
      while (session === generation) {
        requested = false;
        const batch = await getVisitsDueForSync(cutoff);
        for (const visit of batch) {
          if (session !== generation) return;
          const outcome = await send(visit, session);
          if (outcome) {
            result.total++;
            result[outcome]++;
            onChange();
          }
          if (session !== generation) return;
          onProgress(null);
        }
        if (batch.length || requested) continue;
        const queue = await getQueue();
        if (session !== generation) return;
        if (requested) continue;
        result.remaining = queue?.count ?? 0;
        if (queue?.next != null) {
          timer = setTimeout(trigger, Math.max(0, queue.next - Date.now()));
        }
        onFinish(result);
        return result;
      }
    } catch {
      if (session === generation) {
        onProgress(null);
        onError();
        timer = setTimeout(trigger, initialDelay);
      }
    } finally {
      running = false;
      if (online && requested) void trigger();
    }
  }

  function trigger() {
    if (running && online) requested = true;
    return run(false);
  }

  function setOnline(value: boolean) {
    online = value;
    if (online) return trigger();
    generation++;
    requested = false;
    clearTimeout(timer);
  }

  return { trigger, retry: () => run(true), setOnline };
}
