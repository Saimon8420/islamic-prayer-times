import { useState } from 'react';
import { CALCULATION_METHODS, calculateDistanceToMakkah, calculateQibla } from '../../services/prayerService';
import { useStore } from '../../store/useStore';
import { useTranslation } from '../../i18n/useTranslation';
import { clockIn, deviceTz, nearbyPlaces, offsetBetween, partsIn, placeBySlug, placeName, PLACES, SLOTS, statusAt, timesAt, yearTimes, type Place } from '../../lib/places';
import { PATH, placePath, placesPath } from '../../lib/routes';
import { Icon } from '../icons';
import { Link } from '../Link';
import { navigate } from '../router';
import { Pic } from '../pics';
import { PageHead } from '../shared';
import { RamadanAtPlace } from '../Ramadan';
import { localeFor, shortDay, useMinute, usePrayerNames, useRules, useToast } from '../lib';

/** Prayer times for one city, in that city's own time. Works without a saved location. */
export function PlaceScreen({ slug }: { slug: string }) {
  const { t, language } = useTranslation();
  const now = useMinute();
  const names = usePrayerNames();
  const rules = useRules();
  const toast = useToast();
  const use24 = useStore((s) => s.use24HourFormat);
  const location = useStore((s) => s.location);
  const setLocation = useStore((s) => s.setLocation);
  const compared = useStore((s) => s.exploreCities);
  const setCompared = useStore((s) => s.setExploreCities);
  const p = placeBySlug(slug)!;
  const city = placeName(p, language), locale = localeFor(language);
  const status = statusAt(p, now, rules);
  const clock = (d: Date) => clockIn(d, p.tz, use24);
  const short = (d: Date) => clock(d).replace(/ [AP]M$/, '');
  const here = partsIn(now, p.tz);
  const date = new Date(here.year, here.month - 1, here.day);
  const week = Array.from({ length: 7 }, (_, i) => ({ d: new Date(here.year, here.month - 1, here.day + i), times: timesAt(p, now, i, rules) }));
  const year = yearTimes(p, here.year, rules);
  const deg = Math.round(calculateQibla(p.lat, p.lon));

  // Falah shows times in the phone's own time zone, so a far-away city belongs in Explore instead
  const sameClock = offsetBetween(p.tz, deviceTz(), now) === 0;
  const already = !!location && Math.abs(location.lat - p.lat) < 0.01 && Math.abs(location.lon - p.lon) < 0.01;
  const use = () => { setLocation({ lat: p.lat, lon: p.lon, name: `${city}, ${p.country}` }); toast(t('ui.place.used', { city })); };
  const compare = () => { if (!compared.includes(slug)) setCompared([...compared, slug]); navigate(PATH.explore); };

  const head = (first: string, second?: string) => <thead><tr><th>{first}</th>{second && <th>{second}</th>}{SLOTS.map((k) => <th key={k}>{names[k]}</th>)}</tr></thead>;
  const faq: [string, string][] = [
    [t('ui.place.q1', { city }), t('ui.place.a1', { fajr: clock(status.times.fajr), sunrise: clock(status.times.sunrise) })],
    [t('ui.place.q2', { city }), t('ui.place.a2', { suhoor: clock(status.times.imsak), iftar: clock(status.times.maghrib) })],
    [t('ui.place.q3', { city }), t('ui.place.a3', { deg, km: calculateDistanceToMakkah(p.lat, p.lon).toLocaleString() })],
    [t('ui.place.q4'), t('ui.place.a4', { city, method: CALCULATION_METHODS.find((m) => m.id === rules.method)!.name })],
  ];

  return (
    <>
      <nav className="crumb" aria-label={t('ui.place.crumb')}><Link to="/">{t('common.appName')}</Link> / <Link to={placesPath(language)}>{t('ui.place.crumb')}</Link> / {city}</nav>
      <PageHead title={t('ui.place.title', { city })} subtitle={t('ui.place.sub', { date: date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), time: clock(now), city })}>
        {sameClock ? !already && <button type="button" className="fl-btn" onClick={use}><Icon name="pin" />{t('ui.place.use', { city })}</button>
          : <button type="button" className="fl-btn" onClick={compare}><Icon name="explore" />{t('ui.place.compare')}</button>}
      </PageHead>
      <div className="fl-card six2">
        {SLOTS.map((k) => <div key={k} className={k === status.current ? 'on' : ''}><Pic name={`wide-${k}`} eager /><small>{names[k]}</small><b className="tnum ltr">{clock(status.times[k])}</b></div>)}
      </div>
      <div className="cp">
        <section className="fl-card plain-sheet">
          <h2>{t('ui.place.week')}</h2>
          <div className="scr"><table>
            {head(t('ui.table.date'), t('ui.table.day'))}
            <tbody>{week.map(({ d, times }) => <tr key={d.getTime()}><td>{d.toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</td><td>{shortDay(d, locale)}</td>{SLOTS.map((k) => <td key={k}>{short(times[k])}</td>)}</tr>)}</tbody>
          </table></div>
        </section>
        <div className="col">
          <section className="fl-card qa">{faq.map(([q, a], i) => <details key={i} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</section>
          <section className="fl-card near"><h2>{t('ui.place.near')}</h2><PlaceLinks places={nearbyPlaces(p)} /></section>
        </div>
      </div>
      {p.nameBn && <RamadanAtPlace place={p} now={now} />}
      <h2 className="fl-sh">{t('ui.place.year', { city })}</h2>
      <section className="fl-card plain-sheet">
        <div className="scr"><table>
          {head(t('ui.table.date'))}
          <tbody>{year.map(({ month, day, times }) => <tr key={`${month}-${day}`}><td>{new Date(here.year, month - 1, day).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</td>{SLOTS.map((k) => <td key={k}>{short(times[k])}</td>)}</tr>)}</tbody>
        </table></div>
      </section>
    </>
  );
}

function PlaceLinks({ places }: { places: Place[] }) {
  const { language } = useTranslation();
  return <div className="links">{places.map((x) => <Link key={x.slug} to={placePath(x.slug, language)}>{placeName(x, language)}</Link>)}</div>;
}

export function PlacesScreen() {
  const { t, language } = useTranslation();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const found = PLACES.filter((p) => !q || [p.name, p.nameBn, p.alias, p.country].some((x) => x?.toLowerCase().includes(q)));
  const sorted = (list: Place[]) => list.sort((a, b) => placeName(a, language).localeCompare(placeName(b, language), language));
  const bd = sorted(found.filter((p) => p.country === 'Bangladesh')), world = sorted(found.filter((p) => p.country !== 'Bangladesh'));
  return (
    <>
      <PageHead title={t('ui.cities.pages')} subtitle={t('ui.place.listSub')} />
      <input className="find" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('ui.cities.search')} aria-label={t('ui.cities.search')} />
      {bd.length > 0 && <><h2 className="fl-sh">{t('ui.place.bd')}</h2><section className="fl-card near"><PlaceLinks places={bd} /></section></>}
      {world.length > 0 && <><h2 className="fl-sh">{t('ui.place.world')}</h2><section className="fl-card near"><PlaceLinks places={world} /></section></>}
      {found.length === 0 && <p className="find-none">{t('ui.cities.none')}</p>}
    </>
  );
}
