# Web E2E and visual tests

Playwright runs against the **fixtures** web build (no network, no keys). The config exports the build,
serves it with `e2e/web/serve-spa.mjs` on `WEB_PORT` (default 8099) and runs these projects:

| Project | Viewport | Used for |
|---|---|---|
| `fhd-1920` | 1920x1080, DPR 1 | Agent space journeys, visual baselines |
| `mbp-1512` | 1512x982, DPR 2 (captured at `scale: 'css'`) | Agent space journeys, every mood, session gate, visual baselines |
| `layout-1000`, `layout-2560` | | layout checks: pill row below 1280 px, rail above, column width |
| `web-narrow` | 402x874 | the iPhone frames on the web, the narrow settings deep link |

The fixtures pick their scenario from the URL (`/?scenario=thirsty`) and fix their clock per scenario to the
design's Mon Dec 8 times, so every spec is deterministic.

## Commands

```bash
npm run test:e2e              # everything (exports the fixtures build first)
npm run test:visual           # the visual suite at 1920 and 1512
npm run test:visual:update    # re-record the baselines after an intended UI change
npm run test:live             # live checks against the gateway's local Supabase stack (see below)
```

To reuse a build you already serve, set `PLAYWRIGHT_BASE_URL`:

```bash
EXPO_PUBLIC_DATA_SOURCE=fixtures npx expo export -p web
node e2e/web/serve-spa.mjs dist 8171 &
PLAYWRIGHT_BASE_URL=http://localhost:8171 npm run test:e2e
```

## Specs

| Spec | Journeys |
|---|---|
| `conversation.spec.ts` | Default conversation (header with dot, widgets, today, chips, composer); send, typing indicator and reply with new chips; Shift+Enter; quick replies (send and open panel); thirsty card to Logged with event row, thanks and streak; Remind me at 18:00; unread banner and divider fade; Meet onboarding once per browser and starter chips; not paired and the pairing help |
| `panels.spec.ts` | Mood drawer (readings, 7-day charts, every-minute caption, Escape, Close, URL state, Back); thirsty soil word; offline drawer with last known values and Reconnect sensor; Care drawer; Log care popover with two actions; profile edit renames the plant in the header; keyboard only with focus trap and restore; focus ring |
| `agent-settings.spec.ts` | Two-pane settings with Back to the plant; check-ins and quiet hours persist after reload; From equal to Until refused; notification permission states, per-type switches, Email summary not available; calibration still opens |
| `moods.spec.ts` | Every mood scenario: dot colour, headline and detail, same avatar mark |
| `motion.spec.ts` | No glass, blur or backdrop filter on any web surface, with every panel open and mid-transition; drawer animation with full motion; with `prefers-reduced-motion` drawers appear in place, the flows work and the typing dots stay still |
| `layout.spec.ts` | Pill row or rail by width, centred 752 px column, no sideways scroll |
| `phone.spec.ts` | 402 wide: pinned pill row, composer, no sideways scroll, Mood as a bottom sheet, sending |
| `shell.spec.ts` | Session gate and safe return paths, deep links survive a reload, removed routes do not crash, the service worker is served |
| `dialog-focus.spec.ts`, `settings.spec.ts` | Calibration dialog focus; a narrow cold load of `/settings/devices` |
| `visual.spec.ts` | Baselines (see below) |
| `live.spec.ts` | Live checks (see below) |

## Visual suite (`e2e/web/visual.spec.ts`)

Each Agent space frame is opened on the fixtures with the browser clock fixed to Mon Dec 8 18:20 Seoul and reduced
motion on (no entrance animation mid-flight), then compared with a viewport baseline at the frame size:
`e2e/web/__screenshots__/visual.spec.ts/<Frame>-<project>-<platform>.png`. Frames: A01 Conversation, A03 Mood,
A04 Care, A05 Log care, A06 Thirsty and Offline, A07 Profile, A09 Onboarding and No sensor, A10 Settings, and Sign
in. Baselines exist for macOS only, so run the visual suite locally on a Mac; CI runs every other spec.

## Live checks (`e2e/web/live.spec.ts`)

These run against the local Supabase stack of [olvar-gateway](https://github.com/olvar-gh/olvar-gateway) at the
revision named by `GatewayRevision` in `src/data/database.types.ts`. They use the dashboard's real Supabase data
source, so they exercise the same queries and Edge Function calls as the app.

In the gateway checkout:

```bash
supabase start
supabase db reset --local          # migrations and the seed owner dev@olvar.local
supabase functions serve           # chat, care-log, agent-tick; no ANTHROPIC key, so the fallback texts answer
supabase status -o env             # API_URL, PUBLISHABLE_KEY, SECRET_KEY
```

Then in this repository:

```bash
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_... \
SUPABASE_SECRET_KEY=sb_secret_... \
npm run test:live
```

Set `PLAYWRIGHT_BASE_URL` to any running build to skip the fixtures export; the live checks do not open pages.
They run only in the `fhd-1920` project and check:

- signed-out reads fail; the 24 h query pages past 1,000 rows; offline periods; a new reading reaches Realtime;
- the conversation loads stored and proactive plant messages with parsed kinds;
- sending a message gets a plant reply with at most two quick replies of up to 28 characters;
- logging care through `care-log` writes the `Watered, HH:MM` event row and a `care_thanks` reply, a retry with the
  same idempotency key returns the first result, and the care overview counts and history grow;
- changed check-in settings persist for a new session (restored afterwards);
- `mark_chat_read` clears the unread state and never moves backwards.

Before the reading checks start, the suite reads the last 32 h of `readings` straight from the table. Every whole
minute with no reading within 30 s gets one synthetic reading under a new boot id. It writes **only** when
`SUPABASE_SECRET_KEY` is set **and** `EXPO_PUBLIC_SUPABASE_URL` points at `localhost` or `127.0.0.1`; it never
writes readings to a hosted project. The agent checks write chat, care and settings rows through the owner's
session, so run them against the local stack only.
