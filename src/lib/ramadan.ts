/** The coming Ramadan, always worked out from today's date. Kept free of React so the build script can use it too. */
import { gregorianToHijri, hijriToGregorian } from '../services/hijriService';
import { calculatePrayerTimes, type PrayerTimesResult } from '../services/prayerService';
import { banglaCases, clockIn, minutesIn, partsIn, placeBySlug, placeName, type Place, type Rules, type Spot } from './places';

/** The table always has 30 rows; whether the last one is needed depends on the moon. */
export const FASTS = 30;
export const DIVISIONS = ['dhaka', 'chattogram', 'rajshahi', 'khulna', 'barishal', 'sylhet', 'rangpur', 'mymensingh'].map((s) => placeBySlug(s)!);

const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export interface Ramadan { /** first fast by the calendar */ start: Date; running: boolean; /** 1-30 during Ramadan, otherwise 0 */ today: number }

/** The running Ramadan, or the next one. It stays until the last possible fast is over. */
export function ramadanAt(now: Date, tz: string, adjustment = 0): Ramadan {
  const p = partsIn(now, tz), today = new Date(p.year, p.month - 1, p.day);
  // a month back, so that the days just after Ramadan still count as this year's
  const h = gregorianToHijri(plus(today, -FASTS), adjustment);
  const start = plus(hijriToGregorian(h.month > 9 || (h.month === 9 && h.day > 1) ? h.year + 1 : h.year, 9, 1), -adjustment);
  const n = Math.round((today.getTime() - start.getTime()) / 86400000) + 1;
  return { start, running: n >= 1, today: n >= 1 && n <= FASTS ? n : 0 };
}

export interface Fast { n: number; date: Date; times: PrayerTimesResult }
export const fastOn = (s: Spot, r: Ramadan, n: number, rules: Rules = {}): Fast => {
  const date = plus(r.start, n - 1);
  return { n, date, times: calculatePrayerTimes(s.lat, s.lon, new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12), rules.method, rules.madhab) };
};
export const fastsAt = (s: Spot, r: Ramadan, rules: Rules = {}) => Array.from({ length: FASTS }, (_, i) => fastOn(s, r, i + 1, rules));

type Values = Record<string, string | number>;
export interface Speaker {
  t: (key: string, values?: Values) => string;
  language: string;
  locale: string;
  /** a time inside a sentence: "5:09 AM", "ভোর ৫:০৯" */
  clock: (d: Date) => string;
  /** a time in a column: "5:09", "৫:০৯" */
  short: (d: Date) => string;
}
const banglaDigits = (s: string) => s.replace(/\d/g, (c) => '০১২৩৪৫৬৭৮৯'[Number(c)]);
export function speakerFor(t: Speaker['t'], language: string, locale: string, tz: string, use24 = false): Speaker {
  const bn = language === 'bn';
  const short = (d: Date) => { const c = clockIn(d, tz, use24).replace(/ [AP]M$/, ''); return bn ? banglaDigits(c) : c; };
  // only sehri, Fajr and iftar are ever said in a sentence here
  const clock = (d: Date) => (bn ? `${use24 ? '' : minutesIn(d, tz) < 720 ? 'ভোর ' : 'সন্ধ্যা '}${short(d)}` : clockIn(d, tz, use24));
  return { t, language, locale, clock, short };
}

const long = (d: Date, s: Speaker) => d.toLocaleDateString(s.locale, { day: 'numeric', month: 'long' });
const number = (n: number, s: Speaker) => n.toLocaleString(s.locale, { useGrouping: false });

/** "8–17 February", or "28 February – 9 March" across two months. */
export function rangeText(a: Date, z: Date, s: Speaker) {
  const sameMonth = a.getMonth() === z.getMonth() && s.language !== 'ar';
  return sameMonth ? `${number(a.getDate(), s)}–${long(z, s)}` : `${long(a, s)} – ${long(z, s)}`;
}

/** The calendar's date, or a day later if the moon isn't seen: "8 or 9 February". */
export function startText(r: Ramadan, s: Speaker) {
  const next = plus(r.start, 1), sameMonth = next.getMonth() === r.start.getMonth() && s.language !== 'ar';
  return s.t('ui.ramadan.or', { a: sameMonth ? number(r.start.getDate(), s) : long(r.start, s), b: long(next, s) });
}
export const yearText = (r: Ramadan, s: Speaker) => number(r.start.getFullYear(), s);

/** Heading, introduction and questions for one district. */
export function ramadanWords(p: Place, r: Ramadan, s: Speaker, method: string, rules: Rules = {}) {
  const city = placeName(p, s.language), cases = banglaCases(p.nameBn ?? p.name);
  const base: Values = { city, cityOf: cases.of, cityIn: cases.in, year: yearText(r, s), start: startText(r, s), date: long(r.start, s), method: s.language === 'bn' && method === 'Muslim World League' ? 'মুসলিম ওয়ার্ল্ড লীগের' : method };
  const t = (key: string, more: Values = {}) => s.t(`ui.ramadan.${key}`, { ...base, ...more });
  const a = fastOn(p, r, 1, rules).times, z = fastOn(p, r, FASTS, rules).times;
  const length = (x: PrayerTimesResult) => {
    const m = Math.round((x.maghrib.getTime() - x.fajr.getTime()) / 60000);
    return t('length', { h: number(Math.floor(m / 60), s), m: number(m % 60, s) });
  };
  const minute = (slug: string) => Math.floor(minutesIn(fastOn(placeBySlug(slug)!, r, 1, rules).times.maghrib, 'Asia/Dhaka'));
  const dhaka = minute('dhaka'), gap = minute(p.slug) - dhaka;
  const apart = p.slug === 'dhaka'
    ? t('a4', { before: number(dhaka - minute('sylhet'), s), after: number(minute('rajshahi') - dhaka, s) })
    : t(gap < 0 ? 'a4before' : gap > 0 ? 'a4after' : 'a4same', { n: number(Math.abs(gap), s) });
  const faq: [string, string][] = [
    [t('q1'), t('a1')],
    [t('q2'), t('a2', { suhoor: s.clock(a.imsak), fajr: s.clock(a.fajr) })],
    [t('q3'), t('a3', { iftar1: s.clock(a.maghrib), iftar2: s.clock(z.maghrib), suhoor1: s.clock(a.imsak), suhoor2: s.clock(z.imsak), long1: length(a), long2: length(z) })],
    [t('q4'), apart],
    [t('q5'), t('a5')],
    [t('q6'), t('a6')],
  ];
  // once it has begun there is nothing left to expect
  return { title: t('title'), lead: t(r.running ? 'leadNow' : 'lead'), faq: r.running ? faq.slice(1) : faq };
}
export const fastingFaq = (t: Speaker['t']) => [1, 2, 3, 4].map((i): [string, string] => [t(`ui.ramadan.f${i}`), t(`ui.ramadan.g${i}`)]);
