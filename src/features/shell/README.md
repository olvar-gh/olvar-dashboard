# Agent space shell

The app shell of Agent space 1.0 (Figma page 'Agent space 1.0.0', 255:10257). After sign-in the app opens one
conversation with the plant; every other surface is presented over it (iOS) or beside it (web). This folder owns
the routes, the layout around the conversation, panel presentation (sheets, drawers, popover), the fixtures
scenario switch, onboarding gating and deep links. The feature folders own what is inside each surface.

## Routes

| Route | iOS | Web |
| --- | --- | --- |
| `/` | Conversation (root of the stack, custom chat header, floating widget pills, no tab bar) | Single page: sticky header with divider, centred conversation column, widget rail on the right from 1280 px, pills row from 768 to 1279 px, iPhone layout below 768 px with the pill row pinned under the header |
| `/mood`, `/care` | Form sheet with grabber, large detent | Redirects to `/?panel=mood` or `/?panel=care` (right-hand drawer, bottom sheet at phone width) |
| `/log-care`, `/insight`, `/pairing` | Form sheet with grabber, medium detent (can grow to large) | Redirects to `/?panel=...`; Log care is a popover above the composer plus button, the others are drawers |
| `/profile` | Pushed page, native large title (plant name), Liquid Glass back button | Redirects to `/?panel=profile` (drawer) |
| `/chat` | Redirects to `/` | Redirects to `/` |
| `/settings/*` | Pushed stack with large titles: index, account, password, plant, care-targets, devices, timezone, check-ins, notifications | Two-pane settings page (SettingsFrame) with 'Back to <plant name>' |
| `/calibrate` | Form sheet over Settings | Overlay over the page |
| `/scenarios` | Dev only: fixture scenario list | Same |

Deep links: `olvar://chat`, `olvar://care`, `olvar://mood` map to `/chat`, `/care`, `/mood` (the `olvar` scheme is in
app.json). The panel routes keep the conversation mounted underneath (`unstable_settings.anchor = 'index'`).

The panel names, their iOS detents and their web presentation live in `panels.ts`; the screens per panel in
`panelRegistry.ts`.

## What each feature exports

The shell imports exactly these names. They exist today as minimal stubs so the app compiles and navigates; each
feature task replaces its stub and keeps the name and props.

| Folder (task) | Export | Props | Used by |
| --- | --- | --- | --- |
| `src/features/conversation` (12) | `ConversationScreen` | `{ layout: 'phone' \| 'desktop'; topInset: number; setup?: ReactNode }` | `/` on both platforms |
| `src/features/widgets` (13) | `WidgetPills` | `{ style?: StyleProp<ViewStyle> }` | iPhone, phone web and 768 to 1279 px web |
| `src/features/widgets` (13) | `WidgetRail` | `{ width: number }` (360 at 1920, 340 at 1512) | Web from 1280 px |
| `src/features/widgets` (13) | `InsightPanel` | `PanelProps` (param `insight`: the insight id) | `insight` panel |
| `src/features/mood` (13) | `MoodPanel` | `PanelProps` | `mood` panel |
| `src/features/care` (14) | `CarePanel`, `LogCarePanel` | `PanelProps` | `care` and `log-care` panels |
| `src/features/profile` (15) | `ProfilePanel` | `PanelProps` (`presentation: 'page'` on iOS) | `profile` panel |
| `src/features/settings` (15) | `CheckInsScreen`, `NotificationsScreen` (plus the v0.1.0 screens) | none | `/settings/check-ins`, `/settings/notifications` |
| `src/features/onboarding` (16) | `OnboardingScreen` | `{ name: string; onStart: () => void; onSkip: () => void }` | `/` while the gate says `onboarding` |
| `src/features/onboarding` (16) | `NoSensorState` | none (opens the `pairing` panel itself) | `ConversationScreen.setup` (shown in place of the empty state and above any history) when the plant has no device |
| `src/features/onboarding` (16) | `PairingHelpPanel` | `PanelProps` | `pairing` panel |
| `src/features/onboarding` (16) | `NoPlantScreen` | none | Every route while the gateway setup has not created the plant |
| `src/features/notifications` (17) | `NotificationsHost` | none, renders the in-app banner layer and wires listeners | Mounted once next to the app stack on both platforms |

`PanelProps` is `{ onClose: () => void; params: Readonly<Record<string, string>>; presentation: PanelPresentation }`
where `presentation` is `'sheet'` or `'page'` on iOS and `'drawer'`, `'popover'` or `'bottom-sheet'` on web.

Panels render their own header through `PanelLayout` from this folder:
`<PanelLayout title subtitle onClose presentation testID>{body}</PanelLayout>`. It draws the title (focused when a
web drawer opens), the subtitle and the close button (Liquid Glass on iOS, flat on web), and scrolls the body.
Feature tests find a panel by its `testID` (`mood-panel`, `care-panel`, `log-care-panel`, `insight-panel`,
`profile-panel`, `pairing-panel`) and the close button by `<testID>-close`.

On iOS the shell floats the chat header and `WidgetPills` over the conversation and passes their measured height
as `topInset`; the conversation draws the top and bottom fades. On web the header is a sticky bar and `topInset` is
0.

## Hooks and helpers for the features

Import from `@/features/shell`:

