This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed: do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt, an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add; resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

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
- No comments in code. Intent lives in names, types, small functions and tests; a constraint that must hold is enforced by a type, a test, a lint rule or a CI check. The only exceptions are tool directives that cannot be expressed another way (for example `eslint-disable-next-line <rule>`, `@ts-expect-error`). A fact about something outside our control (an external API quirk, a platform bug) goes into a name, a test or the docs. No TODOs or change notes in code; those belong in the commit or PR description. Markdown docs and README files are prose and remain the place for explanations. The rule covers every tracked code and configuration file (shell, YAML, HTML, ignore and env example files too; an env example keeps one short label line per value). `npm run lint` enforces it for all JS and TS with the local ESLint rule `local/no-comments` (`eslint-rules/no-comments.js`), which allows only shebangs, `eslint-disable` and `eslint-enable` directives that name a rule, `@ts-expect-error`, triple-slash references and `@jest-environment`.
