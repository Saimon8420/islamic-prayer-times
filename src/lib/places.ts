/**
 * Every place that has its own page at /prayer-times/<slug>: the 64 districts of
 * Bangladesh and the world cities. Also used by Explore, so a city's clock is
 * always shown in that city's own time zone.
 */
import { CITIES } from '../data/cities';
import { BD_LOCATIONS } from '../data/bdLocations';
import { calculatePrayerTimes, type CalculationMethodId, type MadhabId, type PrayerTimesResult } from '../services/prayerService';

export interface Place {
  slug: string;
  name: string;
  /** Bangla name, for the districts of Bangladesh */
  nameBn?: string;
  /** older spelling people still search for */
  alias?: string;
  country: string;
  lat: number;
  lon: number;
  tz: string;
  /** shown on the globe (small districts would crowd it) */
  major: boolean;
}

const TZ_BY_COUNTRY: Record<string, string> = {
  'Saudi Arabia': 'Asia/Riyadh', Pakistan: 'Asia/Karachi', India: 'Asia/Kolkata', UAE: 'Asia/Dubai', Turkey: 'Europe/Istanbul',
  Iraq: 'Asia/Baghdad', Indonesia: 'Asia/Jakarta', 'United Kingdom': 'Europe/London', Nigeria: 'Africa/Lagos', Morocco: 'Africa/Casablanca',
  Iran: 'Asia/Tehran', Germany: 'Europe/Berlin', Egypt: 'Africa/Cairo', China: 'Asia/Shanghai', Vietnam: 'Asia/Ho_Chi_Minh',
  Uzbekistan: 'Asia/Tashkent', Syria: 'Asia/Damascus', Spain: 'Europe/Madrid', 'South Africa': 'Africa/Johannesburg', Russia: 'Europe/Moscow',
  Palestine: 'Asia/Hebron', Malaysia: 'Asia/Kuala_Lumpur', Kazakhstan: 'Asia/Almaty', Japan: 'Asia/Tokyo', Italy: 'Europe/Rome',
  France: 'Europe/Paris', Brazil: 'America/Sao_Paulo', Turkmenistan: 'Asia/Ashgabat', Tunisia: 'Africa/Tunis', Thailand: 'Asia/Bangkok',
  Tajikistan: 'Asia/Dushanbe', Switzerland: 'Europe/Zurich', Sweden: 'Europe/Stockholm', Sudan: 'Africa/Khartoum', 'Sri Lanka': 'Asia/Colombo',
  'South Korea': 'Asia/Seoul', Somalia: 'Africa/Mogadishu', Singapore: 'Asia/Singapore', Senegal: 'Africa/Dakar', Qatar: 'Asia/Qatar',
  Philippines: 'Asia/Manila', Oman: 'Asia/Muscat', Norway: 'Europe/Oslo', 'New Zealand': 'Pacific/Auckland', Netherlands: 'Europe/Amsterdam',
  Nepal: 'Asia/Kathmandu', Myanmar: 'Asia/Yangon', Mexico: 'America/Mexico_City', Maldives: 'Indian/Maldives', Libya: 'Africa/Tripoli',
  Lebanon: 'Asia/Beirut', Kyrgyzstan: 'Asia/Bishkek', Kuwait: 'Asia/Kuwait', Kenya: 'Africa/Nairobi', Jordan: 'Asia/Amman',
  'Hong Kong': 'Asia/Hong_Kong', Greece: 'Europe/Athens', Finland: 'Europe/Helsinki', Ethiopia: 'Africa/Addis_Ababa', Denmark: 'Europe/Copenhagen',
  Cambodia: 'Asia/Phnom_Penh', Brunei: 'Asia/Brunei', 'Bosnia & Herzegovina': 'Europe/Sarajevo', Belgium: 'Europe/Brussels', Bahrain: 'Asia/Bahrain',
  Azerbaijan: 'Asia/Baku', Austria: 'Europe/Vienna', Argentina: 'America/Argentina/Buenos_Aires', Algeria: 'Africa/Algiers', Afghanistan: 'Asia/Kabul',
  USA: 'America/New_York', Canada: 'America/Toronto', Australia: 'Australia/Sydney',
};
const TZ_BY_CITY: Record<string, string> = {
  Jerusalem: 'Asia/Jerusalem', 'Los Angeles': 'America/Los_Angeles', 'San Francisco': 'America/Los_Angeles', Chicago: 'America/Chicago',
  Houston: 'America/Chicago', Dallas: 'America/Chicago', Detroit: 'America/Detroit', Vancouver: 'America/Vancouver',
  Perth: 'Australia/Perth', Melbourne: 'Australia/Melbourne',
};

