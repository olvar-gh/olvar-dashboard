import { useState, type ReactNode } from 'react';
import { Platform, StyleSheet, Switch, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import {
  AnimatedNumber,
  CheckmarkDraw,
  Enter,
  exiting,
  Pulse,
  ReducedMotionProvider,
  SkeletonBlock,
  SkeletonSwitch,
  TypingDots,
  useReduceMotion,
} from '@/components/motion';
import { colors, moodColors, typography, type Mood } from '@/theme';

import {
  CareActionCard,
  CareListRow,
  CareQuickAction,
  ChatBubble,
  ChatHeader,
  Composer,
  EmptyState,
  FloatingWidget,
  IconButton,
  InAppBanner,
  ListRow,
  ListSection,
  MessageMeta,
  PlainButton,
  PlantAvatar,
  PrimaryButton,
  QuickReplyChip,
  ReadingChartCard,
  ReadingRow,
  StatusChip,
  SystemEventRow,
  TypingIndicator,
  UnreadDivider,
  WeekStrip,
  type CareCardState,
  type CareKind,
  type Device,
  type PlantAvatarSize,
} from '..';

const MOODS: { mood: Mood; headline: string; detail: string }[] = [
  { mood: 'thriving', headline: 'Feeling great', detail: 'Moist soil, bright light, cozy air' },
  { mood: 'thirsty', headline: 'A little thirsty', detail: 'Soil is drying out, light and air are fine' },
  { mood: 'needs_light', headline: 'Needs more light', detail: 'It has been dim all afternoon' },
  { mood: 'too_cold', headline: 'A bit too cold', detail: 'The air dropped to 15°C' },
  { mood: 'too_warm', headline: 'A bit too warm', detail: 'The air is at 29°C' },
  { mood: 'resting', headline: 'Resting', detail: 'Quiet hours, all is well' },
  { mood: 'uneasy', headline: 'Something feels off', detail: 'The air is drier than I like' },
  { mood: 'offline', headline: "Can't feel my sensor", detail: 'Last reading at 14:02' },
];
const SIZES: PlantAvatarSize[] = [28, 32, 48, 56, 80, 96, 112, 160];
const KINDS: { kind: CareKind; label: string }[] = [
  { kind: 'watered', label: 'Watered' },
  { kind: 'misted', label: 'Misted' },
  { kind: 'moved', label: 'Moved' },
  { kind: 'fertilised', label: 'Fertilised' },
  { kind: 'repotted', label: 'Repotted' },
];

export function AgentGallery() {
  const [reduced, setReduced] = useState(false);
  const [device, setDevice] = useState<Device>(Platform.OS === 'web' ? 'desktop' : 'phone');
  return (
    <ReducedMotionProvider reduced={reduced}>
      <View testID="agent-gallery" style={styles.page}>
        <Text accessibilityRole="header" style={styles.pageTitle}>
          Agent components
        </Text>
        <Text style={styles.meta}>{`Agent space 1.0.0, ${Platform.OS}, motion spec 355:2`}</Text>
        <View style={styles.toggles}>
          <Toggle label="Reduce motion" value={reduced} onChange={setReduced} />
          <Toggle label="Desktop frames" value={device === 'desktop'} onChange={(on) => setDevice(on ? 'desktop' : 'phone')} />
        </View>
        <Avatars />
        <Header />
        <Widgets />
        <Conversation device={device} />
        <ComposerDemo device={device} />
        <CareCards device={device} />
        <Readings />
        <CarePieces />
        <Lists />
        <Notices />
        <Motion />
      </View>
    </ReducedMotionProvider>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (on: boolean) => void }) {
  return (
    <View style={styles.toggle}>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} />
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

function useMoodCycle() {
  const [i, setI] = useState(0);
  return { ...MOODS[i % MOODS.length], next: () => setI((n) => n + 1) };
}

function Avatars() {
  return (
    <Section title="Plant avatar and status chip">
      <Row>
        {MOODS.map((m) => (
          <View key={m.mood} style={styles.center}>
            <PlantAvatar size={56} mood={m.mood} accessibilityLabel={`Sparks, ${m.headline}`} />
            <Text style={styles.caption}>{m.mood}</Text>
          </View>
        ))}
      </Row>
      <Row>
        {SIZES.map((size) => (
          <PlantAvatar key={size} size={size} mood="thriving" />
        ))}
        <PlantAvatar size={48} />
      </Row>
      <Row>
        {MOODS.map((m) => (
          <StatusChip key={m.mood} mood={m.mood} label={m.headline} />
        ))}
      </Row>
    </Section>
  );
}

function Header() {
  const cycle = useMoodCycle();
  return (
    <Section title="Chat header (tap the button: dot crossfade, one pulse, status crossfade)">
      <ChatHeader name="Sparks" status={`${cycle.headline}, just watered`} mood={cycle.mood} onPressName={() => undefined} onPressSettings={() => undefined} testID="gallery-header" />
      <Row>
        <PlainButton label="Next mood" size="compact" onPress={cycle.next} />
        <IconButton icon="back" accessibilityLabel="Back" />
        <IconButton icon="close" accessibilityLabel="Close" />
        <IconButton icon="settings" accessibilityLabel="Disabled" disabled />
      </Row>
    </Section>
  );
}

function Widgets() {
  const cycle = useMoodCycle();
  const [streak, setStreak] = useState(12);
  return (
    <Section title="Floating widgets (compact pills, collapsed and rail cards)">
      <Row>
        <FloatingWidget kind="mood" form="compact" mood={cycle.mood} headline={cycle.headline} onPress={cycle.next} />
        <FloatingWidget kind="care" form="compact" streakDays={streak} onPress={() => setStreak((s) => s + 1)} />
        <FloatingWidget kind="insight" form="compact" title="Sunny days" newCount={1} onPress={() => undefined} />
      </Row>
      <FloatingWidget kind="mood" form="collapsed" mood={cycle.mood} headline={cycle.headline} detail={cycle.detail} onPress={cycle.next} style={styles.wide} />
      <Row>
        <FloatingWidget kind="care" form="collapsed" streakDays={streak} detail="Care streak. Next water around Fri." onPress={() => setStreak((s) => s + 1)} style={styles.half} />
        <FloatingWidget kind="insight" form="collapsed" title="Sunny days" detail="I drink faster on sunny days." newCount={1} onPress={() => undefined} style={styles.half} />
      </Row>
      <Text style={styles.caption}>Tap the mood widgets to change mood, the care widgets to grow the streak (digit roll and bump).</Text>
    </Section>
  );
}

function Conversation({ device }: { device: Device }) {
  const reduced = useReduceMotion();
  const [extra, setExtra] = useState<string[]>([]);
  const [chips, setChips] = useState(true);
  const [read, setRead] = useState(false);
  return (
    <Section title="Conversation pieces">
      <SystemEventRow kind="date" text="Today, Mon Dec 8" />
      <View style={styles.group}>
        <PlantAvatar size={device === 'phone' ? 28 : 32} mood="thriving" />
        <View style={styles.stack}>
          <ChatBubble sender="plant" device={device} accessibilityLabel="Sparks said">
            Good evening! My soil is still nicely moist after this morning.
          </ChatBubble>
          <ChatBubble sender="plant" device={device} accessibilityLabel="Sparks said">
            I&apos;m getting thirsty. Could you water me this evening?
          </ChatBubble>
          <MessageMeta time="17:58" basis="Based on readings from 17:55" />
        </View>
      </View>
      <View style={styles.stackEnd}>
        <ChatBubble sender="user" device={device} accessibilityLabel="You said">
          Sure, after dinner.
        </ChatBubble>
        <MessageMeta time="18:01" align="right" />
      </View>
      <UnreadDivider label="2 new messages" read={read} onHidden={() => undefined} />
      {extra.map((text, i) => (
        <Enter key={`${text}-${i}`} kind="message" index={i % 4} own={i % 2 === 1} style={i % 2 ? styles.stackEnd : undefined}>
          <ChatBubble sender={i % 2 ? 'user' : 'plant'} device={device}>
            {text}
          </ChatBubble>
        </Enter>
      ))}
      <TypingIndicator name="Sparks" />
      <SystemEventRow kind="care" text="Watered, 18:05" />
      <SystemEventRow kind="alert" text="Sensor offline since 14:00" />
      {chips ? (
        <Row>
          {['How are you feeling?', 'When do I need water?'].map((label, index) => (
            <Animated.View key={label} exiting={exiting('chip', { reduced, index })}>
              <Enter kind="chip" index={index}>
                <QuickReplyChip label={label} onPress={() => setChips(false)} />
              </Enter>
            </Animated.View>
          ))}
        </Row>
      ) : null}
      <Row>
        <PlainButton label="Add a burst of 4" size="compact" onPress={() => setExtra((e) => [...e, 'One', 'Two', 'Three', 'Four'])} />
        <PlainButton label="Chips back" size="compact" onPress={() => setChips(true)} />
        <PlainButton label={read ? 'Divider read' : 'Mark read'} size="compact" onPress={() => setRead(true)} />
      </Row>
    </Section>
  );
}

function ComposerDemo({ device }: { device: Device }) {
  const [value, setValue] = useState('');
  const [sending, setSending] = useState(false);
  const send = () => {
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setValue('');
    }, 1500);
  };
  return (
    <Section title="Composer (empty, enabled with a pop, sending)">
      <Composer value={value} onChangeText={setValue} onSend={send} onPressPlus={() => undefined} sending={sending} placeholder="Message Sparks" device={device} />
      <Composer value="" onChangeText={() => undefined} onSend={() => undefined} placeholder="Message Sparks" device={device} disabled />
    </Section>
  );
}

