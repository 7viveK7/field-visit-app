import {
  getFailedVisit,
  getQueue,
  getVisitsDueForSync,
  markVisitFailed,
  markVisitSynced,
} from '../data/visitRepository';
import type { Visit } from '../domain/visit';
import { uploadVisit } from '../server/visitApi';

const initialDelay = 5000;
const maxDelay = 300000;

export function createSyncService(
  onChange: () => void,
  onError: () => void,
  onProgress: (id: string | null) => void,
) {
  let online = false;
  let running = false;
  let scanRequested = false;
  let current: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const retries = new Set<string>();

  async function send(visit: Visit) {
    current = visit.id;
    onProgress(current);
    try {
      try {
        await uploadVisit(visit);
      } catch {
        if (!online) return;
        const delay = Math.min(initialDelay * 2 ** visit.retryCount, maxDelay);
        await markVisitFailed(visit.id, Date.now() + delay);
        return;
      }
      await markVisitSynced(visit.id);
    } finally {
      current = null;
      onProgress(null);
      onChange();
    }
  }

  async function run() {
    if (!online || running) return;
    running = true;
    clearTimeout(timer);
    try {
      while (online) {
        const id = retries.values().next().value;
        if (id !== undefined) {
          const visit = await getFailedVisit(id);
          retries.delete(id);
          if (online && visit) await send(visit);
          continue;
        }

        if (scanRequested) {
          scanRequested = false;
          const batch = await getVisitsDueForSync(Date.now());
          for (const visit of batch) {
            if (!online || retries.size) break;
            await send(visit);
          }
          // Re-read after manual retries so a stale batch cannot replay a visit.
          if (batch.length) scanRequested = true;
          continue;
        }

        const queue = await getQueue();
        if (scanRequested || retries.size) continue;
        if (online && queue?.next != null) {
          timer = setTimeout(trigger, Math.max(0, queue.next - Date.now()));
        }
        break;
      }
    } catch {
      if (online) {
        onError();
        timer = setTimeout(trigger, initialDelay);
      }
    } finally {
      running = false;
    }
  }

  function trigger() {
    scanRequested = true;
    return run();
  }

  function retry(id: string) {
    if (!online || current === id || retries.has(id)) return;
    retries.add(id);
    return run();
  }

  function setOnline(value: boolean) {
    online = value;
    if (online) return trigger();
    retries.clear();
    clearTimeout(timer);
  }

  return { trigger, retry, setOnline };
}
