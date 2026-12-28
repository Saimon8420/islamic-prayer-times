import type { CSSProperties } from 'react';
import type { PrayerSlot } from './lib';
import RAW from './skies.json';

export type Period = keyof typeof RAW;
export type Stops = [number, string][];

export const SKIES = RAW as unknown as Record<Period, { tone: string; light: Stops; dark?: Stops }>;
export const isDay = (p: Period) => SKIES[p].tone === 'light';
export const MIN = 60000;

/** Which part of the day it is, for the sky. */
export function period(t: number, s: PrayerSlot[]): Period {
  const at = (k: string) => s.find((x) => x.key === k)!.time.getTime();
  if (t < at('fajr') - 15 * MIN) return 'night';
  if (t < at('sunrise')) return 'fajr';
  if (t < at('sunrise') + 100 * MIN) return 'sunrise';
  if (t < at('asr')) return 'dhuhr';
  if (t < at('maghrib') - 30 * MIN) return 'asr';
  if (t < at('isha')) return 'maghrib';
  return 'isha';
}

/** Two-colour strip of the sky at that prayer, for its row in the list. */
export function rowSky(p: Period): CSSProperties {
  const s = SKIES[p].light;
  return { '--row-sky': `linear-gradient(110deg, ${s[0][1]}, ${s[1][1]})`, '--row-ink': isDay(p) ? '#0f1b33' : '#fff' } as CSSProperties;
}