/** Districts whose data spelling differs from the usual one, or that have a well-known older spelling. */
const DISTRICT: Record<string, { name?: string; nameBn?: string; alias?: string; at?: string }> = {
  Nawabganj: { name: 'Chapai Nawabganj', nameBn: 'চাঁপাইনবাবগঞ্জ' },
  Sirajgonj: { name: 'Sirajganj' },
  Khagrachari: { name: 'Khagrachhari', at: 'Khagrachhari' },
  "Cox's Bazar": { nameBn: 'কক্সবাজার' },
  Narayanganj: { nameBn: 'নারায়ণগঞ্জ' },
  Rajbari: { nameBn: 'রাজবাড়ী' },
  Chattogram: { alias: 'Chittagong', at: 'Kotwali' },
  Cumilla: { alias: 'Comilla' },
  Barishal: { alias: 'Barisal' },
  Bogura: { alias: 'Bogra' },
  Jashore: { alias: 'Jessore' },
  Khulna: { at: 'Sonadanga' },
  Rajshahi: { at: 'Boalia' },
  Joypurhat: { at: 'Joypurhat S' },
};
/** The big Bangladeshi cities, which also get a dot on the globe. */
const BD_MAJOR = ['Dhaka', 'Chattogram', 'Sylhet', 'Khulna', 'Rajshahi'];

const slugify = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function build(): Place[] {
  const dhaka = CITIES.find((c) => c.name === 'Dhaka')!;
  const districts = [...new Map(BD_LOCATIONS.map((l) => [l.district, l.districtBn]))].map(([district, districtBn]): Place => {
    const fix = DISTRICT[district] ?? {};
    const name = fix.name ?? district;
    const rows = BD_LOCATIONS.filter((l) => l.district === district);
    // a district is timed from its main town
    const at = district === 'Dhaka' ? dhaka : rows.find((l) => (fix.at ? l.name === fix.at : /sadar/i.test(l.name)))!;
    return { slug: slugify(name), name, nameBn: fix.nameBn ?? districtBn, alias: fix.alias, country: 'Bangladesh', lat: at.lat, lon: at.lon, tz: 'Asia/Dhaka', major: BD_MAJOR.includes(district) };
  });
  const world = CITIES.filter((c) => c.country !== 'Bangladesh').map((c): Place => {
    const name = c.name === 'Maldives (Male)' ? 'Malé' : c.name;
    return { slug: slugify(name), name, country: c.country, lat: c.lat, lon: c.lon, tz: TZ_BY_CITY[c.name] ?? TZ_BY_COUNTRY[c.country], major: true };
  });
  const all = [...districts, ...world];
  const count = new Map<string, number>();
  all.forEach((p) => count.set(p.slug, (count.get(p.slug) ?? 0) + 1));
  return all.map((p) => (count.get(p.slug)! > 1 ? { ...p, slug: `${p.slug}-${slugify(p.country)}` } : p));
}

export const PLACES = build();
export const MAJOR_PLACES = PLACES.filter((p) => p.major);
const BY_SLUG = new Map(PLACES.map((p) => [p.slug, p]));
export const placeBySlug = (slug: string) => BY_SLUG.get(slug);

export const placeName = (p: { name: string; nameBn?: string }, language: string) => (language === 'bn' && p.nameBn ? p.nameBn : p.name);

