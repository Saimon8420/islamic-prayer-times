import { memo } from 'react';
import { SLOTS, type SlotKey } from '../lib/places';
import ART from './cities.json';
import type { PrayerSlot } from './lib';
import { period, SKIES, type Period } from './sky';

/** Buildings and ground at each part of the day. */
const TONE: Record<Period, [string, string]> = {
  fajr: ['#33416f', '#27335d'], sunrise: ['#a8693a', '#d8a363'], dhuhr: ['#3f7f88', '#4fa36f'], asr: ['#935b35', '#bd7d44'],
  maghrib: ['#4c1d40', '#381531'], isha: ['#1a2758', '#101a40'], night: ['#2c3b74', '#0c1435'],
};
const LAND = ART.land as Record<string, { day: string; night: string }>;

/** A city's landmark (or a general skyline) under the sky it has now. The drawings come from our own generator, never from outside. */
const Picture = memo(function Picture({ slug, part }: { slug: string; part: Period }) {
  const sky = SKIES[part], land = LAND[slug] ?? LAND.other, [c, g] = TONE[part];
  const html = ART.above[part] + (sky.tone === 'light' ? land.day : land.night).replaceAll('$c', c).replaceAll('$g', g);
  return (
    <span className="pic" aria-hidden="true" style={{ background: `linear-gradient(${sky.light.map(([o, col]) => `${col} ${Math.round((o / 0.68) * 84)}%`).join(', ')})` }}>
      <svg viewBox="0 0 56 46" dangerouslySetInnerHTML={{ __html: html }} />
    </span>
  );
});

export function CityPic({ slug, now, times }: { slug: string; now: number; times: Record<SlotKey, Date> }) {
  return <Picture slug={slug} part={period(now, SLOTS.map((key) => ({ key, time: times[key] }) as PrayerSlot))} />;
}
