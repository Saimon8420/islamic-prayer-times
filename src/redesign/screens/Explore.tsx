import { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { useStore } from '../../store/useStore';
import { useTranslation } from '../../i18n/useTranslation';
import { clockIn, deviceTz, minutesIn, offsetBetween, partsIn, placeBySlug, placeName, PLACES, SLOTS, statusAt, timesAt, type Place, type Rules, type SlotKey, type Spot } from '../../lib/places';
import { PATH } from '../../lib/routes';
import { CityPic } from '../CityPic';
import { Icon } from '../icons';
import { Link } from '../Link';
import { navigate } from '../router';
import { PageHead, Segmented } from '../shared';
import { DAY_COLOURS, localeFor, useDuration, useMinute, usePrayerNames, useRules } from '../lib';
import { GlobeView } from './Globe';

export function ExploreScreen({ view }: { view?: 'globe' }) {
  const { t } = useTranslation();
  return (
    <>
      <PageHead title={t('ui.nav.explore')} subtitle={t(view ? 'ui.globe.sub' : 'ui.cities.sub')}>
        <Segmented
          label={t('ui.nav.explore')}
          value={view ?? 'cities'}
          onChange={(v) => navigate(v === 'globe' ? '/explore/globe' : PATH.explore, { replace: true, keepScroll: true })}
          options={[{ value: 'cities', label: t('ui.cities.cities') }, { value: 'globe', label: t('ui.cities.globe') }]}
        />
      </PageHead>
      {view ? <GlobeView /> : <CitiesView />}
    </>
  );
}

/** The day at a place, cut into its prayer times: [part of the day, share of the day in %]. */
function dayParts(spot: Spot, now: Date, rules: Rules): [number, number][] {
  const start = now.getTime() - minutesIn(now, spot.tz) * 60000;
  const pct = (d: Date) => Math.min(100, Math.max(0, (d.getTime() - start) / 864000));
  const today = timesAt(spot, now, 0, rules);
  // far north, last night's Isha can start after midnight
  const cuts: [number, number][] = [[4, 0], [5, pct(timesAt(spot, now, -1, rules).isha)], ...SLOTS.map((k, i): [number, number] => [i, pct(today[k])])];
  return cuts.map(([part, from], i): [number, number] => [part, (cuts[i + 1]?.[1] ?? 100) - from]).filter(([, width]) => width > 0);
}

interface Row extends Spot { key: string; art: string; name: string; sub: string; mine: boolean }

/** The listed city closest to a saved location, for its picture. */
const cityAt = (l: { lat: number; lon: number }) => {
  const away = (p: Place) => Math.hypot(p.lat - l.lat, p.lon - l.lon);
  const p = PLACES.reduce((a, b) => (away(b) < away(a) ? b : a));
  return away(p) < 0.3 ? p.slug : 'other';
};

function CitiesView() {
  const { t, language } = useTranslation();
  const now = useMinute();
  const names = usePrayerNames();
  const rules = useRules();
  const dur = useDuration();
  const use24 = useStore((s) => s.use24HourFormat);
  const location = useStore((s) => s.location);
  const slugs = useStore((s) => s.exploreCities);
  const [prayer, setPrayer] = useState<SlotKey>('maghrib');
  const [picking, setPicking] = useState(false);
  const home = deviceTz();
  const locale = localeFor(language);
  const partName = (k: SlotKey) => (k === 'sunrise' ? t('ui.cities.morning') : names[k]);
  const list = (items: string[]) => new Intl.ListFormat(locale, { type: 'conjunction' }).format(items);

  const rows = useMemo((): Row[] => {
    const at = new Date();
    const cities = slugs
      .map(placeBySlug)
      .filter((p): p is Place => !!p && !(location && Math.abs(p.lat - location.lat) < 0.3 && Math.abs(p.lon - location.lon) < 0.3))
      .sort((a, b) => offsetBetween(b.tz, 'UTC', at) - offsetBetween(a.tz, 'UTC', at))
      .map((p) => ({ key: p.slug, art: p.slug, name: placeName(p, language), sub: p.country, mine: false, lat: p.lat, lon: p.lon, tz: p.tz }));
    return location ? [{ key: 'me', art: cityAt(location), name: location.name.split(',')[0], sub: t('ui.cities.yours'), mine: true, lat: location.lat, lon: location.lon, tz: home }, ...cities] : cities;
  }, [slugs, location, language, home, t]);

  const states = rows.map((r) => ({ row: r, status: statusAt(r, now, rules), parts: dayParts(r, now, rules) }));
  const groups = new Map<SlotKey, string[]>();
  states.forEach(({ row, status }) => groups.set(status.current, [...(groups.get(status.current) ?? []), row.name]));

  // "it is <b>Asr</b> in Dhaka and Jakarta; it is <b>morning</b> in London"
  const sentence = [...groups].map(([k, cities], i) => {
    const [before, after] = t('ui.cities.sayPrayer', { prayer: '\u0001', cities: list(cities) }).split('\u0001');
    return <span key={k}>{i > 0 && t('ui.cities.sep')}{before}<b>{k === 'sunrise' && language === 'en' ? 'morning' : partName(k)}</b>{after}</span>;
  });
  const [sayStart, sayEnd] = t('ui.cities.say', { list: '\u0001' }).split('\u0001');
  const dayIndex = (tz: string) => { const p = partsIn(now, tz); return Date.UTC(p.year, p.month - 1, p.day); };

  return (
    <>
      {rows.length > 0 && <p className="say">{sayStart}{sentence}{sayEnd}</p>}
      <div className="pick" role="group" aria-label={t('ui.cities.showTime')}>
        <span>{t('ui.cities.showTime')}</span>
        {SLOTS.map((k) => <button key={k} type="button" className="fl-chip" aria-pressed={prayer === k} onClick={() => setPrayer(k)}>{names[k]}</button>)}
      </div>
      <div className="fl-card cities">
        <div className="cr h">
          <span>{t('ui.cities.city')}</span><span>{t('ui.cities.there')}</span>
          <div className="ax"><span>{t('ui.cities.midnight')}</span><span>{use24 ? '06:00' : '6 AM'}</span><span>{t('ui.cities.midday')}</span><span>{use24 ? '18:00' : '6 PM'}</span><span>{t('ui.cities.midnight')}</span></div>
          <span>{t('ui.cities.now')}</span><span className="pt">{t('ui.cities.prayerThere', { prayer: names[prayer] })}</span>
        </div>
        {states.map(({ row: r, status: s, parts }) => {
          const diff = dayIndex(r.tz) - dayIndex(home);
          return (
            <div key={r.key} className={`cr ${r.mine ? 'me' : ''}`}>
              <div className="n"><CityPic slug={r.art} now={now.getTime()} times={s.times} /><div><b>{r.name}</b><small>{r.sub}</small></div></div>
              <div className="ck tnum"><span className="ltr">{clockIn(now, r.tz, use24)}</span><small>{t(diff < 0 ? 'ui.cities.yesterday' : diff > 0 ? 'ui.cities.tomorrow' : 'ui.cities.today')}</small></div>
              <div className="st">
                <div className="day" role="img" aria-label={t('ui.cities.fullDay', { city: r.name })}>
                  {parts.map(([part, width], i) => <s key={i} className={SLOTS[part] === prayer ? 'sel' : ''} style={{ width: `${width}%`, background: DAY_COLOURS[part] }} />)}
                  <u style={{ insetInlineStart: `${minutesIn(now, r.tz) / 14.4}%` }} />
                </div>
              </div>
              <div className="nw">
                <b><i style={{ background: DAY_COLOURS[SLOTS.indexOf(s.current)] }} />{partName(s.current)}</b>
                <small>{t('ui.cities.nextIn', { prayer: names[s.next], time: dur(s.nextAt.getTime() - now.getTime()) })}</small>
              </div>
              <div className="pt">
                <b className="tnum"><span className="ltr">{clockIn(s.times[prayer], r.tz, use24)}</span></b>
                {!r.mine && <small>{t('ui.cities.forYou', { time: clockIn(s.times[prayer], home, use24) })}</small>}
              </div>
            </div>
          );
        })}
        <div className="keyz">
          {SLOTS.map((k, i) => <span key={k}><i style={{ background: DAY_COLOURS[i] }} />{partName(k)}</span>)}
          <span><i className="mark" />{t('ui.cities.thereNow')}</span>
        </div>
      </div>
      <div className="cities-more">
        <button type="button" className="fl-btn ghost" onClick={() => setPicking(true)}><Icon name="plus" />{t('ui.cities.add')}</button>
        <Link to={PATH.places} className="fl-btn ghost"><Icon name="pin" />{t('ui.cities.pages')}</Link>
      </div>
      <CityPicker open={picking} onOpenChange={setPicking} />
    </>
  );
}

function CityPicker({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t, language } = useTranslation();
  const chosen = useStore((s) => s.exploreCities);
  const setChosen = useStore((s) => s.setExploreCities);
  const [query, setQuery] = useState('');
  const [first, setFirst] = useState(chosen);
  const close = (v: boolean) => { if (!v) { setQuery(''); setFirst(chosen); } onOpenChange(v); };

  const q = query.trim().toLowerCase();
  // chosen cities come first, but a row must not jump away while it is being tapped
  const found = PLACES
    .filter((p) => (q ? [p.name, p.nameBn, p.alias, p.country].some((x) => x?.toLowerCase().includes(q)) : p.major || first.includes(p.slug)))
    .sort((a, b) => Number(first.includes(b.slug)) - Number(first.includes(a.slug)) || a.name.localeCompare(b.name));

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-[85dvh] max-w-md flex-col rounded-2xl max-sm:w-[calc(100%-24px)]">
        <DialogHeader className="text-start sm:text-start">
          <DialogTitle>{t('ui.cities.choose')}</DialogTitle>
          <DialogDescription>{t('ui.cities.chooseSub')}</DialogDescription>
        </DialogHeader>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('ui.cities.search')} aria-label={t('ui.cities.search')}
          className="h-11 w-full shrink-0 rounded-xl border border-input bg-background px-3.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm" />
        <ul className="-mx-2 min-h-[200px] flex-1 overflow-y-auto">
          {found.map((p) => {
            const on = chosen.includes(p.slug);
            return (
              <li key={p.slug}>
                <button type="button" aria-pressed={on} onClick={() => setChosen(on ? chosen.filter((x) => x !== p.slug) : [...chosen, p.slug])}
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-start hover:bg-muted focus-visible:bg-muted focus-visible:outline-none">
                  <span className="min-w-0 flex-1"><b className="block text-[15px] font-bold">{placeName(p, language)}</b><span className="text-[13px] text-muted-foreground">{p.country}</span></span>
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}>{on && <Icon name="check" className="h-3.5 w-3.5" />}</span>
                </button>
              </li>
            );
          })}
          {found.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">{t('ui.cities.none')}</li>}
        </ul>
        <button type="button" className="h-12 shrink-0 rounded-full bg-foreground text-sm font-extrabold text-background" onClick={() => close(false)}>{t('ui.cities.done')}</button>
      </DialogContent>
    </Dialog>
  );
}
