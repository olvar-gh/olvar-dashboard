# olvar-dashboard

The Olvar plant dashboard: one Expo app (SDK 58, Expo Router) that serves desktop web and native iOS.
Since v0.2.0 (Agent space) your plant is an agent: the app is one conversation with it. The plant messages
you when something changes, and floating Mood, Care and Insight widgets open its readings and 7-day charts,
your care streak and history, and weekly insights. You log care from the chat or with one tap, and the app
has onboarding, a plant profile, notifications and settings (check-ins, quiet hours, care targets, devices and
soil calibration). Data, the plant's replies and its proactive messages come from
[olvar-gateway](https://github.com/olvar-gh/olvar-gateway) (Supabase and its Edge Functions).

## How it fits together

Olvar is three repositories:

| Part | Repository | What it is |
| --- | --- | --- |
| Sensor node | [olvar-firmware](https://github.com/olvar-gh/olvar-firmware) | ESP32-WROOM-32D: SHT31 temperature and humidity on I²C 0x44 (or a DHT11 on GPIO4 when no SHT31 answers), GY-302 (BH1750) light on I²C 0x23, capacitive soil probe on GPIO34. Publishes telemetry over MQTT every minute. |
| Gateway | [olvar-gateway](https://github.com/olvar-gh/olvar-gateway) | Raspberry Pi 3B running Mosquitto and a bridge into a hosted Supabase project (Postgres, Auth, Realtime). Owns the agent: mood and care logic in SQL, the `chat` and `care-log` Edge Functions that answer as the plant with Claude (deterministic texts without a key), and `agent-tick`, which writes proactive messages every 5 minutes and sends pushes (APNs, Web Push). The shared contract is `contracts/agent.v1.md`. |
| Dashboard | this repo | Reads Supabase with the owner's session and the publishable key, and calls the `chat` and `care-log` functions. Web is hosted on Cloudflare Pages; iOS is built locally with Xcode (no EAS). |

The Settings device list names the climate sensor the firmware reports (`devices.climate_sensor`: `sht31`, `dht11`, or NULL).

## Getting started

You need Node 24 (`.node-version`). Without a backend, the app runs on built-in demo data:

```bash
npm ci
cp .env.example .env.local   # EXPO_PUBLIC_DATA_SOURCE=fixtures: demo data, no Supabase needed
npm run web
```

Never put a secret (`sb_secret_...`) key in an env file: every `EXPO_PUBLIC_` value is bundled into the web and iOS
app. `.env.local` is git-ignored.

With fixtures, every state of the design can be opened with a scenario: `http://localhost:8081/?scenario=thirsty`
on the web (also `needs_light`, `too_cold`, `too_warm`, `resting`, `uneasy`, `offline`, `empty`, `not_paired`,
`unread`), or the launch argument `-olvarScenario thirsty` on iOS
(`xcrun simctl launch booted app.olvar.dashboard -olvarScenario thirsty`).

For real data, set `EXPO_PUBLIC_DATA_SOURCE=supabase` plus the project URL and the publishable key
from the gateway setup in `.env.local`, and sign in with the owner account the gateway created.
`npm run ios` builds and runs a development build in the iOS Simulator; it needs Xcode 27 or later
and CocoaPods.

- Design and architecture: [`docs/PLAN.md`](docs/PLAN.md)
- Deploying web and iOS: [`docs/DEPLOY.md`](docs/DEPLOY.md)
- Web E2E and visual tests: [`e2e/README.md`](e2e/README.md)
- Changes: [`CHANGELOG.md`](CHANGELOG.md)

The screens and the motion specification were designed in a private Figma file. Node IDs in
`docs/PLAN.md` point into it; the colour, layout and motion values the code uses are exported to
[`design/`](design) and `src/theme/`.

## Contributing

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run test:e2e` before opening a pull
request. Project rules are in [`AGENTS.md`](AGENTS.md); among them, no em dashes or middle dots anywhere
in the project and no comments in code.

## License

[MIT](LICENSE)
