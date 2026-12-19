This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules
Build an offline-first field visit app using React Native,
Expo, TypeScript and SQLite.

Exactly two screens: today's visits and log visit.

Use this structure:
src/domain/visit.ts
src/data/database.ts
src/data/visitRepository.ts
src/server/visitApi.ts
src/sync/syncService.ts
src/ui/hooks/useVisits.ts
src/ui/screens/TodayVisitsScreen.tsx
src/ui/screens/LogVisitScreen.tsx
src/ui/components/VisitCard.tsx
src/navigation/AppNavigator.tsx
__tests__/syncService.test.ts

Rules:
- Strict TypeScript, functional components, named exports.
- Small readable functions and meaningful names.
- SQLite is the source of truth.
- Keep SQL, API, sync and UI separate.
- No Redux, ORM, unnecessary abstractions or extra features.
- Use installed Expo-compatible dependencies.
- Avoid any, duplicated logic and excessive comments.
- Implement directly. Do not print full files in chat.
- Report only changed files, checks and blockers.

Inspect the project and configure the required dependencies.