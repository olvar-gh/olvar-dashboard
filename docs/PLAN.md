# olvar-dashboard: design document (Agent space, v0.2.0)

This document describes the dashboard as of v0.2.0, the Agent space release. The plant is an agent: its name is
`plants.nickname` ('Sparks' in the design) and the app is one conversation with it, with proactive messages,
floating Mood, Care and Insight widgets, mood states, care logging and a streak, a plant profile, notifications,
onboarding and settings. v0.1.0 had Home, Sensors, Timeline and Chat tabs; those screens are gone.

The design source is the Figma file `ZMGAYBFUZjGsECpL54uEJg` (private): page 'Agent space 1.0.0' (node 255:10257)
for the screens, page 'Components and tokens' (255:10254) for the `Agent/*` components, page 'Agent space motion'
(355:2) for the motion specification and page 'Apple iOS 27 UI kit' (323:7980) for the native system elements.
The values the code uses are exported to [`design/tokens.json`](../design/tokens.json) and
[`design/layout.json`](../design/layout.json).

## 1. Product

| Frame | What it is | iOS | Web |
| --- | --- | --- | --- |
| A01 Conversation (268:2) | The conversation with the plant: chat header (avatar with status dot, name, status line), day separators, plant and user bubbles, system event rows, care cards, quick reply chips, composer | Root screen, custom header, no tab bar | Single page: sticky header, centred 752 px column |
| A02 Floating widgets (269:553) | Mood, Care and Insight widgets | Pills under the header; collapsed cards when the plant needs attention | Right rail from 1280 px wide, pill row from 768 to 1279 px, iPhone layout below |
| A03 Mood widget expanded (273:885) | 'How I feel': mood card, four reading rows with range meters, 7-day charts with the ideal band | Form sheet, large detent | Right-hand drawer |
| A04 Care widget expanded (275:1627) | 'My care': streak, week strip, next and last, coming up, history | Form sheet, large detent | Right-hand drawer |
| A05 Log care (277:2155) | Quick actions with multi-select, When, note | Form sheet, medium detent | Popover above the composer plus button |
| A06 Mood states (278:2570) | Thriving, thirsty, needs light, too cold, too warm, resting, offline (plus uneasy) | Same conversation with mood-specific widgets and messages | Same |
| A07 Profile (279:3566) | One large avatar, status chip, what I watch, personality, care history, plant facts, Edit plant profile | Pushed page, large title | Right-hand drawer |
| A08 Notifications (282:4531) | Lock screen notification and in-app banner | Native notifications, in-app banner in the foreground | Web Push through the service worker, in-tab banner |
| A09 Onboarding and empty states (283:4867) | 'Meet <name>', no messages, no sensor yet | Full screen, then the conversation | Same |
| A10 Settings (281:3931) | Overview, check-ins and quiet hours, notifications, and the v0.1.0 settings | Pushed stack of grouped lists | Two-pane page with 'Back to <name>' |

## 2. Repositories and contract

Olvar is three repositories: olvar-firmware (ESP32 telemetry over MQTT, unchanged by this release), olvar-gateway
(Raspberry Pi bridge plus the hosted Supabase project) and this dashboard.

The single source of truth for everything the dashboard reads and calls is
[`contracts/agent.v1.md`](https://github.com/olvar-gh/olvar-gateway/blob/main/contracts/agent.v1.md) in olvar-gateway,
together with the generated `supabase/types/database.types.ts`. The dashboard pins those types in
[`src/data/database.types.ts`](../src/data/database.types.ts): its first line, `GatewayRevision`, names the gateway
commit. `scripts/sync-types.sh <ref>` rewrites the file from that commit (a local sibling checkout in `GATEWAY_DIR`,
default `../olvar-gateway`, or GitHub) and `scripts/sync-types.sh --check <ref>` fails CI when the committed file
drifts. v0.2.0 pins gateway `b3963e8a8e998b07e30699e9590ff0fddb04fc14`.

What the dashboard uses from the contract:

- Tables, all owner-only through `plants.owner_id`: `chat_messages` with `kind` (`text`, `care_prompt`,
  `care_logged`, `event`), `payload`, `trigger` and the `event` role; `care_events`; `agent_settings` (one row per
  plant); `reminders`; `insights`; `push_subscriptions`; `plants.chat_last_read_id`.
- Views and RPCs: `plant_mood_v` (mood, first-person headline and detail written by the server, `since`,
  `based_on_reading_at`), `care_overview(plant_id)`, `chat_unread_v`, `mark_chat_read` (only moves forward),
  `mark_insight_read`, plus the v0.1.0 `plant_status_v`, readings and rollups.
- Edge Functions with the owner's JWT: `chat` (v0.1.0 request and `{reply}`, plus `reply.payload.suggestions`,
  at most two quick replies) and `care-log` (log care, idempotent by `idempotency_key`, or create a reminder).
  `agent-tick` runs every 5 minutes from pg_cron and writes the proactive messages; the dashboard only reads them.
