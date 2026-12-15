import { expect, test } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../../src/data/database.types';
import { createSupabaseSource } from '../../src/data/source/supabase';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
const secret = process.env.SUPABASE_SECRET_KEY;
const email = process.env.OLVAR_OWNER_EMAIL ?? 'dev@olvar.local';
const password = process.env.OLVAR_OWNER_PASSWORD ?? 'olvar-dev-password';

const MIN = 60_000;
const HOUR = 60 * MIN;
const HISTORY = 32 * HOUR;

const writeBlock = !secret
  ? 'needs SUPABASE_SECRET_KEY to write readings like the gateway'
  : !isLoopback(url)
    ? `refuses to write readings to ${url}: live.spec only writes to a localhost / 127.0.0.1 Supabase`
    : null;

test.skip(process.env.SUPABASE_LOCAL !== '1', 'needs the local Supabase stack (SUPABASE_LOCAL=1)');
let historyGap: string | null = null;

test.beforeAll(async ({}, info) => {
  test.skip(info.project.name !== 'fhd-1920', 'live checks do not depend on the viewport; one project writes');
  const { client, source } = await signedIn();
  const plant = (await source.getPlant())!;
  const device = (await source.getDevice(plant.id))!;
  const to = Math.floor(Date.now() / MIN) * MIN;
  const from = to - HISTORY;
  const missing = uncoveredMinutes(await recordedTimes(client, device.id, from, to), from, to);
  if (missing.length === 0) return;
  if (writeBlock) {
    historyGap = `${missing.length} minutes of the last 32 h have no reading; live.spec ${writeBlock}`;
    return;
  }
  await writeSeries(device.id, missing);
  expect(uncoveredMinutes(await recordedTimes(client, device.id, from, to), from, to)).toEqual([]);
});

function isLoopback(target: string) {
  try {
    return ['localhost', '127.0.0.1'].includes(new URL(target).hostname);
  } catch {
    return false;
  }
}

async function recordedTimes(client: SupabaseClient<Database>, deviceId: string, from: number, to: number) {
  const out: number[] = [];
  for (let page = 0; ; page++) {
    const { data, error } = await client
      .from('readings')
      .select('recorded_at')
      .eq('device_id', deviceId)
      .gte('recorded_at', new Date(from - MIN / 2).toISOString())
      .lt('recorded_at', new Date(to + MIN / 2).toISOString())
      .order('recorded_at')
      .order('id')
      .range(page * 1000, page * 1000 + 999);
    expect(error).toBeNull();
    out.push(...data!.map((r) => Date.parse(r.recorded_at)));
    if (data!.length < 1000) return out;
  }
}

function uncoveredMinutes(sorted: number[], from: number, to: number) {
  const out: number[] = [];
  let i = 0;
  for (let slot = from; slot <= to; slot += MIN) {
    while (i < sorted.length && sorted[i] < slot - MIN / 2) i++;
    if (i === sorted.length || sorted[i] >= slot + MIN / 2) out.push(slot);
  }
  return out;
}

async function writeSeries(deviceId: string, minutes: number[]) {
  const writer = createClient<Database>(url, secret!, { auth: { persistSession: false } });
  const bootId = Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0');
  const rows = minutes.map((t, seq) => {
    const phase = Math.sin((2 * Math.PI * (t % (24 * HOUR))) / (24 * HOUR));
    return {
      device_id: deviceId,
      recorded_at: new Date(t).toISOString(),
      received_at: new Date(t).toISOString(),
      boot_id: bootId,
      seq,
      uptime_ms: seq * MIN,
      temperature_c: Math.round((21.5 + 2.5 * phase) * 10) / 10,
      humidity_pct: Math.round(58 - 6 * phase),
      lux: Math.max(0, Math.round(1600 * phase)),
      soil_raw: 2200,
      clock_source: 'ntp' as const,
    };
  });
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await writer.from('readings').insert(rows.slice(i, i + 500));
    expect(error).toBeNull();
  }
}

