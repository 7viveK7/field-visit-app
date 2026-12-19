# Field Visits

A two-screen iOS and Android app for logging shop visits with intermittent connectivity.

## Run

Install Node.js 24 LTS and npm. Use an SDK 58 compatible Expo Go device, iOS simulator or Android emulator.

```sh
npm ci && npm start
```

Scan the QR code or press **i** or **a** in Metro. For airplane-mode testing, load the app first. Use a standalone build for cold starts without Metro.

## Design

Expo Router provides a native stack. The root layout mounts App.tsx, where a shared hook connects both screens to the SQLite repository and a React-independent sync service. Strict TypeScript models define visit fields and outcomes.

A single SQLite insert saves the UUID, visit and pending state before navigation. WAL supports concurrent reads. Today's list uses local midnight boundaries. Older entries without outcomes display “Not recorded”. The pending count includes failed and outstanding visits across all dates.

NetInfo drives sync at startup and reconnect. Saving, foregrounding and retry deadlines also trigger it. A single worker uploads sequentially in batches of 20. Failures persist with exponential backoff from five seconds to five minutes. A separate mock SQLite database acknowledges each UUID once, so replay after an interruption is safe.

## Verify

```sh
npm run typecheck
npm run lint
npm test
npx expo install --check
npx expo export --platform android --platform ios
```

1. Enable airplane mode. Check that blank names and missing outcomes prevent saving. Enter a visit and tap Save twice. Confirm one pending card.
2. Restart offline. Confirm the visit remains. Reconnect and check that it becomes synced.
3. Start with `EXPO_PUBLIC_FAIL_SYNC=1 npm start` and reload. Save online and check for “Failed — will retry”. Restart without the flag and reload. Confirm recovery after the stored deadline.
4. Cross local midnight with a pending visit. Verify the list resets and reconnecting clears the pending count.

## Scope

Receipts simulate acknowledgement on this device only. There is no remote backup. Uninstalling removes local data. Sync runs while the app is active. A future improvement is OS-managed background synchronization.

Codex assisted with implementation, migration, tests and verification.
