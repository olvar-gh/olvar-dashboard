# Agent components and motion

Presentational building blocks for the Agent space (Figma page 'Components and tokens', section
260:72) and the motion spec (page 'Agent space motion', 355:2). Everything takes plain props and
calls back; nothing here fetches data. Review every component and state at `/agent-gallery`.

## Tokens (`@/theme`)

- `moodColors[mood]`: the status dot colour per mood (uneasy uses status/warn, no_data the offline grey).
- `agentRadius`, `spacing` (8, 12, 16, 24), `elevation` with `boxShadow()`, `agentLayout` (iPhone 402,
  Desktop 1512 and 1920 frame measurements).
- `motion.*`: durations, easings, springs, delays, distances and scales, mirrored in
  `design/tokens.json` ("motion").

## Motion (`@/components/motion`)

| Need | Use |
| --- | --- |
| Entrance with movement (message, chip, event row, popover, banner, panel content, hero) | `<Enter kind index own animate>`; pass `animate={false}` for history, paging and restored scroll |
| Exit | `exiting(kind, { reduced, index })` on an `Animated.View` |
| Opacity-only layout entrance | `entering(kind, options)` (springs on iOS, a fade on web) |
| Press scale, web hover, keyboard focus ring | `MotionPressable` (`pressScale`, `hoverLift`, `haptic`) |
| Text or content swap | `Crossfade contentKey` |
| Streak tick-up | `AnimatedNumber` |
| Typing dots, check draw, status pulse | `TypingDots`, `CheckmarkDraw`, `Pulse` |
| Loading | `SkeletonSwitch` (150 ms show delay, 300 ms minimum) and `SkeletonBlock` |
| Haptics | `haptic(kind)` with selection, impactLight, success or error (no-op on web) |
| Reduced motion | `useReduceMotion()`; `ReducedMotionProvider` forces it (tests, gallery) |

Reanimated 4.7 pins an element to an absolute position after a custom Keyframe entrance on web, so
movement entrances go through `Enter`, never `entering={new Keyframe(...)}`.

Jest needs `resolver: 'react-native-reanimated/jest/resolver'` (set in `jest.config.js`).

## Components (`@/components/agent`)

PlantAvatar (sizes 28 to 160, dot crossfade, `pulseOnChange` for the header only), StatusChip,
ChatHeader, IconButton (Liquid Glass on iOS, flat on web), FloatingWidget (Mood, Care, Insight in
`compact` and `collapsed`, which is also the desktop rail card), ChatBubble, MessageMeta,
TypingIndicator, SystemEventRow, QuickReplyChip, Composer (send states; keyboard handling stays in
the feature), CareActionCard (ask, logging, logged), CareQuickAction, ReadingRow with RangeMeter,
ReadingChartCard (chart slot), WeekStrip, CareListRow, ListSection, ListRow and SectionHeader (iOS
grouped lists, desktop cards on web), PrimaryButton, PlainButton, InAppBanner, UnreadDivider,
EmptyState.

`device` ('phone' or 'desktop') picks the iPhone or desktop type sizes; it defaults to phone on iOS
and desktop on web, so web at phone width passes `device="phone"`.

Web files never import glass or SF Symbols (`__tests__/platform-rules.test.ts`).
