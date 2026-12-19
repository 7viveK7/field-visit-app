import {
  getQueue,
  getVisitsDueForSync,
  markVisitFailed,
  markVisitSynced,
} from '../data/visitRepository';
import { uploadVisit } from '../server/visitApi';

const initialDelay = 5000;
const maxDelay = 300000;

export function createSyncService(onChange: () => void, onError: () => void) {
  let online = false;
  let running = false;
  let requested = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function drain() {
    const cutoff = Date.now();
    while (online) {
      const batch = await getVisitsDueForSync(cutoff);
      if (!batch.length) break;
      for (const visit of batch) {
        if (!online) return;
        try {
          await uploadVisit(visit);
        } catch {
          const delay = Math.min(initialDelay * 2 ** visit.retryCount, maxDelay);
          await markVisitFailed(visit.id, Date.now() + delay);
          onChange();
          continue;
        }
        await markVisitSynced(visit.id);
        onChange();
      }
    }
  }

  async function trigger() {
    if (!online) return;
    requested = true;
    if (running) return;
    running = true;
    clearTimeout(timer);
    try {
      do {
        requested = false;
        await drain();
        if (!online) return;
        const queue = await getQueue();
        if (online && !requested && queue?.next != null) {
          timer = setTimeout(trigger, Math.max(0, queue.next - Date.now()));
        }
      } while (online && requested);
    } catch {
      if (online) {
        onError();
        timer = setTimeout(trigger, initialDelay);
      }
    } finally {
      running = false;
    }
  }

  function setOnline(value: boolean) {
    online = value;
    if (!online) clearTimeout(timer);
    else return trigger();
  }

  return { trigger, setOnline };
}
