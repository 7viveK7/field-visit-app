# Field Visits

A two-screen iOS and Android app for logging shop visits with intermittent connectivity.

**Use synthetic test data only.** The app automatically sends unsynced visits from all dates to a public service. Use a test installation without real shop or customer data.

## Run

```sh
npm i
```

Choose one platform below. Both scripts run `expo prebuild --clean` before building and launching the app locally. **Back up manual changes in the selected platform's native folder first.** Expo deletes and regenerates that folder.

### Android

Set up Android Studio, the Android SDK and a JDK. Start an emulator or connect a device with USB debugging enabled.

```sh
npm run build:android
```

### iOS

On macOS, install Xcode and CocoaPods. Open an iOS simulator.

```sh
npm ci && npm start
npm run build:ios
```

Install Node.js 24 LTS and npm. Use an SDK 58 compatible Expo Go device, iOS simulator or Android emulator.

```sh
npm ci && npm start
```

Scan the QR code or press **i** or **a** in Metro. For airplane-mode testing, load the app first. Use a standalone build for cold starts without Metro.

## Design

Expo Router provides a native stack. The root layout mounts App.tsx, where a shared hook connects both screens to the SQLite repository and a React-independent sync service. Strict TypeScript models define visit fields and outcomes.

A single SQLite insert saves the UUID, visit and pending state before navigation. WAL supports concurrent reads. Today's list uses local midnight boundaries. Older entries without outcomes display “Not recorded”. The pending count includes failed and outstanding visits across all dates.

NetInfo drives sync at startup and reconnect. Saving, foregrounding and retry deadlines also trigger it. A single worker uploads sequentially in batches of 20. Failures persist with exponential backoff from five seconds to five minutes. The shared banner reports sync results. Retry bypasses the delay for remaining unsynced visits. The in-memory spinner tracks the active request.

The app sends only visitId, shopName, outcome, note and createdAt to `POST https://jsonplaceholder.typicode.com/posts` with a 10-second timeout. A 2xx response marks the local UUID synced. The list always comes from SQLite. JSONPlaceholder simulates success without permanent storage or server-side idempotency. The app serializes uploads and skips synced rows, but an interrupted acknowledgement can lead to a repeat POST.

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
3. Use a test proxy to return HTTP 503 while connected. Check for Not synced on the card and Retry in the banner. Restore successful responses and tap Retry, or wait for automatic retry.
4. Cross local midnight with a pending visit. Verify the list resets and reconnecting clears the pending count.

## Scope

There is no remote backup. Uninstalling removes local data. Sync runs while the app is active. A future improvement is OS-managed background synchronization.

Codex assisted with implementation, migration, tests and verification.
