import { formatAge, secondsSince } from './format';

export function relativeTime(at: string | Date, now: Date): string {
  const age = secondsSince(at, now);
  return age < 60 ? 'just now' : formatAge(age);
}

export function updatedText(at: string | Date | null | undefined, now: Date): string | null {
  return at ? `Updated ${relativeTime(at, now)}` : null;
}
