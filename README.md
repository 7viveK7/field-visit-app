# Field visits

Offline-first log for visits made during the day. A visit is written to SQLite on the phone, then uploaded when the network is available.

## Layout

```text
src/
├── domain/visit.ts            Visit model and sync rules
├── data/database.ts           SQLite setup
├── data/visitRepository.ts    Local read and write
├── server/visitApi.ts         Remote upload and download
├── sync/syncService.ts        Push pending visits, then pull
├── navigation/AppNavigator.tsx
└── ui/                        Today list, log form, visit card
```

`__tests__/syncService.test.ts` covers the sync rules with stand-in storage and network.

## Run

```bash
npx expo start
```

Set the API before a sync can succeed:

```bash
EXPO_PUBLIC_API_URL=https://your-api.example
```

The client expects:

- `POST /visits` with a visit JSON body
- `GET /visits` returning a JSON array of visits

Each visit has `id`, `customerName`, `notes`, `visitedAt`, `updatedAt`, and `syncStatus` (`pending` or `synced`).

If the phone is offline, or the server rejects an upload, the visit stays `pending` and the next sync tries again. A downloaded visit does not replace a local visit that is still pending.

## Sync tests

```bash
npx tsx __tests__/syncService.test.ts
```
# field-visit-app
