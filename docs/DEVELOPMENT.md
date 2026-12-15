# Developing the dashboard

This guide collects what you need to work on the app day to day. Deploying is in [`DEPLOY.md`](DEPLOY.md), the
design and architecture in [`PLAN.md`](PLAN.md), the Playwright suites in [`../e2e/README.md`](../e2e/README.md) and
the repository rules in [`../AGENTS.md`](../AGENTS.md).

## Requirements

| Tool | Version | Needed for |
| --- | --- | --- |
| Node | 24 ([`.node-version`](../.node-version)) | Everything |
| Xcode | 27 or later | iOS builds (Simulator and device) |
| CocoaPods | any recent | iOS builds (`expo prebuild` runs `pod install`) |
| Supabase CLI and Docker | as pinned by olvar-gateway | Real data from the gateway's local stack and `npm run test:live` |

## Environment files

Copy [`.env.example`](../.env.example) to `.env.local` (git-ignored). The variables are listed in the README and in
[`DEPLOY.md`](DEPLOY.md#environment-variables). Every `EXPO_PUBLIC_` value is bundled into the web and iOS app, so
never put a secret key (`sb_secret_...`) or a VAPID private key there: `src/env.ts` refuses an `sb_secret_` key at
startup and `scripts/check-web-export.js` fails the export.

Release builds read `.env.production.local` (from
[`.env.production.local.example`](../.env.production.local.example)); see [`DEPLOY.md`](DEPLOY.md).

## Demo data and scenarios

With `EXPO_PUBLIC_DATA_SOURCE=fixtures` the app runs on an in-memory agent with no network. The clock is fixed per
scenario to the design's Mon Dec 8 times, a sent message gets a scripted reply after 1.5 s, and logged care updates
the conversation and the streak. Scenarios:

`default`, `thirsty`, `needs_light`, `too_cold`, `too_warm`, `resting`, `uneasy`, `offline`, `empty`, `not_paired`,
`unread`

| Platform | How to pick one |
| --- | --- |
| Web | `http://localhost:8081/?scenario=thirsty` |
| iOS | Launch argument `-olvarScenario thirsty`, for example `xcrun simctl launch booted app.olvar.dashboard -olvarScenario thirsty`, or the development screen `/scenarios` |

The scenario switch exists only with fixtures, never with Supabase.

## Real data from the gateway

1. In an olvar-gateway checkout, start the local stack and seed the owner (see its README):

   ```bash
   supabase start
   supabase db reset --local
   supabase status -o env
   ```

2. In a separate terminal, run the Edge Functions from the same olvar-gateway checkout and leave them running.

   ```bash
   supabase functions serve
   ```

3. In the dashboard's `.env.local`, set `EXPO_PUBLIC_DATA_SOURCE=supabase` and
   `EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`. Copy the `PUBLISHABLE_KEY` value from step 1 into
   `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. From the dashboard checkout, run `npm run web` and sign in as the seed owner `dev@olvar.local`.
   The password is in the gateway's `supabase/seed.sql`.

Without an Anthropic key the functions answer with the gateway's deterministic texts; without APNs or VAPID
secrets the gateway skips push and the app still shows new messages and in-app banners.

The Settings device list names the climate sensor the firmware reports in `devices.climate_sensor` (`sht31`,
`dht11` or none).

## iOS development build

```bash
npm run ios
```

`expo run:ios` generates `ios/` from `app.json` (Continuous Native Generation; never edit `ios/` by hand), builds a
development build with the dev client and runs it in the Simulator. After adding a library with native code, build
again. Release builds and TestFlight: [`DEPLOY.md`](DEPLOY.md#ios-local-release-build-on-the-mac-mini).

## Generated types from the gateway

[`src/data/database.types.ts`](../src/data/database.types.ts) is generated in olvar-gateway
(`supabase/types/database.types.ts`). Its first line, `GatewayRevision`, names the gateway commit it came from.

```bash
scripts/sync-types.sh <gateway-commit>
scripts/sync-types.sh --check <gateway-commit>
```

The first form rewrites the file from that commit, the second fails when the committed file differs (CI runs it
with the pinned revision). The script reads a local gateway checkout in `GATEWAY_DIR` (default `../olvar-gateway`)
and falls back to GitHub (`GATEWAY_REPO`, default `olvar-gh/olvar-gateway`). Repin whenever the gateway schema
changes.

## Checks

CI runs the checks listed in the README. These run only locally:

| Command | What it checks |
| --- | --- |
| `npm run test:visual` | Visual baselines of the design frames at 1920 and 1512; baselines exist for macOS only |
| `npm run test:visual:update` | Re-records the baselines after an intended UI change |
| `npm run test:live` | Live checks against the gateway's local stack ([`e2e/README.md`](../e2e/README.md#live-checks-e2eweblivespects)) |
| `npx expo-doctor` | Dependency and config issues |
| `node scripts/make-icons.js --check` | The generated PNG icons match `assets/olvar.icon` |
| `npm run ios:archive -- --dry-run` | Xcode and `.env.production.local` before a release build, without building |

`npm run test:e2e` exports the fixtures build itself. To reuse a build you already serve, see
[`e2e/README.md`](../e2e/README.md#commands).

## Project layout

| Path | Contents |
| --- | --- |
| `src/app/` | Expo Router route files only |
| `src/features/` | One folder per feature: conversation, widgets, mood, care, profile, settings, onboarding, notifications, shell, auth, calibration |
| `src/components/` | Presentational components, motion primitives and the SF Symbol icon set |
| `src/data/`, `src/domain/` | Data sources (Supabase and fixtures), query hooks, schema parsing and pure helpers |
| `src/theme/`, `design/` | Colours, type, spacing, layout and motion tokens exported from the design |
| `scripts/` | Web export check, Pages smoke test, type sync, icon generation, iOS release builds |
| `e2e/web/` | Playwright specs and visual baselines |

The folder responsibilities are described in [`PLAN.md`](PLAN.md#33-folders).

## Releases and versions

The version lives in `package.json`, `package-lock.json` and `app.json` (`expo.version`) and must match in all
three, and [`CHANGELOG.md`](../CHANGELOG.md) needs a `## [<version>]` section; `scripts/__tests__/deploy-config.test.ts`
enforces both. The changelog follows Keep a Changelog and the versions follow Semantic Versioning. Deploy the
gateway before a dashboard release that needs a newer backend ([`DEPLOY.md`](DEPLOY.md#order-deploy-the-gateway-first)).

## Repository rules

The full text is in [`AGENTS.md`](../AGENTS.md). In short:

- No em dashes (U+2014) and no middle dots (U+00B7) anywhere in the project, including commit messages and pull
  requests; CI fails on either.
- No comments in code or configuration; `npm run lint` enforces it with the local rule `local/no-comments`
  ([`eslint-rules/no-comments.js`](../eslint-rules/no-comments.js)). Markdown is prose and exempt.
- Use Expo Router for navigation, `npx expo install` for dependencies and no EAS configuration.
- Run lint, typecheck and the tests before a pull request.
