# Notifications

Push notifications, the in-app banner and the unread count of the Agent space (Figma A08 and the A10 notification
frames, motion spec M06 and M13). The push contract is section 9 of `olvar-gateway/contracts/agent.v1.md`:

```json
{"title": "Sparks", "body": "I'm a little thirsty. Water me today?", "plant_id": "...", "message_id": 130,
 "category": "CARE_PROMPT_REMIND", "trigger": "mood_change", "care_kind": "watered", "remind_at": "2026-12-08T09:00:00+00:00"}
```

`payload.ts` parses it (a local notification carries it in `content.data`, a raw APNs push in `trigger.payload`, a
Web Push message as JSON text). Unknown categories count as `MESSAGE`; anything without a message id is ignored.

## What the shell mounts

`NotificationsHost` (one per platform) is mounted once next to the app stack by `AgentShell`. It:

- watches the permission state and registers the device through `registerPush` whenever permission is granted: on
  grant, on every start while granted and, on iOS, when APNs refreshes the token;
- shows the in-app banner (`InAppBanner`): for a push that arrives while the app is in the foreground on iOS (the
  system banner is suppressed), for a push the service worker hands to the focused tab on web, and on both
  platforms for a new unread plant message that is still unread 1.2 s after it arrived (the conversation marks
  messages read at once when the list is at the bottom, so this means the reader is scrolled up or elsewhere).
  There is never more than one banner; a newer message updates its text. Tapping it opens the conversation at the
  unread divider;
- sets the app badge (iOS badge, web `navigator.setAppBadge` where supported) and, on web, the tab title
  (`(2) Olvar`) from the unread count. They clear as soon as `mark_chat_read` succeeds.

## iOS

- Permission is only requested when the person turns on 'Allow notifications' in Settings, Notifications (the
  native alert). Once answered, the switch opens the iOS Settings app.
- Categories, matching the gateway contract (section 9 of `contracts/agent.v1.md`):
  - `CARE_PROMPT_REMIND` (a care card with a reminder slot): `LOG_CARE` ('Log it'), `REMIND` ('Remind me later'),
    `OPEN` ('Open chat').
  - `CARE_PROMPT` (a care card without a reminder slot): `LOG_CARE` and `OPEN`.
  - `MESSAGE`: `OPEN`.
  iOS categories are registered once and shown for every push of that category, including pushes that arrive while
  the app is in the background or not running, so the titles are neutral and carry no time: a push can be about
  watering, misting or moving. The push body says what the card is about; `LOG_CARE` always logs the payload's
  `care_kind`, `REMIND` creates the reminder at the payload's `remind_at`. All actions open the app.
- `REMIND` creates the reminder through `useCreateReminder`, the same call the in-chat card uses, with the
  payload's `message_id`, `care_kind` and `remind_at`. When `remind_at` is missing, unparsable or no longer in the
  future when the person answers, it only opens the conversation at the message. A failure shows the failure text
  in the in-app banner with the error haptic.
- A response opens the conversation (dismissing sheets and pushed pages), runs the action through `logCare`
  (`source: "notification"`, `source_message_id: message_id`) or `createReminder`, plays the success or error
  haptic, and scrolls to the message with `requestScrollToMessage` from `src/features/conversation`. A response
  that launched the app is handled once the plant is loaded, and each response only once.
- Dev builds only: the React Native dev menu has 'Send test notification'. It schedules a local notification in
  5 s with the contract payload of the latest care card (or the latest plant message), so the in-app banner, the
  lock screen actions and the response handling can be tried without a push server.

## Web

- `public/sw.js` is registered at `/sw.js`. It shows a push with `title`, `body`, `tag = plant_id`, or posts it
  to the focused tab instead (which shows the in-app banner). A click focuses an open tab and asks it to open the
  message over a `MessageChannel`; the signed-in app acknowledges on the reply port. Without an acknowledgement
  within 1.5 s (for example a tab on the sign-in screen) the worker navigates that tab to `/?message=<message_id>`,
  or opens a new window there when the tab is not controlled by the worker or no tab is open. A signed-out visitor keeps that parameter through sign in (the
  sign-in `next` path carries `message` and `panel`, never dev controls such as `session` or `scenario`), and the
  app opens the conversation at the message once the router has the parameter, then removes it from the URL.
- Settings, Notifications shows the browser permission state with 'Allow notifications' or, when blocked,
  'Try again' (which reads the state again after the person allowed the site).
- Subscribing needs the VAPID public key in `EXPO_PUBLIC_VAPID_PUBLIC_KEY` (base64url, the same key as the
  gateway's `VAPID_PUBLIC_KEY` secret; see the gateway DEPLOY doc for generating the pair). Without it the
  settings screen says push is not set up for this site and in-app banners still work while Olvar is open.

## Sign out

`useSignOutWithPush` removes this device's subscription with `unregister_push` (waiting at most 3 s) and
unsubscribes the browser before signing out. The Settings account screens use it instead of `useSignOut`.

## Header

`useUnreadHeaderStatus(status)` replaces the header status line with '2 new messages' while messages are unread
(A08 'In-app unread'); `AgentHeader` uses it.