function CareCards({ device }: { device: Device }) {
  const [state, setState] = useState<CareCardState>('ask');
  const [reminded, setReminded] = useState(false);
  const [picked, setPicked] = useState<CareKind[]>(['watered', 'moved']);
  const log = () => {
    setState('logging');
    setTimeout(() => setState('logged'), 800);
  };
  return (
    <Section title="Care action card (ask, logging, logged) and quick actions">
      <Row>
        <CareActionCard
          state={state}
          device={device}
          title="Water me today?"
          body="About one glass, 250 ml, is perfect."
          primary={{ label: 'I watered you', onPress: log }}
          secondary={{ label: reminded ? 'Reminder set for 18:00' : 'Remind me at 18:00', onPress: () => setReminded(true), done: reminded }}
          loggedTitle="Watered"
          loggedTime="18:05"
        />
        <CareActionCard state="logged" device={device} title="Watered" primary={{ label: '', onPress: () => undefined }} loggedTitle="Watered and moved" loggedTime="18:05" />
        <CareActionCard
          state="ask"
          device={device}
          title="Water me today?"
          body="About one glass, 250 ml, is perfect."
          primary={{ label: 'I watered you', onPress: () => undefined }}
          error="That did not go through. Try again."
        />
      </Row>
      <PlainButton
        label="Reset card"
        size="compact"
        onPress={() => {
          setState('ask');
          setReminded(false);
        }}
      />
      <Row>
        {KINDS.map((k) => (
          <CareQuickAction
            key={k.kind}
            kind={k.kind}
            label={k.label}
            selected={picked.includes(k.kind)}
            onToggle={() => setPicked((p) => (p.includes(k.kind) ? p.filter((x) => x !== k.kind) : [...p, k.kind]))}
          />
        ))}
      </Row>
    </Section>
  );
}

