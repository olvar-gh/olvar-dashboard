Olvar dashboard is one Expo app (Expo Router, React Native) built for iOS and for the web. The web build is a static export hosted on Cloudflare Pages; iOS builds run locally with Xcode. Keep every change working on both platforms.

## Expo has changed: do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt, an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

The project uses npm (`package-lock.json`). All scripts are in `package.json`.

- `npm run lint`: ESLint with the Expo config and the local `no-comments` rule
- `npm run typecheck`: `tsc --noEmit`
- `npm test`: Jest unit and component tests
- `npm run test:e2e`: Playwright against a production web export built with fixture data
- `npm run web`, `npm run ios`: start the web dev server, or build and run the iOS development build
- `npx expo install <package>`: add a package; always use it instead of `npm install <package>`, as it resolves SDK-compatible versions
- `npx expo-doctor`: diagnose dependency and config issues

`npm run lint`, `npm run typecheck` and `npm test` must pass before a task is done. CI runs all three on every pull request, together with the punctuation check, the generated types check, the web export checks and the Playwright suite; the Development section of `README.md` lists every check CI runs. The checks that run only locally are listed in the Checks section of `docs/DEVELOPMENT.md`.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/`: every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building iOS locally

This project does not use EAS (no `eas.json`, no EAS Build, Submit, Update or Workflows). iOS release builds run on the Mac mini with Xcode: `npm run ios:release` installs a Release build on a connected iPhone, and `npm run ios:archive` archives for TestFlight upload from Xcode's Organizer. Both come from `scripts/ios-release.js` and read the Supabase values from the git-ignored `.env.production.local`. See `docs/DEPLOY.md`. Do not add EAS config or cloud build steps.

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand; configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios` locally.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
- No em dashes (U+2014) and no middle dots (U+00B7) anywhere in this project: source, tests, snapshots, docs, UI strings, test names, commit messages and PR text. CI fails on either (`git grep -I`). A middle dot used as a separator becomes a comma and a space (for example 'Peace lily, living room'); never substitute a bullet, a pipe or a spaced hyphen. Use a comma, colon, parentheses, a full stop or a rewritten sentence, never an en dash or a double hyphen.
- No comments in code or configuration. Intent lives in names, types, small functions and tests; a constraint that must hold is enforced by a type, a test, a lint rule or a CI check. Allowed are tool directives, shebangs, one short label line per value in example env files, generator headers, and a short comment about something that cannot be changed (an external API quirk, a platform bug, third-party behaviour). No TODOs or change notes in code; those belong in the commit or PR description. Markdown docs and README files are prose and remain the place for explanations. `npm run lint` enforces the rule for every tracked JS and TS file with the local ESLint rule `local/no-comments` (`eslint-rules/no-comments.js`), which is stricter: it allows only shebangs, `eslint-disable` and `eslint-enable` directives that name a rule, `@ts-expect-error`, triple-slash references and `@jest-environment`. In JS and TS a fact about something outside our control therefore goes into a name, a test or the docs, and no file there carries a generator header. Other files (shell, YAML, HTML, ignore and env example files) are not checked by CI and follow the rule by review.
