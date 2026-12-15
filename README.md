<div align="center">

# olvar-dashboard

**Web and iOS app for Olvar, the houseplant you can talk to. See how your plant is doing and chat with it. Built with Expo and Supabase.**

[![CI](https://github.com/olvar-gh/olvar-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/olvar-gh/olvar-dashboard/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)](https://docs.expo.dev/versions/v58.0.0/)
[![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)](https://reactnative.dev/)
[![TypeScript 6.0](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

</div>

Olvar turns a houseplant into someone you can talk to: a sensor in the pot measures soil moisture, light,
temperature and humidity, and the plant tells you in its own words how it feels and what it needs.
This repository is the app: one Expo codebase for desktop web and iOS, built around a single conversation with
your plant.

| Desktop web: the conversation and the Mood drawer | Phone width: a thirsty plant |
| :---: | :---: |
| <img src="docs/readme/conversation-desktop.png" width="520" alt="The conversation with the plant Sparks at desktop width, with the Mood, Care and Insight widgets on the right"><br><img src="docs/readme/mood-drawer.png" width="520" alt="The How I feel drawer with four readings and 7-day charts with the ideal range"> | <img src="docs/readme/phone-thirsty.png" width="310" alt="The phone layout with a thirsty plant asking 'Water me today?' with the buttons I watered you and Remind me at 18:00"> |

## Highlights

- **Talk to your plant.** It answers as itself, with Claude behind the gateway, offers quick replies and writes
  first when something changes: mood changes, check-ins, reminders, a morning summary and a weekly insight.
- **See how it feels at a glance.** Eight moods (thriving, thirsty, needs light, too cold, too warm, resting,
  uneasy, offline) show as a coloured dot; the Mood widget opens the live readings and 7-day charts against the
  ideal range.
- **Keep the care streak going.** Log care with one tap from the plant's card or the composer, and follow your
  streak, the week strip, what is coming up and the full history.
- **Hear from it at the right time.** Push notifications on iOS and the web, in-app banners, check-in frequency
  and quiet hours in Settings.
- **Feels native on both platforms.** iOS gets native sheets, Liquid Glass controls and haptics; the web gets flat
  drawers and full keyboard support. Both show the same SF Symbols and follow one motion specification, with a
  reduced-motion alternative for every animation.
- **Try it without hardware.** Fixtures mode runs the whole app on built-in demo data with eleven scenarios and no
  backend.

## How the pieces fit

```mermaid
flowchart LR
  subgraph home [Home network]
    fw["ESP32 sensor node<br/>olvar-firmware"] -- "MQTT, once a minute" --> gw["Raspberry Pi gateway<br/>olvar-gateway"]
  end
  gw -- "HTTPS" --> sb["Supabase<br/>Postgres and Edge Functions"]
  sb <--> ai["Claude"]
  sb <--> app["Web and iOS app<br/>olvar-dashboard"]
  classDef current stroke-width:4px,font-weight:bold
  class app current
```

| Repository | Role |
| --- | --- |
| [olvar-firmware](https://github.com/olvar-gh/olvar-firmware) | ESP32 sensor node that reads the plant's soil, light, temperature and humidity and publishes them over MQTT |
| [olvar-gateway](https://github.com/olvar-gh/olvar-gateway) | Raspberry Pi bridge into Supabase, plus the backend: schema, moods, care streak and the plant agent's Edge Functions |
| **olvar-dashboard** (this repository) | The app you use: the conversation, widgets, care logging, profile, notifications and settings |

The app never holds a secret. It reads with the owner's session and the publishable key and calls the gateway's
`chat` and `care-log` Edge Functions; the contract is
[`contracts/agent.v1.md`](https://github.com/olvar-gh/olvar-gateway/blob/main/contracts/agent.v1.md).

## Quick start

You need Node 24 (see [`.node-version`](.node-version)). The demo data path needs nothing else.

1. Clone and install:

   ```bash
   git clone https://github.com/olvar-gh/olvar-dashboard.git
   cd olvar-dashboard
   npm ci
   ```

2. Use the demo data (the example file sets `EXPO_PUBLIC_DATA_SOURCE=fixtures`):

   ```bash
   cp .env.example .env.local
   ```

3. Start the web app and open <http://localhost:8081>:

   ```bash
   npm run web
   ```

   To try onboarding, open [the empty scenario](http://localhost:8081/?scenario=empty) first in a fresh private
   browser window. Meet Sparks and choose **Say hello to Sparks** to start a conversation with suggested replies.
   Opening the default conversation first skips onboarding in that browser. Try `/?scenario=thirsty` or
   `/?scenario=offline` to see how the plant responds to changes.

**Real data.** Run [olvar-gateway](https://github.com/olvar-gh/olvar-gateway) (its local Supabase stack works),
set `EXPO_PUBLIC_DATA_SOURCE=supabase` with the project URL and publishable key in `.env.local`, restart, and
sign in with the owner account the gateway created.

**iOS.** `npm run ios` builds a development build and runs it in the iOS Simulator; it needs Xcode 27 or later and
CocoaPods. Release builds for a real iPhone and TestFlight are built locally with Xcode, as
[`docs/DEPLOY.md`](docs/DEPLOY.md#ios-local-release-build-on-the-mac-mini) describes.

> [!WARNING]
> Every `EXPO_PUBLIC_` value is bundled into the web and iOS app. Use only the publishable key
> (`sb_publishable_...`), never a secret key; the app refuses to start with one and CI fails the web export.

## Configuration

Set these in `.env.local` (git-ignored). Changes take effect on the next start or build.

| Variable | Value |
| --- | --- |
| `EXPO_PUBLIC_DATA_SOURCE` | `fixtures` for demo data, `supabase` for real data |
| `EXPO_PUBLIC_SUPABASE_URL` | The Supabase project URL; `http://127.0.0.1:54321` for the gateway's local stack |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key, starting with `sb_publishable_` |
| `EXPO_PUBLIC_VAPID_PUBLIC_KEY` | Optional, web only: the gateway's Web Push public key; empty means in-app banners only |

With `fixtures` the Supabase values are not needed. Release builds read `.env.production.local`
(see [`.env.production.local.example`](.env.production.local.example) and [`docs/DEPLOY.md`](docs/DEPLOY.md)).

## Development

The checks CI runs on every pull request ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)):

```bash
git grep -I -n -e $'\u2014' -e $'\u00b7' -- .
npm ci
npm run lint
npm run typecheck
npm test -- --ci
ref=$(sed -n "s/^export type GatewayRevision = '\(.*\)'$/\1/p" src/data/database.types.ts)
scripts/sync-types.sh --check "$ref"
export EXPO_PUBLIC_DATA_SOURCE=fixtures
npx expo export -p web
node scripts/check-web-export.js dist
scripts/smoke-pages.sh dist
npx playwright install --with-deps chromium
npm run test:e2e -- --grep-invert "matches its baseline"
```

The first line must print nothing. Scenarios, the gateway types pin, the visual and live suites and the checks
that run only locally are in [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md).

## Documentation

| Document | What it covers |
| --- | --- |
| [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) | Local setup, scenarios, real data, generated types, every check, releases |
| [`docs/PLAN.md`](docs/PLAN.md) | Product, routes, architecture, platform rules, motion and decisions |
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Cloudflare Pages, local iOS builds and TestFlight, push notifications, app icon |
| [`e2e/README.md`](e2e/README.md) | Playwright journeys, visual baselines and live checks |
| [`src/features/shell/README.md`](src/features/shell/README.md) | The shell around the conversation and what each feature exports |
| [`src/features/notifications/README.md`](src/features/notifications/README.md) | Permission, push registration, categories and in-app banners |
| [`CHANGELOG.md`](CHANGELOG.md) | Release notes |
| [`AGENTS.md`](AGENTS.md) | Repository rules |

## Project status and contributing

Olvar is a personal project built around one plant, so the app assumes one owner and one plant. Everything you need
to build your own is public in the three repositories: flash the firmware, run the gateway, open this app. Please
build one, open an issue when something does not work for you, and send pull requests.

Repository rules: no comments in code (enforced by lint) and no em dashes or middle dots anywhere (enforced by CI).
Run the checks above before you open a pull request; the full rules are in [`AGENTS.md`](AGENTS.md).

## License

[MIT](LICENSE)