- `usePanel()` returns `{ current, params, open(panel, { params, anchor }), close() }`. iOS: routes (`/mood`, ...),
  opening a sheet from a sheet replaces it. Web: `?panel=` in the URL (a browser history entry is added, so Back
  closes the drawer), a second panel swaps in place. Pass `anchor: anchorOf(node)` with the composer plus button
  so the Log care popover sits above it; without an anchor it sits above the composer of the 1512 frame.
- `useAgentPlant()` returns `{ plant, name, mood, moodKey, status, paired, isLoading }`. `name` is
  `plants.nickname` (falls back to 'your plant'), `status` is the server mood headline or 'No sensor yet',
  `paired` is false when the plant has no device.
- `AgentHeader`, `BackToPlantButton`, `PanelLayout`, `anchorOf`, `useOnboardingGate`.

## Code moved from v0.1.0

The Home, Sensors, Timeline and Chat tabs are gone. The v0.1.0 chat helpers now live in
`src/features/conversation` (send, retry, rate limit and offline handling, paging upwards, follow-latest
scrolling); the sensor chart model and `SensorChart` live in `src/components/charts/sensor/` and back the Mood
charts.

## Scrolling the conversation to a message

`requestScrollToMessage(messageId)` from `src/features/conversation` asks the conversation to show that message
(loading older pages when needed). Notifications use it when a push is opened. Such an external open always refetches
the latest history first, even when the message is already cached, and care card actions stay busy until that refetch
settles, so a card answered elsewhere never offers its action twice. After Log care closes, the conversation itself
scrolls to the new event row with `{ refresh: false }`: it watches successful `log-care` mutations, so the care panel
only closes and never scrolls.

An explicit request owns the scroll position from the moment it arrives until the reader scrolls (wheel, touch,
keyboard or a drag on iOS): no follow-latest path scrolls meanwhile (not the first jump to the end, not a page or
content size change, not a new message). When the message lands at the real end of the list (within the 24 px
at-end threshold) following resumes at once; otherwise the list reports "not at the end" from the real offset, so the
unread hold does not mark messages read while the reader looks at the target.

A message that is not loaded is resolved in a bounded number of steps, without relying on Realtime: a message newer
than the newest loaded row, or one missing from the loaded range, refetches the latest page first; an older one loads
older pages. When it still cannot be found (a wrong or deleted id), when no older pages remain, after at most 8 page
loads, or when a loaded message never lays out, the request releases the scroll position and jumps to the latest
message.

## Fixture scenarios

With `EXPO_PUBLIC_DATA_SOURCE=fixtures` only (never with Supabase):

- Web: `?scenario=thirsty` (any of `default`, `thirsty`, `needs_light`, `too_cold`, `too_warm`, `resting`, `uneasy`,
  `offline`, `empty`, `not_paired`, `unread`). Panel deep links keep the parameter. Two web test controls shape
  the history reads: `?historyDelay=550` delays every page read by that many milliseconds, and `?withhold=1` leaves
  the newest row out of the first latest page, as a missed Realtime event would.
- iOS: launch argument `-olvarScenario thirsty`, for example
  `xcrun simctl launch booted app.olvar.dashboard -olvarScenario thirsty`, or open `/scenarios`
  (`olvar://scenarios`) and pick one. The choice is kept in the app's user defaults.

Switching remounts the data layer with a fresh fixture source and clock.

## Onboarding gate

`useOnboardingGate()` shows 'Meet <name>' once per account and device: only while the conversation has no messages
and the plant has a sensor (without one, the no-sensor state is the first screen). 'Say hello' and 'Not now' both
mark it seen (`olvar.onboarding.seen.<user id>` in the expo-sqlite key-value store on iOS, localStorage on web).

## Motion

Web panels follow the motion spec M11 and M12 (`overlayMotion.ts`): drawer translateX 24 to 0 with a fade over
300 ms ease.out, out over 200 ms ease.outSoft; scrim 0 to 24 % over 250 ms; content fades in with an 8 px rise
after 100 ms; Log care popover scale 0.96 and y 4 from the bottom left over 200 ms, out over 150 ms; phone-width
bottom sheet 300 ms in, 200 ms out. With reduced motion every one of them is a 150 ms fade without movement. iOS
sheets and pushes use the system transitions. Opened from a rail card or pill, the drawer grows from the card's
rectangle with a clip-path (`src/features/widgets/useWidgetTransition.web.ts`); without a source it uses the spec's
fallback entrance.

Web panels trap focus, close on Escape, the close button, the scrim (or a click outside the popover) and browser
Back, focus the panel title on open and return focus to the control that opened them.

The overlay handles Escape and Tab in the capture phase, because React Native Web text inputs stop keydown from
bubbling. Only the topmost panel layer reacts, keys from a nested modal outside the panel are left alone, and Escape
is ignored while an input method composition is active. Any scroller inside an open panel that overflows becomes a
keyboard scroll region (`tabindex="0"`, `role="region"`, named by the panel title, with the 2 px sage focus ring
inset): it is part of the focus trap cycle and the browser's own arrow, Page, Home and End keys scroll it. A body
that fits is not a tab stop. This lives in `scrollRegions.ts` and `useScrollRegions.ts`, so a panel never adds it
itself. `e2e/web/panel-keyboard.spec.ts` sweeps every panel in `panelNames` and the in-app banner at 402 and 1512.

The in-app banner is not a panel, but the same sweep covers it: its auto-dismiss timer pauses while the pointer is
over it or focus is inside it (each reason tracked on its own), Escape on the focused banner dismisses it, and focus
goes back to the control that was focused before the banner, as it does after Enter opens the conversation.