- Push payload `{title, body, plant_id, message_id, category}` with category `CARE_PROMPT_REMIND`, `CARE_PROMPT` or `MESSAGE`.

The dashboard never holds a secret. It reads with the owner's session and the publishable key; Claude, APNs and
VAPID secrets live in the gateway's Edge Function secrets.

## 3. Architecture

### 3.1 Runtime

One Expo SDK 58 app with Expo Router serves desktop web (static single-page export on Cloudflare Pages) and native
iOS (local Xcode builds, no EAS). TanStack Query holds server state; a `DataSource` interface has two
implementations: Supabase (production) and fixtures (an in-memory, deterministic agent for development, tests and
the design review). Realtime subscriptions on `chat_messages`, `care_events`, `insights`, `readings` and `devices`
invalidate or append to the query cache.

### 3.2 Routes

| Route | iOS | Web |
| --- | --- | --- |
| `/` | Conversation, root of the stack | Single page with the conversation and widgets |
| `/mood`, `/care`, `/log-care`, `/insight`, `/pairing` | Form sheets with grabber | Redirect to `/?panel=<name>` |
| `/profile` | Pushed page with a large title | Redirect to `/?panel=profile` |
| `/settings`, `/settings/{account,password,plant,care-targets,devices,timezone,check-ins,notifications}` | Pushed stack | Two-pane settings page |
| `/calibrate` | Form sheet over Settings | Overlay |
| `/sign-in` | Sign in | Sign in |
| `/chat` | Redirects to `/` | Redirects to `/` |
| `/scenarios`, gallery routes | Development only | Development only |

On web the panels live in the URL (`?panel=mood`), so they deep link, survive a reload and close with browser Back.
Deep links on iOS: `olvar://chat`, `olvar://care`, `olvar://mood`. A notification opens the conversation at its
message (`?message=<id>` on web).

### 3.3 Folders

| Folder | Owns |
| --- | --- |
| `src/app/` | Route files only |
| `src/features/shell/` | Layout around the conversation, panel presentation (sheets, drawers, popover, bottom sheet), focus trap, `usePanel`, `useAgentPlant`, onboarding gate, fixture scenario switch. See its README for the exports each feature provides |
| `src/features/conversation/` | Message list, grouping, day separators, unread divider, care cards, quick replies, composer wiring, follow-latest scrolling, offline and retry handling |
| `src/features/widgets/`, `src/features/mood/` | Mood, Care and Insight widgets; the How I feel panel and its charts |
| `src/features/care/` | My care panel and Log care |
| `src/features/profile/`, `src/features/settings/`, `src/features/calibration/`, `src/features/auth/` | Profile, settings (with v0.1.0 capabilities kept), soil calibration, sign-in |
| `src/features/onboarding/` | Meet onboarding, no sensor yet, pairing help, no plant yet |
| `src/features/notifications/` | Permission, push registration, categories and actions, in-app banners, badge and document title |
| `src/components/agent/` | Presentational Agent components (no data fetching), with `.web.tsx` files where web differs |
| `src/components/motion/`, `src/theme/` | Motion primitives and tokens; colours, type, spacing, radii, layout |
| `src/components/icons/` | Semantic icon names rendered as SF Symbols |
| `src/data/`, `src/domain/` | Data sources, query hooks, schema parsing; pure helpers (mood style, care formatting, relative time, day grouping) |

### 3.4 Fixtures

`EXPO_PUBLIC_DATA_SOURCE=fixtures` runs the app with no network. Scenarios: `default` (thriving, Mon Dec 8 evening),
`thirsty` (with a care card), `needs_light`, `too_cold`, `too_warm`, `resting`, `uneasy`, `offline`, `empty`,
`not_paired`, `unread`. Web: `?scenario=<name>`. iOS: the launch argument `-olvarScenario <name>` or the
development screen `/scenarios`. The fixture clock is fixed per scenario to the design's Mon Dec 8 times. Sending a
message produces a scripted reply with suggestions after 1.5 s; logging care appends the event row, the logged
card and a thank-you and updates the streak; settings persist for the browser session. The switch only exists with
fixtures, never with Supabase.

## 4. Platform rules

- iOS uses Apple iOS 27 native patterns for system elements: Liquid Glass buttons (through `GlassSurface` and
  `expo-glass-effect`), native form sheets with grabber, pushed pages with large titles, grouped lists, toggles,
  the native time picker (`@react-native-community/datetimepicker`) and the native permission alert.
- Web uses flat surfaces with a hairline border and a soft shadow. No Liquid Glass, no blur and no backdrop filter
  anywhere on web, including mid-transition (`src/components/agent/__tests__/platform-rules.test.ts` and the
  Playwright motion spec check it).
- Icons: every semantic name in `src/components/icons` renders the SF Symbol recorded in the Figma frame 300:196 on
  both platforms. iOS draws it natively with `expo-symbols`; web draws the SVG outline exported from that frame.
  `custom.sprout` is an SVG on both. The owner decided to use SF Symbols on web as well because this is a personal
  project.