function Readings() {
  return (
    <Section title="Readings (live and offline) and the chart card shell">
      <View style={styles.card}>
        <ReadingRow metric="soil" label="Soil" value="Moist enough" detail="42%" meter={{ min: 0, max: 100, low: 35, high: 60, value: 42 }} />
        <ReadingRow metric="light" label="Light" value="Bright, indirect" detail="1,240 lx" meter={{ min: 0, max: 3000, low: 800, high: 2000, value: 1240 }} />
        <ReadingRow metric="warmth" label="Warmth" value="Comfortable" detail="23°C" meter={{ min: 10, max: 35, low: 18, high: 27, value: 23 }} />
        <ReadingRow metric="air" label="Air" value="Nicely humid" detail="58%" meter={{ min: 0, max: 100, low: 40, high: 70, value: 58 }} />
        <ReadingRow metric="soil" label="Soil" value="Moist enough" detail="42% at 14:02" meter={{ min: 0, max: 100, low: 35, high: 60, value: 42 }} offline />
      </View>
      <Row>
        <ReadingChartCard metric="soil" label="Soil moisture" headline="Moist enough" footnote="42% now. Ideal 35 to 60%." chartSummary="Soil moisture over 7 days" style={styles.half}>
          <ChartPlaceholder color={colors.data.water} tint={colors.data.waterTint} />
        </ReadingChartCard>
        <ReadingChartCard metric="light" label="Light" headline="Bright, indirect" footnote="Last known 1,240 lx at 14:02." offline style={styles.half}>
          <ChartPlaceholder color={colors.text.tertiary} tint={colors.bg.sidebar} />
        </ReadingChartCard>
      </Row>
    </Section>
  );
}

