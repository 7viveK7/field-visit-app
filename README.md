# Field Visits

Log shop visits offline and review today’s activity on Android and iOS. Built with React Native, Expo and TypeScript. Visits save immediately to SQLite and sync automatically when internet access returns.

> **Use synthetic data only.** The app sends unsynced visits to [JSONPlaceholder](https://jsonplaceholder.typicode.com/), a public test API. It simulates successful uploads without permanent storage or duplicate protection.

## Quick start

Install Node.js 24 LTS and npm, then run the following from the project root.

```sh
npm i
npm start
```

Scan the QR code with Expo Go (SDK 58), or press **a** for Android or **i** for iOS.

## Local builds

Both commands run `expo prebuild --clean`. Back up manual native changes first. Expo replaces the selected platform’s folder.

| Platform | Requirements | Build and run |
| --- | --- | --- |
| Android | Android Studio, SDK, JDK and an emulator or device | `npm run build:android` |
| iOS | macOS, Xcode, CocoaPods and an iOS simulator | `npm run build:ios` |

## Testing

```sh
npm test
npm run typecheck
npm run lint
```

## Quick Links

- **Live EAS Build (Android APK):** [Download & View Build on Expo](https://expo.dev/accounts/visify/projects/field-visits/builds/6d3f479e-c733-4b37-86b1-b37b45b1a6a4)
- **Demo Video & Screenshots:** Located in the [`demo.mp4`](https://drive.google.com/file/d/1seb3zXcp4-72ZYnNNJG9cWf46Un1CKzw/view?usp=sharing) folder of this repository.
---
**Offline check** — Open the app, enable airplane mode and log a visit. Confirm **Not synced**, then reconnect and watch it change to **Synced**.

## Project structure

```text
src/
├── app/          Expo Router routes
├── navigation/   Screen stack
├── ui/           Screens, components and hooks
├── domain/       Visit types and local date boundaries
├── data/         SQLite storage and queries
├── sync/         Upload queue and retries
└── server/       HTTP client
```

SQLite is the source of truth. NetInfo triggers sequential uploads across all dates. Failed visits retry after 5 seconds, doubling up to 5 minutes. **Retry** skips the wait for unsynced visits.

Sync runs while the app is active. OS-managed background sync is a future improvement.

Codex assisted with implementation, testing and verification.
