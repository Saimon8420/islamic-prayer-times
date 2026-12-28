import { useMemo } from 'react';
import { CALCULATION_METHODS } from '../services/prayerService';
import { useStore } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';
import { deviceTz, partsIn, placeName, type Place } from '../lib/places';
import { DIVISIONS, FASTS, fastingFaq, fastOn, fastsAt, ramadanAt, ramadanWords, rangeText, speakerFor, startText, yearText, type Speaker } from '../lib/ramadan';
import { PATH, placePath, placesPath } from '../lib/routes';
import { Link } from './Link';
import { localeFor, useRules } from './lib';

/** The coming Ramadan and the words for it. Changes with the day, not with every tick of the clock. */
function useRamadan(now: Date, tz: string) {
  const { t, language } = useTranslation();
  const use24 = useStore((s) => s.use24HourFormat);
  const adjustment = useStore((s) => s.hijriAdjustment);
  const p = partsIn(now, tz), day = Date.UTC(p.year, p.month - 1, p.day);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ramadan = useMemo(() => ramadanAt(now, tz, adjustment), [day, tz, adjustment]);
  const speaker = useMemo(() => speakerFor(t as Speaker['t'], language, localeFor(language), tz, use24), [t, language, tz, use24]);
  return { ramadan, speaker, short: speaker.short };
}

const Questions = ({ items, one }: { items: [string, string][]; one?: boolean }) => (
  <div className={one ? 'ask one' : 'ask'}>{items.map(([q, a]) => <div key={q}><h3>{q}</h3><p>{a}</p></div>)}</div>
);

/** All 30 fasts for one district, then the questions people ask about them. */
export function RamadanAtPlace({ place, now }: { place: Place; now: Date }) {
  const { t } = useTranslation();
  const rules = useRules();
  const { ramadan, speaker, short } = useRamadan(now, place.tz);
  const fasts = useMemo(() => fastsAt(place, ramadan, rules), [place, ramadan, rules]);
  const words = useMemo(() => ramadanWords(place, ramadan, speaker, CALCULATION_METHODS.find((m) => m.id === rules.method)!.name, rules), [place, ramadan, speaker, rules]);
  const n = (x: number) => x.toLocaleString(speaker.locale);
  return (
    <>
      <section className="fl-card plain-sheet rmd">
        <h2>{words.title}</h2>
        <p className="lead">{words.lead}</p>
        <div className="tens">
          {[0, 10, 20].map((k) => {
            const part = fasts.slice(k, k + 10);
            return (
              <div key={k}>
                <div className="hd"><h3>{t('ui.ramadan.fasts', { a: n(k + 1), b: n(k + 10) })}</h3><p>{rangeText(part[0].date, part[9].date, speaker)}</p></div>
                <div className="scr"><table>
                  <thead><tr><th>{t('ui.table.fast')}</th><th>{t('ui.table.date')}</th><th>{t('ui.ramadan.suhoor')}</th><th>{t('ui.ramadan.iftar')}</th></tr></thead>
                  <tbody>{part.map((f) => (
                    <tr key={f.n} className={f.n === ramadan.today ? 'now' : f.date.getDay() === 5 ? 'juma' : ''}>
                      <td>{n(f.n)}</td>
                      <td><b>{f.date.toLocaleDateString(speaker.locale, { day: 'numeric', month: 'long' })}</b><small>{f.date.toLocaleDateString(speaker.locale, { weekday: 'long' })}</small></td>
                      <td>{short(f.times.imsak)}</td><td>{short(f.times.maghrib)}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
              </div>
            );
          })}
        </div>
      </section>
      <section className="fl-card plain-sheet rmd"><Questions items={words.faq} /></section>
    </>
  );
}

/** On the Fasting page: the big cities of Bangladesh for people there, and the usual questions for everyone. */
export function RamadanOnFasting({ now }: { now: Date }) {
  const { t, language } = useTranslation();
  const rules = useRules();
  const { ramadan, speaker, short } = useRamadan(now, 'Asia/Dhaka');
  const rows = useMemo(() => DIVISIONS.map((p) => ({ p, a: fastOn(p, ramadan, 1, rules), z: fastOn(p, ramadan, FASTS, rules) })), [ramadan, rules]);
  const questions = <section className="fl-card plain-sheet"><Questions items={fastingFaq(speaker.t)} one /></section>;
  if (deviceTz() !== 'Asia/Dhaka') return <div className="rmd">{questions}</div>;
  const on = (d: Date) => d.toLocaleDateString(speaker.locale, { day: 'numeric', month: 'short' });
  const { a, z } = rows[0];
  return (
    <>
      <h2 className="fl-sh">{t('ui.ramadan.heading', { year: yearText(ramadan, speaker) })} {!ramadan.running && <span>{t('ui.ramadan.expected', { start: startText(ramadan, speaker) })}</span>}</h2>
      <div className="cp rmd-top">
        <section className="fl-card plain-sheet divs">
          <h2>{t('ui.ramadan.divisions')}</h2>
          <div className="scr"><table>
            <thead><tr><th>{t('ui.cities.city')}</th>{[a, z].map((f) => [
              <th key={`s${f.n}`}>{t('ui.ramadan.suhoorOn', { date: on(f.date) })}</th>, <th key={`i${f.n}`}>{t('ui.ramadan.iftarOn', { date: on(f.date) })}</th>,
            ])}</tr></thead>
            <tbody>{rows.map(({ p, a, z }) => (
              <tr key={p.slug}><td><Link to={placePath(p.slug, language)}>{placeName(p, language)}</Link></td><td>{short(a.times.imsak)}</td><td className="if">{short(a.times.maghrib)}</td><td>{short(z.times.imsak)}</td><td className="if">{short(z.times.maghrib)}</td></tr>
            ))}</tbody>
          </table></div>
          <div className="links"><Link to={placesPath(language)}>{t('ui.ramadan.all')}</Link><Link to={PATH.schedule}>{t('ui.ramadan.print')}</Link></div>
        </section>
        {questions}
      </div>
    </>
  );
}
