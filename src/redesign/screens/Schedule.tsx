import { useEffect, useMemo, useRef, useState } from 'react';
import { toBlob } from 'html-to-image';
import { CALCULATION_METHODS, calculatePrayerTimes, type PrayerTimesResult } from '../../services/prayerService';
import { gregorianToHijri, hijriToGregorian, HIJRI_MONTHS } from '../../services/hijriService';
import { isNativePlatform } from '../../services/platformService';
import { useStore } from '../../store/useStore';
import { useTranslation } from '../../i18n/useTranslation';
import { shareImage } from '../../lib/shareFile';
import { Icon } from '../icons';
import { Pic } from '../pics';
import { PageHead, Segmented, Switch } from '../shared';
import { localeFor, shortDay, useFormatTime, useNow, usePrayerNames, useToast } from '../lib';

type Plan = 'month' | 'ramadan';
type Column = { head: string; at: keyof PrayerTimesResult; strong?: boolean };
/** How far the month arrows go; the Hijri tables do not cover every year. */
const FAR = 60;

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export function ScheduleScreen() {
  const { t, language } = useTranslation();
  const toast = useToast();
  const now = useNow(60000);
  const names = usePrayerNames();
  const fmt = useFormatTime();
  const location = useStore((s) => s.location);
  const method = useStore((s) => s.calculationMethod);
  const madhab = useStore((s) => s.madhab);
  const adj = useStore((s) => s.hijriAdjustment);
  const [plan, setPlan] = useState<Plan>('month');
  const [offset, setOffset] = useState(0);
  const [show, setShow] = useState({ hijri: true, suhoor: true, sunrise: true });
  const [making, setMaking] = useState(false);
  const wide = useRef<HTMLDivElement>(null);
  const locale = localeFor(language);
  const ramadan = plan === 'ramadan';
  const today = now.toDateString();

  const { days, title, range } = useMemo(() => {
    const at = new Date(today);
    const hijriMonth = (d: Date) => { const h = gregorianToHijri(d, adj); return { ...h, name: h.monthName[language] }; };
    if (ramadan) {
      const h = gregorianToHijri(at, adj);
      const year = h.month > 9 ? h.year + 1 : h.year;
      const first = addDays(hijriToGregorian(year, 9, 1), -adj);
      const after = addDays(hijriToGregorian(year, 10, 1), -adj);
      const days = Array.from({ length: Math.round((after.getTime() - first.getTime()) / 86400000) }, (_, i) => addDays(first, i));
      const long = (d: Date, year?: 'numeric') => d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year });
      return { days, title: `${HIJRI_MONTHS[9][language]} ${year}`, range: t('ui.table.range', { a: long(days[0]), b: long(days[days.length - 1], 'numeric') }) };
    }
    const first = new Date(at.getFullYear(), at.getMonth() + offset, 1);
    const days = Array.from({ length: new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate() }, (_, i) => addDays(first, i));
    const a = hijriMonth(days[0]), b = hijriMonth(days[days.length - 1]);
    return { days, title: first.toLocaleDateString(locale, { month: 'long', year: 'numeric' }), range: t('ui.table.range', { a: a.name, b: `${b.name} ${b.year}` }) };
  }, [ramadan, offset, adj, language, locale, today, t]);

  const times = useMemo(
    () => (location ? days.map((d) => calculatePrayerTimes(location.lat, location.lon, new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12), method, madhab)) : []),
    [days, location, method, madhab],
  );

  // draw the full-width copy, turn it into a picture, then take it away again
  useEffect(() => {
    if (!making || !wide.current) return;
    let gone = false;
    (async () => {
      try {
        await document.fonts?.ready;
        const blob = await toBlob(wide.current!, { pixelRatio: 2, backgroundColor: '#ffffff' });
        if (!blob) throw new Error('no picture');
        const done = await shareImage(blob, `falah-${ramadan ? 'ramadan' : `${days[0].getFullYear()}-${String(days[0].getMonth() + 1).padStart(2, '0')}`}.png`, title);
        if (!gone && done === 'saved') toast(t('ui.table.saved'));
      } catch {
        if (!gone) toast(t('ui.table.failed'));
      } finally {
        if (!gone) setMaking(false);
      }
    })();
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [making]);

  if (!location) return null;
  const columns: Column[] = [
    ...(ramadan || show.suhoor ? [{ head: t('ui.table.suhoor'), at: 'imsak', strong: true } as Column] : []),
    { head: names.fajr, at: 'fajr' },
    ...(show.sunrise ? [{ head: names.sunrise, at: 'sunrise' } as Column] : []),
    { head: names.dhuhr, at: 'dhuhr' },
    { head: names.asr, at: 'asr' },
    { head: ramadan ? t('ui.table.iftar') : names.maghrib, at: 'maghrib', strong: ramadan },
    { head: names.isha, at: 'isha' },
  ];
  const short = (d: Date) => fmt(d).replace(/ [AP]M$/, '');
  const hijriCol = !ramadan && show.hijri;

  const sheet = (copy: boolean) => (
    <section className={`fl-card sheet ${copy ? 'wide' : ''}`} ref={copy ? wide : undefined}>
      <header>
        <Pic name="skyline" className="skyline" eager />
        <div><h2>{title}</h2><p>{location.name}. {range}</p></div>
        <div className="br">{t('common.appName')}<small>{t('ui.table.brand')}</small></div>
      </header>
      <div className="scr">
        <table>
          <thead><tr>
            <th>{t(ramadan ? 'ui.table.fast' : 'ui.table.date')}</th><th>{t(ramadan ? 'ui.table.date' : 'ui.table.day')}</th>
            {hijriCol && <th className="hj">{t('ui.table.hijri')}</th>}
            {columns.map((c) => <th key={c.at}>{c.head}</th>)}
          </tr></thead>
          <tbody>
            {days.map((d, i) => {
              const weekday = shortDay(d, locale);
              const h = gregorianToHijri(d, adj);
              return (
                <tr key={d.getTime()} className={sameDay(d, now) ? 'td' : d.getDay() === 5 ? 'fr' : ''}>
                  <td>{(ramadan ? i + 1 : d.getDate()).toLocaleString(locale)}</td>
                  <td>{ramadan ? <><span className="wd">{weekday} </span>{d.toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</> : weekday}</td>
                  {hijriCol && <td className="hj">{h.day.toLocaleString(locale)}<span> {h.monthName[language]}</span></td>}
                  {columns.map((c) => <td key={c.at} className={c.strong ? 'hi' : ''}>{short(times[i][c.at])}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <footer>
        {CALCULATION_METHODS.find((m) => m.id === method)?.name}, {t(madhab === 'Hanafi' ? 'ui.table.hanafi' : 'ui.table.standard')}. {t('ui.table.friday')} {t(ramadan ? 'ui.table.noteRamadan' : 'ui.table.noteMonth')}
      </footer>
    </section>
  );
  const option = (key: keyof typeof show, label: string) => (
    <div className="fl-row"><div className="lt"><b>{label}</b></div><Switch label={label} checked={show[key]} onChange={(v) => setShow((s) => ({ ...s, [key]: v }))} /></div>
  );

  return (
    <>
      <PageHead title={t('ui.nav.schedule')} subtitle={t('ui.table.sub')}>
        <Segmented label={t('ui.nav.schedule')} value={plan} onChange={setPlan} options={[{ value: 'month', label: t('ui.table.month') }, { value: 'ramadan', label: t('ui.table.ramadan') }]} />
      </PageHead>
      <div className={`tt ${ramadan ? 'rm' : ''}`}>
        {sheet(false)}
        <aside>
          <section className="fl-card tt-do">
            {!isNativePlatform() && <button type="button" className="fl-btn" onClick={() => window.print()}><Icon name="schedule" />{t('ui.table.print')}</button>}
            <button type="button" className={`fl-btn ${isNativePlatform() ? '' : 'ghost'}`} disabled={making} onClick={() => setMaking(true)}><Icon name="share" />{t(making ? 'ui.table.preparing' : 'ui.table.image')}</button>
          </section>
          {!ramadan && (
            <div className="fl-card tt-nav">
              <button type="button" className="fl-iconbtn" aria-label={t('ui.table.prev')} disabled={offset <= -FAR} onClick={() => setOffset((o) => o - 1)}><Icon name="back" className="fl-ico fl-flip" /></button>
              <b aria-live="polite">{title}</b>
              <button type="button" className="fl-iconbtn" aria-label={t('ui.table.next')} disabled={offset >= FAR} onClick={() => setOffset((o) => o + 1)}><Icon name="chev" className="fl-ico fl-flip" /></button>
            </div>
          )}
          <h2 className="fl-sh">{t('ui.table.show')}</h2>
          <section className="fl-card">
            {!ramadan && <>{option('hijri', t('ui.table.hijriDate'))}{option('suhoor', t('ui.table.suhoorEnd'))}</>}
            {option('sunrise', t('ui.table.sunrise'))}
          </section>
        </aside>
      </div>
      {making && <div className="off-screen" aria-hidden="true">{sheet(true)}</div>}
    </>
  );
}
