import type { Visit } from '../domain/visit';

const timeoutMs = 10_000;

export async function uploadVisit({ id, shopName, outcome, note, createdAt }: Visit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch('https://jsonplaceholder.typicode.com/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitId: id, shopName, outcome, note, createdAt }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Visit upload failed (HTTP ${response.status})`);
  } finally {
    clearTimeout(timeout);
  }
}