- The plant avatar has one constant sage background and the same upright mark in every mood; the mood shows only
  as a plain colour dot (30/96 of the avatar, 3 px surface ring) with adjacent text or an accessibility label. The
  avatar appears once per view. Mood dot colours: thriving status/good, thirsty data/water, needs light data/light,
  too cold data/humidity, too warm data/temp, resting brand/olive, uneasy status/warn, offline text/tertiary.
- Theme: light only. Inter in the app UI; SF Pro only inside system-drawn elements.

## 5. Motion

The tokens are in `src/theme/motion.ts` and follow the Figma motion page (M00 to M18).

- Web durations: fast 150 ms (hover, press, small exits, reduced-motion fades), base 200 ms (message enter, event
  row, crossfades, popover enter, exits), moderate 250 ms (banner, card to Logged, scrim, digit roll), slow 300 ms
  (card to drawer, phone-width bottom sheet, dot colour, chart line, onboarding hero). Easing ease.out
  `cubic-bezier(0.22, 1, 0.36, 1)` for entrances and ease.outSoft `cubic-bezier(0.33, 1, 0.68, 1)` for opacity,
  colour and exits. Loops: typing dots 1200 ms, skeleton shimmer 1400 ms.
- iOS uses springs (Reanimated `withSpring`, mass 1): press 816/51.4, snappy 439/35.6, smooth 247/31.4,
  gentle 158/21.6, bouncy 322/25.1 (stiffness/damping). Haptics: selection for chips and check rows, light impact
  for send and pill tap, success for care logged and reminder set, error for a failure.
- Choreography: messages fade in with an 8 px rise, a burst staggers 60 ms; the typing indicator shows after
  300 ms; quick reply chips press to 0.96 and leave with a 4 px drop; the care card morphs to Logged with a
  checkmark draw; the streak digits roll; event rows scale in from 0.96; the unread divider holds 1.5 s after the
  bottom is read, then fades; the in-app banner drops in and leaves after 5 s; the status dot crossfades and the
  header avatar pulses once on a mood change; the rail card grows into the drawer on web (clip-path), the pill
  lifts while the native sheet presents on iOS.
- Reduced motion: movement becomes a 150 ms opacity fade, loops stop, decorative one-shots jump to the end state;
  native sheets and pushes follow the system; haptics stay on.
- Only newly inserted content animates, never the history load or upward paging. Animations run on transform and
  opacity (plus clip-path for the drawer growth) and are interruptible.

## 6. Decisions

Chef and owner decisions that bind this release:

1. SF Symbols on web as well as iOS (owner decision for a personal project; replaces the earlier rule that the web
   bundle carries no SF Symbol outlines).
2. Copy is true to the system: the sensor reports every minute; there is no in-app sensor pairing, so 'Pair sensor'
   and 'How pairing works' explain the real setup (flash olvar-firmware, register the device on the gateway).
3. Push delivery (APNs, Web Push) and Claude calls are configured in the gateway and degrade gracefully: without the
   secrets the server writes deterministic texts and skips push; the dashboard still shows in-app banners. Without
   `EXPO_PUBLIC_VAPID_PUBLIC_KEY` the web settings explain that push is not set up.
4. 'Email summary' is shown as not available yet, never as a working toggle.
5. Native date and time picker: `@react-native-community/datetimepicker` (iOS, with the plant's `timeZoneName`);
   web uses `datetime-local` and `time` inputs. Care's When field and the quiet hours fields stay separate
   components because their value types and rules differ.
6. After Log care closes, the conversation scrolls to the new event row (the conversation observes successful
   `log-care` mutations; the panel only closes). A notification opens the conversation through
   `requestScrollToMessage`.
7. The send button is olive at 40 % opacity and disabled while the composer is empty.
8. No em dashes and no middle dots anywhere in the project, and no comments in code (AGENTS.md); CI enforces the
   characters.

## 7. Testing

- Jest (`npm test`): components, motion, domain helpers, data layer and fixtures, each feature with the fixtures
  source, the full route tree through `renderApp`.
- Playwright on the fixtures web build (`npm run test:e2e`, [`e2e/README.md`](../e2e/README.md)): conversation,
  quick replies, thirsty card, reminder, mood, offline, care and Log care, profile edit, settings persistence,
  onboarding, not paired, unread banner and divider, every mood, keyboard and focus, reduced motion, phone width,
  no glass or blur; visual baselines for the A frames at 1920 and 1512.
- Live checks (`npm run test:live`) against the gateway's local Supabase stack, with the gateway's functions served
  locally and no Anthropic key so the fallback texts answer.
- iOS: a simulator build in fixtures mode with the launch argument for each scenario (`docs/DEPLOY.md`).

## 8. Risks

- Push needs gateway secrets and, on iOS, a signed build with the push entitlement; the Simulator only shows pushes
  sent with `xcrun simctl push`.
- The visual baselines are macOS-only and run locally, not in CI.
- The pinned gateway types must be re-pinned (`scripts/sync-types.sh`) whenever the gateway schema changes.
