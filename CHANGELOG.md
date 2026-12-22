# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [0.2.0] - Unreleased

Agent space: the plant becomes an agent you talk to. Needs olvar-gateway v0.2.0 (deploy the gateway first,
`docs/DEPLOY.md`); the generated types are pinned to gateway `b3963e8`.

### Added

- One conversation with the plant replaces the tabs: chat header with the plant avatar and its mood dot, day
  separators, grouped plant bubbles, your bubbles, system event rows ('Watered, 18:05'), care cards ('Water me
  today?' with 'I watered you' and 'Remind me at 18:00'), Logged cards, 'Based on readings from' lines, quick reply
  chips from the plant's last message, an unread divider, a typing indicator, paging upwards and follow-latest
  scrolling, offline and retry handling and the rate limit countdown.
- Proactive messages from the gateway's agent (welcome, mood changes, check-ins, reminders, morning summary,
  weekly insight) with live updates.
- Floating Mood, Care and Insight widgets: pills on iPhone and at phone width, collapsed cards when the plant needs
  attention, a right rail on desktop.
- How I feel: mood card, four reading rows with range meters, 7-day charts with the ideal band and the now point,
  sensor offline state with last known values and reconnect help.
- My care: streak with the week strip, next and last care, coming up (water, mist, fertilise) and the full history;
  Log care with multi-select, a native time picker on iOS, a note and optimistic logging.
- Mood states thriving, thirsty, needs light, too cold, too warm, resting, uneasy and offline, with the server's
  first-person headline and detail and one colour dot per mood on an unchanged avatar.
- Plant profile with Edit plant profile; onboarding ('Meet <name>'), the no-messages state with starter chips and
  the no-sensor state with an honest 'How pairing works'.
- Settings rebuilt to the new design on both platforms: Check-ins and quiet hours, Notifications (permission,
  lock screen and per-type switches, Email summary marked not available) and every v0.1.0 setting.
- Notifications: iOS permission on request, APNs registration, CARE_PROMPT actions, in-app banners in the
  foreground and the app badge; on the web a service worker for Web Push (`EXPO_PUBLIC_VAPID_PUBLIC_KEY`) and
  in-tab banners.
- Motion from the Figma motion specification on iOS (springs, haptics) and web (150 to 300 ms ease-out), with a
  reduced-motion alternative for every animation.
- New app icon from the Icon Composer file `assets/olvar.icon` (white Olvar mark on sage), with the PNG icon,
  favicon and splash mark generated from the same mark by `scripts/make-icons.js`.
- `expo-symbols`, `expo-haptics`, `expo-notifications` and `@react-native-community/datetimepicker`.
- Semantic icon names that render the same SF Symbols on iOS (native) and web (SVG outlines from the design).
- Fixtures: an in-memory agent with the scenarios `default`, `thirsty`, `needs_light`, `too_cold`, `too_warm`,
  `resting`, `uneasy`, `offline`, `empty`, `not_paired` and `unread` (`?scenario=` on the web, `-olvarScenario` on
  iOS), with the clock fixed to the design's Mon Dec 8.
- Playwright suite for the Agent space journeys, new visual baselines at 1920 and 1512, and live checks against the
  gateway's local stack for chat, care-log, settings and unread state.
- CI checks the pinned gateway types and runs the Playwright suite; the export check also requires the service
  worker and rejects private keys.

### Changed

- Web drawers, the Log care popover and phone-width bottom sheets keep their state in the URL (`?panel=`).
- The Supabase types are regenerated from the gateway's agent schema.

### Fixed

- After a slow web profile save, keyboard focus lands on the profile heading on success. On failure, the panel
  scrolls Save into view and returns focus to it.
- Production builds show the not-found page for the development screens (`/gallery`, `/agent-gallery`,
  `/scenarios`) and the route sitemap (`/_sitemap`), a screen that fails to render shows 'Something went wrong' with
  Try again instead of a blank page, and `public/index.html` no longer has the invalid `httpEquiv` meta tag.

### Removed

- The Home, Sensors, Timeline and Chat tabs and their routes (`/sensors`, `/timeline`; `/chat` redirects to the
  conversation).

## [0.1.0] - 2026-11-20

First public release. One Expo app (SDK 58, Expo Router) for desktop web and native iOS, reading the
data of [olvar-gateway](https://github.com/olvar-gh/olvar-gateway) from a hosted Supabase project.

### Added

- Email and password sign-in for the single plant owner (Supabase Auth).
- Home: plant status and summary from `plant_status_v`, live soil moisture, light, temperature and
  humidity cards, today's 24 h track and the latest plant reply.
- Sensors: 24 h, 7 d and 30 d charts with min, average and max per metric, hardware footers and an
  offline state.
- Timeline: week view with daily extremes, offline periods, calibration events and a week summary.
- Chat with your plant through the gateway's `chat` Edge Function (Claude), with reading context,
  rate-limit countdown and Retry for unanswered questions while offline.
- Soil calibration wizard (dry and wet raw values) for the capacitive probe on GPIO34.
- Settings: plant profile, care targets (preset or custom ranges), devices and calibration, account,
  password and time zone.
- Devices list that names the climate sensor from `devices.climate_sensor`: "SHT31 + GY-302",
  "DHT11 + GY-302", or a neutral "Climate sensor + GY-302" when it is unknown.
- Realtime updates for readings, device status and chat, with timers so a silent gateway still turns
  the app offline after 180 s.
- Fixtures data source with demo scenarios (normal, offline, failed reads, uncalibrated), used by
  the tests and by Cloudflare Pages preview builds.
- Web deploy on Cloudflare Pages with an export check (`scripts/check-web-export.js`), and local iOS
  Release and TestFlight archive builds with Xcode (`npm run ios:release`, `npm run ios:archive`).
- CI on GitHub Actions: em dash check, lint, typecheck, Jest, web export check and a Pages smoke test.
- Playwright web E2E and full-page visual tests (run locally on macOS).

[0.1.0]: https://github.com/olvar-gh/olvar-dashboard/commits/v0.1.0
