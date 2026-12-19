import { openDatabaseAsync } from 'expo-sqlite';
import type { Visit } from '../domain/visit';

async function openServer() {
  const db = await openDatabaseAsync('mock-server.db');
  try {
    await db.execAsync('CREATE TABLE IF NOT EXISTS receipts (id TEXT PRIMARY KEY NOT NULL)');
    return db;
  } catch (error) {
    await db.closeAsync();
    throw error;
  }
}

let server: ReturnType<typeof openServer> | undefined;

export async function uploadVisit(visit: Visit) {
  await new Promise<void>((resolve) => setTimeout(resolve, 500));
  if (process.env.EXPO_PUBLIC_FAIL_SYNC === '1') throw new Error('Simulated failure');
  server ??= openServer().catch((error) => {
    server = undefined;
    throw error;
  });
  const db = await server;
  await db.runAsync('INSERT INTO receipts (id) VALUES (?) ON CONFLICT(id) DO NOTHING', visit.id);
}