function newClient() {
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function signedIn() {
  const client = newClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  expect(error).toBeNull();
  return { client, source: createSupabaseSource(client) };
}

test('signed-out reads fail', async () => {
  const client = newClient();
  for (const table of ['readings_v', 'plants', 'devices', 'plant_status_v', 'chat_messages'] as const) {
    const { data, error } = await client.from(table as 'plants').select('*').limit(1);
    expect(error !== null || (data ?? []).length === 0, `${table} readable without a session`).toBe(true);
  }
});

test('the 24 h query returns every row past the 1,000-row limit, ending at latest_reading_at', async () => {
  test.skip(historyGap !== null, historyGap ?? '');
  const { client, source } = await signedIn();
  const plant = await source.getPlant();
  expect(plant).not.toBeNull();
  const device = (await source.getDevice(plant!.id))!;
  const status = (await source.getStatus(plant!.id))!;
  const to = new Date();
  const from = new Date(to.getTime() - 86_400_000);
  const rows = await source.getReadings(device.id, from, to);
  const { count, error } = await client
    .from('readings')
    .select('id', { count: 'exact', head: true })
    .eq('device_id', device.id)
    .gte('recorded_at', from.toISOString())
    .lte('recorded_at', to.toISOString());
  expect(error).toBeNull();
  expect(rows.length).toBeGreaterThanOrEqual(1439);
  expect(rows.length).toBe(count);
  expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
  expect(Date.parse(rows[rows.length - 1].recorded_at)).toBe(Date.parse(status.latest_reading_at!));
  const [latest] = await source.getLatestReadings(device.id, 1);
  expect(latest.id).toBe(rows[rows.length - 1].id);
});

test('device_offline_periods finds no gap in a covered day and returns nothing past retention', async () => {
  test.skip(historyGap !== null, historyGap ?? '');
  const { source } = await signedIn();
  const plant = (await source.getPlant())!;
  const device = (await source.getDevice(plant.id))!;
  const now = Date.now();
  const seeded = await source.getOfflinePeriods(device.id, new Date(now - 30 * 3_600_000), new Date(now - 6 * 3_600_000));
  expect(seeded).toEqual([]);
  const old = await source.getOfflinePeriods(device.id, new Date(now - 100 * 86_400_000), new Date(now - 99 * 86_400_000));
  expect(old).toEqual([]);
  await expect(source.getOfflinePeriods(device.id, new Date(now - 8 * 86_400_000), new Date(now))).rejects.toMatchObject({
    code: '22023',
  });
});

test('a new reading reaches the Realtime signal and the latest row within 2 s', async () => {
  test.skip(writeBlock !== null, `live.spec ${writeBlock}`);
  const { client, source } = await signedIn();
  const plant = (await source.getPlant())!;
  const device = (await source.getDevice(plant.id))!;
  await client.realtime.setAuth();
  let signalled = 0;
  let readingsReady = false;
  const stop = source.subscribe(
    { deviceId: device.id, plantId: plant.id },
    {
      onReading: () => signalled++,
      onDevice: () => {},
      onChatMessage: () => {},
      onReconnect: () => {},
      onReady: (table) => (readingsReady ||= table === 'readings'),
    },
  );
  await expect.poll(() => readingsReady, { timeout: 15_000 }).toBe(true);

  const writer = createClient<Database>(url, secret!, { auth: { persistSession: false } });
  const [prev] = await source.getLatestReadings(device.id, 1);
  const recordedAt = new Date(Math.max(Date.now(), Date.parse(prev.recorded_at) + 1000)).toISOString();
  const sentAt = Date.now();
  const { error } = await writer.from('readings').insert({
    device_id: device.id,
    recorded_at: recordedAt,
    received_at: recordedAt,
    boot_id: prev.boot_id,
    seq: prev.seq + 1,
    uptime_ms: prev.uptime_ms + 60_000,
    temperature_c: 21.7,
    humidity_pct: 50,
    lux: 900,
    soil_raw: 2000,
    clock_source: 'ntp',
  });
  expect(error).toBeNull();
  await expect.poll(() => signalled, { timeout: 2_000, intervals: [50] }).toBeGreaterThan(0);
  const [latest] = await source.getLatestReadings(device.id, 1);
  expect(Date.now() - sentAt).toBeLessThan(2_000);
  expect(Date.parse(latest.recorded_at)).toBe(Date.parse(recordedAt));
  stop();
});

test.describe('agent space against the gateway functions', () => {
  test.skip(!isLoopback(url), `refuses owner writes to ${url}: the agent space checks only run against a localhost or 127.0.0.1 Supabase`);

  test('the conversation loads stored and proactive plant messages with parsed kinds', async () => {
    const { source } = await signedIn();
    const plant = (await source.getPlant())!;
    const page = await source.getChatPage(plant.id, 50);
    expect(page.length).toBeGreaterThan(0);
    expect(page.some((m) => m.role === 'user')).toBe(true);
    const proactive = page.filter((m) => m.role === 'plant' && m.trigger !== null && m.trigger !== 'reply');
    expect(proactive.length).toBeGreaterThan(0);
    expect(new Set(page.map((m) => m.kind))).toContain('text');
  });

  test('sending a message gets a plant reply with at most two quick replies', async () => {
    const { source } = await signedIn();
    const plant = (await source.getPlant())!;
    const reply = await source.sendChat(plant.id, 'How are you today?');
    expect(reply.role).toBe('plant');
    expect(reply.kind).toBe('text');
    expect(reply.trigger).toBe('reply');
    expect(reply.content.length).toBeGreaterThan(0);
    expect(reply.content).not.toContain('\u2014');
    const suggestions = reply.kind === 'text' ? (reply.payload.suggestions ?? []) : [];
    expect(suggestions.length).toBeLessThanOrEqual(2);
    for (const s of suggestions) expect(s.label.length).toBeLessThanOrEqual(28);
    const latest = await source.getChatPage(plant.id, 5);
    expect(latest.some((m) => m.id === reply.id)).toBe(true);
  });

  test('logging care writes the event row and a thank-you and raises the care counts', async () => {
    const { source } = await signedIn();
    const plant = (await source.getPlant())!;
    const before = await source.getCareOverview(plant.id);
    const key = `live-${Date.now()}`;
    const result = await source.logCare(plant.id, { kinds: ['watered'], source: 'quick_action', idempotency_key: key });
    expect(result.events.map((e) => e.kind)).toEqual(['watered']);
    const event = result.messages.find((m) => m.role === 'event');
    expect(event?.content).toMatch(/^Watered, \d\d:\d\d$/);
    const thanks = result.messages.find((m) => m.role === 'plant');
    expect(thanks?.trigger).toBe('care_thanks');
    const retry = await source.logCare(plant.id, { kinds: ['watered'], source: 'quick_action', idempotency_key: key });
    expect(retry.events.map((e) => e.id)).toEqual(result.events.map((e) => e.id));
    const after = await source.getCareOverview(plant.id);
    expect(after.counts_30d.watered ?? 0).toBe((before.counts_30d.watered ?? 0) + 1);
    expect(after.streak_days).toBeGreaterThanOrEqual(before.streak_days);
    expect(after.last_event?.kind).toBe('watered');
    const history = await source.listCareEvents(plant.id, 5);
    expect(history[0].id).toBe(result.events[0].id);
  });

  test('changed check-in settings persist for a new session', async () => {
    const { source } = await signedIn();
    const plant = (await source.getPlant())!;
    const original = await source.getAgentSettings(plant.id);
    try {
      await source.updateAgentSettings(plant.id, { check_in_mode: 'three_daily', quiet_start: '23:30:00' });
      const { source: fresh } = await signedIn();
      expect(await fresh.getAgentSettings(plant.id)).toMatchObject({ check_in_mode: 'three_daily', quiet_start: '23:30:00' });
    } finally {
      await source.updateAgentSettings(plant.id, { check_in_mode: original.check_in_mode, quiet_start: original.quiet_start });
    }
  });

  test('mark_chat_read clears the unread state and never moves backwards', async () => {
    const { source } = await signedIn();
    const plant = (await source.getPlant())!;
    const latest = await source.getChatPage(plant.id, 1);
    const last = latest[0];
    await source.markChatRead(plant.id, last.id);
    expect((await source.getChatUnread(plant.id)).unread_count).toBe(0);
    await source.markChatRead(plant.id, 1);
    expect((await source.getChatUnread(plant.id)).unread_count).toBe(0);
  });
});