/** "of" and "in" a place in Bangla: ঢাকার / ঢাকায়, সিলেটের / সিলেটে, রাজশাহীর / রাজশাহীতে. */
export function banglaCases(name: string): { of: string; in: string } {
  if (/ও$/.test(name)) return { of: `${name}য়ের`, in: `${name}য়ে` };
  if (/[াঁ]$/.test(name)) return { of: `${name}র`, in: `${name}য়` };
  if (/[িীুূেো]$/.test(name)) return { of: `${name}র`, in: `${name}তে` };
  return { of: `${name}ের`, in: `${name}ে` };
}

const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
export const nearbyPlaces = (p: Place, n = 9) => PLACES.filter((x) => x !== p).sort((a, b) => km(p, a) - km(p, b)).slice(0, n);

/* ───────── time in another time zone ───────── */

type Parts = { year: number; month: number; day: number; hour: number; minute: number; second: number };
const partFmt = new Map<string, Intl.DateTimeFormat>();
/** The date and clock on the wall in a time zone. */
export function partsIn(d: Date, tz: string): Parts {
  let f = partFmt.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
    partFmt.set(tz, f);
  }
  const o = {} as Record<string, number>;
  for (const p of f.formatToParts(d)) o[p.type] = Number(p.value);
  return o as unknown as Parts;
}
export const minutesIn = (d: Date, tz: string) => { const p = partsIn(d, tz); return p.hour * 60 + p.minute + p.second / 60; };

const clockFmt = new Map<string, Intl.DateTimeFormat>();
/** Same look as formatPrayerTime, but in the given time zone. */
export function clockIn(d: Date, tz: string, use24 = false): string {
  const key = `${tz}|${use24}`;
  let f = clockFmt.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', use24 ? { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : { timeZone: tz, hour: 'numeric', minute: '2-digit' });
    clockFmt.set(key, f);
  }
  return f.format(d).replace(/\u202f/g, ' ');
}

export const deviceTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

/** Minutes that a time zone is ahead of another one right now. */
export function offsetBetween(tz: string, from: string, d: Date): number {
  const a = partsIn(d, tz), b = partsIn(d, from);
  return Math.round((Date.UTC(a.year, a.month - 1, a.day, a.hour, a.minute) - Date.UTC(b.year, b.month - 1, b.day, b.hour, b.minute)) / 60000);
}

/* ───────── prayer times at a place ───────── */

export interface Spot { lat: number; lon: number; tz: string }
export interface Rules { method?: CalculationMethodId; madhab?: MadhabId }
export type SlotKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export const SLOTS: SlotKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** Times for the date it is at that place now, plus `add` days. */
export function timesAt(s: Spot, now: Date, add = 0, r: Rules = {}): PrayerTimesResult {
  const p = partsIn(now, s.tz);
  return calculatePrayerTimes(s.lat, s.lon, new Date(p.year, p.month - 1, p.day + add, 12), r.method, r.madhab);
}

export interface Status { times: PrayerTimesResult; current: SlotKey; next: SlotKey; nextAt: Date }
export function statusAt(s: Spot, now: Date, r: Rules = {}): Status {
  const times = timesAt(s, now, 0, r), t = now.getTime();
  let i = -1;
  SLOTS.forEach((k, n) => { if (t >= times[k].getTime()) i = n; });
  if (i === -1) {
    // far north in summer, Isha can start after midnight, so last night's Maghrib is still running
    const lastIsha = timesAt(s, now, -1, r).isha;
    return t < lastIsha.getTime() ? { times, current: 'maghrib', next: 'isha', nextAt: lastIsha } : { times, current: 'isha', next: 'fajr', nextAt: times.fajr };
  }
  if (i === 5) return { times, current: 'isha', next: 'fajr', nextAt: timesAt(s, now, 1, r).fajr };
  return { times, current: SLOTS[i], next: SLOTS[i + 1], nextAt: times[SLOTS[i + 1]] };
}

/** Times on the 1st and 15th of every month, to show how the day changes through the year. */
export function yearTimes(p: Spot, year: number, r: Rules = {}) {
  return Array.from({ length: 24 }, (_, i) => {
    const month = Math.floor(i / 2) + 1, day = i % 2 ? 15 : 1;
    return { month, day, times: calculatePrayerTimes(p.lat, p.lon, new Date(year, month - 1, day, 12), r.method, r.madhab) };
  });
}