function ChartPlaceholder({ color, tint }: { color: string; tint: string }) {
  return (
    <View style={styles.chart}>
      <View style={[styles.band, { backgroundColor: tint }]} />
      <View style={[styles.line, { backgroundColor: color }]} />
    </View>
  );
}

function CarePieces() {
  return (
    <Section title="Week strip and care rows">
      <View style={styles.card}>
        <WeekStrip
          days={[
            { label: 'T', state: 'cared' },
            { label: 'F', state: 'cared' },
            { label: 'S', state: 'needs_care' },
            { label: 'S', state: 'cared' },
            { label: 'Today', state: 'cared', today: true },
            { label: 'T', state: 'due' },
            { label: 'W', state: 'none' },
          ]}
        />
        <CareListRow kind="watered" caption="Next" title="Water around Fri, Dec 12" />
        <CareListRow icon="check" caption="Last" title="Watered today, 18:05" />
        <CareListRow kind="moved" title="Moved" subtitle="Logged from the chat" trailing="18:05" separator onPress={() => undefined} />
      </View>
    </Section>
  );
}

function Lists() {
  const [mode, setMode] = useState('morning_evening');
  const [allow, setAllow] = useState(true);
  return (
    <Section title={Platform.OS === 'web' ? 'Lists (desktop cards)' : 'Lists (iOS 27 grouped)'}>
      <ListSection header="Check-ins" footer="I message you at about 07:30 and 21:00.">
        {[
          ['changes_only', 'Only when something changes'],
          ['morning_evening', 'Morning and evening'],
          ['three_daily', 'Three times a day'],
        ].map(([key, label], i) => (
          <ListRow key={key} label={label} accessory="check" checked={mode === key} onPress={() => setMode(key)} separator={i > 0} />
        ))}
      </ListSection>
      <ListSection header="Notifications">
        <ListRow label="Allow notifications" icon="bell" accessory="toggle" on={allow} onToggle={setAllow} />
        <ListRow label="Quiet hours" icon="moon" value="22:00 to 07:00" accessory="chevron" onPress={() => undefined} separator />
        <ListRow label="Email summary" icon="mail" subtitle="Not available yet" disabled separator />
        <ListRow label="Sign out" destructive onPress={() => undefined} separator />
      </ListSection>
      <Row>
        <PrimaryButton label="Say hello to Sparks" onPress={() => undefined} />
        <PlainButton label="Remind me at 18:00" onPress={() => undefined} />
        <PlainButton label="Not now" variant="text" onPress={() => undefined} />
        <PrimaryButton label="Saving" loading />
        <PrimaryButton label="Disabled" disabled />
      </Row>
    </Section>
  );
}

