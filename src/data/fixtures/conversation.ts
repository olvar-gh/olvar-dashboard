import { parseChatMessage } from '../agent-schema';
import type { AgentMessage, ChatTrigger, MoodKey, Suggestion } from '../types';
import type { FixtureScenario } from './scenario';

export const suggestions: Suggestion[] = [
  { label: 'What else do you need?', action: 'send' },
  { label: 'Show my care history', action: 'open_care' },
];

export const moodCopy = {
  thriving: ['Feeling great', 'Moist soil, bright light, cozy air', null],
  thirsty: ['A little thirsty', 'Soil is drying out, light and air are fine', 'soil'],
  needs_light: ['Needs more light', 'It has been dim here during the day', 'light'],
  too_cold: ['A bit too cold', 'I could use a warmer spot, away from drafts', 'temperature'],
  too_warm: ['A bit too warm', 'I could use a cooler spot, away from the heat', 'temperature'],
  resting: ['Resting', 'Quiet hours, everything is fine', null],
  uneasy: ['Not quite right', 'Air a bit dry', 'humidity'],
  offline: ["Can't feel my sensor", 'No readings since 17:55', null],
  no_data: ['Waiting for my sensor', 'I have not had a reading yet', null],
} as const;

export function scenarioMood(scenario: FixtureScenario): MoodKey {
  if (scenario === 'not_paired') return 'no_data';
  if (scenario === 'normal' || scenario === 'uncalibrated' || scenario === 'null-reads' ||
      scenario === 'default' || scenario === 'empty' || scenario === 'unread') return 'thriving';
  return scenario;
}

export function conversation(plantId: string, scenario: FixtureScenario, at: (daysAgo: number, hhmm: string) => number) {
  const rows: AgentMessage[] = [];
  if (scenario === 'empty' || scenario === 'not_paired') return rows;
  const time = (hhmm: string) => new Date(at(0, hhmm)).toISOString();
  function add(hhmm: string, role: AgentMessage['role'], content: string, trigger: ChatTrigger | null, options = {}) {
    const message = parseChatMessage({
      id: rows.length + 1, plant_id: plantId, created_at: time(hhmm), role, content, trigger,
      kind: 'text', payload: {}, ...options,
    });
    rows.push(message);
    return message.id;
  }
  add('07:42', 'plant', 'Good morning! The sun is coming up and I can feel it on my leaves.', 'check_in');
  if (scenario !== 'thirsty') {
    add('07:42', 'plant', "My soil is still moist, so there's nothing to do for me today.", 'check_in');
  }
  add('07:50', 'user', 'Morning! Enjoy the sun.', null);
  const mood = scenarioMood(scenario);
  if (mood !== 'thriving' && mood !== 'thirsty') {
    add(mood === 'resting' ? '22:00' : '18:20', 'plant', moodCopy[mood][1] + '.', 'mood_change', {
      payload: { mood, suggestions },
    });
    return rows;
  }
  const prompt = add('15:10', 'plant', "I'm getting thirsty. The sunny afternoon dried my soil faster than usual.", 'mood_change', {
    kind: 'care_prompt', payload: {
      mood: 'thirsty', care_kind: 'watered', title: 'Water me today?', body: 'About one glass, 250 ml, is perfect.',
      actions: [
        { id: 'log_care', label: 'I watered you' },
        { id: 'remind', label: 'Remind me at 18:00', remind_at: time('18:00') },
      ],
    },
  });
  if (scenario === 'thirsty') return rows;
  const payload = { kinds: ['watered'], occurred_at: time('18:05'), event_ids: [5] };
  add('18:05', 'event', 'Watered, 18:05', null, { kind: 'event', payload: { ...payload, label: 'Watered, 18:05' } });
  add('18:05', 'user', 'Logged: watered', null, { kind: 'care_logged', payload: { ...payload, source_message_id: prompt } });
  add('18:06', 'plant', "Ahh, thank you! I can feel it reaching my roots already. That's 13 days in a row.", 'care_thanks',
    { payload: { care_event_ids: [5] } });
  const reply_to = add('18:20', 'user', 'Should I move you closer to the window?', null);
  add('18:20', 'plant', "Please don't. Direct afternoon sun can burn my leaves. Where I am now, about 2 m from the window, I get bright light without the burn.",
    'reply', { reply_to, payload: { mood, suggestions } });
  if (scenario === 'unread') {
    add('18:20', 'plant', 'My soil is nicely moist again.', 'mood_change', { payload: { mood } });
    add('18:20', 'plant', 'I dry faster on bright days.', 'insight', { payload: { insight_id: 1, suggestions } });
  }
  return rows;
}