function Notices() {
  const [banner, setBanner] = useState(false);
  const [count, setCount] = useState(1);
  return (
    <Section title="In-app banner and empty states">
      <Row>
        <PlainButton label="Show banner" size="compact" onPress={() => setBanner(true)} />
        <PlainButton label="New message (updates text)" size="compact" onPress={() => setCount((c) => c + 1)} />
      </Row>
      <InAppBanner
        visible={banner}
        title="Sparks"
        body={count === 1 ? "I'm getting thirsty. Could you water me this evening?" : `You have ${count} new messages from me.`}
        onDismiss={() => setBanner(false)}
      />
      <View style={styles.card}>
        <EmptyState title="Meet Sparks" body="I'm your peace lily. I'll tell you how I feel and what I need." hero={<PlantAvatar size={160} />} animate>
          <PrimaryButton label="Say hello to Sparks" onPress={() => undefined} />
          <PlainButton label="Not now" variant="text" onPress={() => undefined} />
        </EmptyState>
      </View>
      <View style={styles.card}>
        <EmptyState icon="offline" title="No sensor yet" body="I can't feel my soil until a sensor node joins through the gateway.">
          <PlainButton label="How pairing works" onPress={() => undefined} />
        </EmptyState>
      </View>
    </Section>
  );
}

function Motion() {
  const [loading, setLoading] = useState(false);
  const [checkKey, setCheckKey] = useState(0);
  const [pulse, setPulse] = useState(0);
  const [n, setN] = useState(9);
  return (
    <Section title="Motion primitives">
      <Row>
        <TypingDots />
        <View style={styles.pulseBox}>
          <Pulse trigger={pulse} color={moodColors.thirsty} size={16} />
          <View style={[styles.dot, { backgroundColor: moodColors.thirsty }]} />
        </View>
        <CheckmarkDraw key={checkKey} />
        <AnimatedNumber value={n} suffix="-day streak" style={styles.number} />
      </Row>
      <Row>
        <PlainButton label="Pulse" size="compact" onPress={() => setPulse((p) => p + 1)} />
        <PlainButton label="Draw check" size="compact" onPress={() => setCheckKey((k) => k + 1)} />
        <PlainButton label="Tick up" size="compact" onPress={() => setN((v) => v + 1)} />
        <PlainButton
          label="Load 1 s"
          size="compact"
          onPress={() => {
            setLoading(true);
            setTimeout(() => setLoading(false), 1000);
          }}
        />
      </Row>
      <SkeletonSwitch
        loading={loading}
        skeleton={
          <View style={styles.stack}>
            <SkeletonBlock width="60%" height={20} />
            <SkeletonBlock height={14} />
            <SkeletonBlock width="80%" height={14} />
          </View>
        }
      >
        <Text style={styles.caption}>Content after the skeleton (crossfade, no rise).</Text>
      </SkeletonSwitch>
    </Section>
  );
}

const styles = StyleSheet.create({
  page: { gap: 32, width: '100%', maxWidth: 1180 },
  pageTitle: { ...typography.iosTitle1, color: colors.text.primary },
  meta: { ...typography.iosFootnote, color: colors.text.secondary, marginTop: -24 },
  toggles: { flexDirection: 'row', flexWrap: 'wrap', gap: 24 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  section: { gap: 12 },
  sectionTitle: { ...typography.iosTitle3Emphasized, color: colors.text.primary },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  center: { alignItems: 'center', gap: 4 },
  caption: { ...typography.iosFootnote, color: colors.text.secondary },
  wide: { maxWidth: 370 },
  half: { flexGrow: 1, flexBasis: 160, maxWidth: 370 },
  group: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  stack: { gap: 4, flexShrink: 1 },
  stackEnd: { alignItems: 'flex-end', gap: 4 },
  card: { gap: 14, padding: 18, borderRadius: 20, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card, maxWidth: 520 },
  chart: { height: 106, justifyContent: 'center' },
  band: { position: 'absolute', left: 0, right: 0, top: 30, height: 34, borderRadius: 6 },
  line: { height: 2, borderRadius: 1, marginHorizontal: 4 },
  pulseBox: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 16, height: 16, borderRadius: 8 },
  number: { ...typography.iosTitle3Emphasized, color: colors.text.primary },
});
