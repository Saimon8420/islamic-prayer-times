import { lazy, Suspense, useState } from 'react';
import { IslamicOccasionBanner } from '../../components/common/IslamicOccasionBanner';
import { useStore } from '../../store/useStore';
import { useTracker, dayKey, type TrackedPrayer } from '../../store/useTracker';
import { gregorianToHijri, getDaysUntilRamadan, getDaysUntilEidFitr, getDaysUntilEidAdha, isRamadan } from '../../services/hijriService';
import { calculateQibla, calculateDistanceToMakkah } from '../../services/prayerService';
import { selectContextualVerse } from '../../services/verseSelectionService';
import { useTranslation } from '../../i18n/useTranslation';
import { PATH } from '../../lib/routes';
import { Icon } from '../icons';
import { Link } from '../Link';
import { Source } from '../shared';
import { SkyCard, Moon, type PathPoint } from '../SkyCard';
import { period, rowSky } from '../sky';
import { useTheme } from '../../hooks/useTheme';
import arcade from '../../assets/scenes/arcade.svg';
import arcadeDark from '../../assets/scenes/arcade-dark.svg';
import iftarArt from '../../assets/scenes/iftar.svg';
import iftarDark from '../../assets/scenes/iftar-dark.svg';
import { useMinute, usePrayerDay, useFormatTime, useDuration, useToast, localeFor, type PrayerSlot } from '../lib';
import { loadShare } from '../loadShare';

const ShareCardDialog = lazy(() => loadShare().then((m) => ({ default: m.ShareCardDialog })));

const QDIR = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
const QTO = ['N', 'E', 'S', 'W'] as const;

/** A direction in words: within a few degrees "west", a little off "west, slightly north", otherwise "north-west". */
function useDirection() {
  const { t } = useTranslation();
  return (deg: number) => {
    const main = Math.round(deg / 90) % 4, off = ((deg - main * 90 + 540) % 360) - 180;
    if (Math.abs(off) <= 3) return t(`ui.today.dir${QTO[main]}`);
    if (Math.abs(off) > 22.5) return t(`ui.today.dir${QDIR[Math.round(deg / 45) % 8]}`);
    return t('ui.today.leaning', { a: t(`ui.today.dir${QTO[main]}`), b: t(`ui.today.to${QTO[(main + (off > 0 ? 1 : 3)) % 4]}`) });
  };
}

/** A strip of compass, as you would see it when facing the Kaaba. */
function QiblaStrip({ deg }: { deg: number }) {
  const { t } = useTranslation();
  const marks = [];
  for (let d = Math.ceil((deg - 52) / 5) * 5; d <= deg + 52; d += 5) {
    const x = 170 + (d - deg) * 3.1, y = 66 + ((x - 170) / 170) ** 2 * 9, k = (((d % 360) + 360) % 360) / 45, big = Number.isInteger(k);
    if (x < 8 || x > 332) continue;
    marks.push(<path key={d} d={`M${x.toFixed(1)} ${y.toFixed(1)}v${big ? 15 : d % 15 ? 6 : 10}`} className={big ? 'big' : ''} />);
    if (big) marks.push(<text key={`t${d}`} x={Math.min(290, Math.max(50, x))} y={y + 33} textAnchor="middle">{t(`ui.today.at${QDIR[k]}`)}</text>);
  }
  return (
    <svg viewBox="0 0 340 112" aria-hidden="true">
      {marks}
      <g transform="translate(170 38)">
        <path d="M-15 -20L0 -25L15 -20V10L0 16L-15 10Z" fill="#161616" /><path d="M0 -25L15 -20V10L0 16Z" fill="#2b2b2b" />
        <path d="M-15 -12L0 -8.5L15 -12V-7.5L0 -4L-15 -7.5Z" fill="#e3a13b" />
      </g>
      <path d="M170 60l-6 -5h12Z" fill="var(--emerald)" stroke="none" />
    </svg>
  );
}

/** Where the sun stands at each of the times to avoid. */
const AVOID_ART = { rise: ['#fbd9a8', '#a9743f', '#fffbe8', 26, 28], noon: ['#a9d6ef', '#4b9a68', '#fffbe8', 28, 11], set: ['#e98a5f', '#5a2140', '#ffe9b8', 30, 29] } as const;
function AvoidArt({ k }: { k: keyof typeof AVOID_ART }) {
  const [sky, land, sun, x, y] = AVOID_ART[k];
  return <svg viewBox="0 0 56 46" aria-hidden="true"><path d="M0 0H56V46H0Z" fill={sky} /><circle cx={x} cy={y} r="7.5" fill={sun} /><path d="M0 34Q16 29 30 33T56 32V46H0Z" fill={land} /></svg>;
}

/** "4:55 – 5:10 PM": AM/PM is written once when both ends share it. */
const range = (a: string, b: string) => `${a.slice(-3) === b.slice(-3) ? a.replace(/ [AP]M$/, '') : a} – ${b}`;

export function TodayScreen() {
  const { t, language } = useTranslation();
  const now = useMinute();
  const { isDark } = useTheme();
  const direction = useDirection();
  const [offset, setOffset] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareUsed, setShareUsed] = useState(false);
  const viewDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
  const today = usePrayerDay(now);
  const shown = usePrayerDay(viewDate);
  const tomorrow = usePrayerDay(new Date(now.getTime() + 86400000));
  const yesterday = usePrayerDay(new Date(now.getTime() - 86400000));
  const fmt = useFormatTime();
  const dur = useDuration();
  const toast = useToast();
  const locationName = useStore((s) => s.location?.name ?? '');
  const alerts = useStore((s) => s.prayerAlerts);
  const setAlert = useStore((s) => s.setPrayerAlert);
  const notificationsOn = useStore((s) => s.notificationsEnabled);
  const hijriAdj = useStore((s) => s.hijriAdjustment);
  const loc = useStore((s) => s.location);
  const log = useTracker((s) => s.log);
  const togglePrayed = useTracker((s) => s.togglePrayed);

  if (!today || !shown || !tomorrow || !yesterday) return null;
  const locale = localeFor(language);
  const isToday = offset === 0, isFuture = offset > 0;
  const slots = today.slots, t0 = now.getTime();

  // current prayer = the last one that has started; before Fajr it is still last night's Isha
  let ci = -1;
  slots.forEach((s, i) => { if (t0 >= s.time.getTime()) ci = i; });
  // (far north in summer, Isha itself can start after midnight)
  const lateIsha = ci === -1 && t0 < yesterday.slots[5].time.getTime();
  const cur = lateIsha ? slots[4] : ci === -1 ? slots[5] : slots[ci];
  const next = lateIsha ? yesterday.slots[5] : ci === -1 ? slots[0] : ci === 5 ? tomorrow.slots[0] : slots[ci + 1];

  const key = dayKey(viewDate);
  const marks = log[key] ?? {};

  const mark = (p: TrackedPrayer, name: string) => {
    const was = !!marks[p];
    togglePrayed(key, p);
    if (navigator.vibrate) navigator.vibrate(12);
    if (!was) toast(t('ui.today.marked', { prayer: name }));
  };
  const bell = (s: PrayerSlot) => {
    const on = !alerts?.[s.key];
    setAlert(s.key, on);
    toast(on && !notificationsOn ? t('ui.today.alertsNeedOn') : t(on ? 'ui.today.alertOn' : 'ui.today.alertOff', { prayer: s.name }));
  };

  const ds = shown.slots;
  // before Fajr the night in question is the one that began yesterday evening
  const early = t0 < today.times.fajr.getTime();
  const night = early ? yesterday.times : today.times, dawn = early ? today.times.fajr : tomorrow.times.fajr;
  const part = period(t0, slots), byNight = part === 'isha' || part === 'night';
  const nightName = (k: string) => slots.find((s) => s.key === k)!.name;
  const points: PathPoint[] = byNight
    ? [
        { key: 'maghrib', label: nightName('maghrib'), at: night.maghrib.getTime() },
        { key: 'isha', label: nightName('isha'), at: night.isha.getTime() },
        { key: 'middle', label: t('ui.today.pathMiddle'), at: night.midnight.getTime() },
        { key: 'third', label: t('ui.today.pathLastThird'), at: night.lastThird.getTime() },
        { key: 'fajr', label: nightName('fajr'), at: dawn.getTime() },
      ].sort((a, b) => a.at - b.at)
    : slots.map((s) => ({ key: s.key, label: s.name, at: s.time.getTime() }));
  const [rise, set] = byNight ? [night.maghrib.getTime(), dawn.getTime()] : [today.times.sunrise.getTime(), today.times.maghrib.getTime()];
  const nightLen = dawn.getTime() - night.maghrib.getTime();
  const alongNight = (ms: number) => `${Math.min(100, Math.max(0, ((ms - night.maghrib.getTime()) / nightLen) * 100)).toFixed(1)}%`;
  const inNight = t0 >= night.maghrib.getTime() && t0 < dawn.getTime();

  const hijri = gregorianToHijri(viewDate, hijriAdj, isToday ? today.times.maghrib : undefined);
  const hijriText = `${hijri.day} ${hijri.monthName[language === 'en' ? 'en' : language]} ${hijri.year}`;


  // side cards
  const imsak = today.times.imsak.getTime(), iftar = today.times.maghrib.getTime();
  const fasting = t0 >= imsak && t0 < iftar;
  const fastPct = Math.min(1, Math.max(0, (t0 - imsak) / (iftar - imsak)));
  const whole = (s: string) => s.replace(/ /g, '\u00a0'); // never split "2 hr 52 min" over two lines
  const fastLine = fasting ? t('ui.today.iftarIn', { time: whole(dur(iftar - t0)) }) : t0 < imsak ? t('ui.today.suhoorIn', { time: whole(dur(imsak - t0)) }) : t('ui.today.fastOver');
  const qibla = loc ? Math.round(calculateQibla(loc.lat, loc.lon)) : 0;
  const km = loc ? calculateDistanceToMakkah(loc.lat, loc.lon) : 0;
  const hijriNow = gregorianToHijri(now, hijriAdj, today.times.maghrib);
  const verse = selectContextualVerse(now, today.times, hijriNow).verse;
  const occasions = [
    { n: getDaysUntilRamadan(hijriAdj, today.times.maghrib), key: 'ui.today.ramadanIn' as const },
    { n: getDaysUntilEidFitr(hijriAdj, today.times.maghrib), key: 'ui.today.eidFitrIn' as const },
    { n: getDaysUntilEidAdha(hijriAdj, today.times.maghrib), key: 'ui.today.eidAdhaIn' as const },
  ].filter((o) => o.n != null && o.n > 0).sort((a, b) => (a.n ?? 0) - (b.n ?? 0));
  const inRamadan = isRamadan(hijriAdj, today.times.maghrib);
  // the countdown earns its place only when the day is near
  const occ = occasions[0] && (occasions[0].n ?? 99) <= 30 ? occasions[0] : undefined;

  const after = (d: Date, min: number) => new Date(d.getTime() + min * 60000);
  const avoid = [
    { key: 'rise', from: today.times.sunrise, to: after(today.times.sunrise, 15) },
    { key: 'noon', from: after(today.times.dhuhr, -5), to: today.times.dhuhr },
    { key: 'set', from: after(today.times.maghrib, -15), to: today.times.maghrib },
  ] as const;
  const friday = now.getDay() === 5 && t0 < today.times.maghrib.getTime();

  return (
    <div className="fl-today2">
      <SkyCard now={t0} period={part} points={points} rise={rise} set={set} hijriDay={hijriNow.day}>
        <Link to={PATH.settings} className="fl-locbtn" aria-label={`${locationName}. ${t('ui.today.changeLocation')}`}>
          <Icon name="pin" />{locationName}
        </Link>
        <span className="sk-now"><i />{t('ui.today.nowLabel')}</span>
        <div className="fl-now">
          {cur.name}
          {language !== 'ar' && <span className="ar" lang="ar">{cur.arabic}</span>}
        </div>
        <div className="fl-until">
          {(() => {
            const parts = t('ui.today.until', { time: '\u0001', prayer: next.name }).split('\u0001');
            return <>{parts[0]}<b>{dur(next.time.getTime() - t0)}</b>{parts[1]}</>;
          })()}
        </div>
        <div className="sk-acts">
          <div className="sk-chip"><Icon name="bell" />{t('ui.today.nextAt', { prayer: next.name, time: fmt(next.time) })}</div>
          <button type="button" className="sk-chip" onClick={() => { setShareUsed(true); setShareOpen(true); }}><Icon name="share" />{t('share.button')}</button>
        </div>
      </SkyCard>

      <div className="fl-legacy t-occasion"><IslamicOccasionBanner /></div>

      {friday && (
        <section className="fl-card td-fri" aria-label={t('ui.now.friday')}>
          <div className="a"><img src={isDark ? arcadeDark : arcade} alt="" loading="lazy" decoding="async" /><div>{t('ui.now.friday')}<b className="tnum"><span className="ltr">{fmt(today.times.dhuhr)}</span></b><p>{t('ui.now.jumuah')}</p></div></div>
          <div className="c"><a className="act" href="https://al-quran-dev.vercel.app/surah/18" target="_blank" rel="noopener noreferrer">{t('ui.now.kahf')}</a><small>{t('ui.now.opens')}</small></div>
          <div className="c"><b>{t('ui.now.bath')}</b><Source of="Sahih al-Bukhari 877" /><b>{t('ui.now.hour')}</b><Source of="Sahih al-Bukhari 935" /></div>
        </section>
      )}

      <div className="td-g">
        <section className="fl-card td-list" aria-label={t('ui.today.todayTimes')}>
          <div className="t-day">
            <button type="button" className="fl-iconbtn" aria-label={t('ui.today.prevDay')} onClick={() => setOffset((o) => o - 1)}><Icon name="back" className="fl-ico fl-flip" /></button>
            <div className="d">
              <b>{viewDate.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</b>
              <span>{hijriText}</span>
              {!isToday && <div><button type="button" onClick={() => setOffset(0)}>{t('ui.today.backToToday')}</button></div>}
            </div>
            <button type="button" className="fl-iconbtn" aria-label={t('ui.today.nextDay')} onClick={() => setOffset((o) => o + 1)}><Icon name="chev" className="fl-ico fl-flip" /></button>
          </div>
          <div className="fl-plist">
            {ds.map((s, i) => {
              const started = s.time.getTime() <= t0 || offset < 0;
              const isNow = isToday && i === ci;
              const past = isToday ? started && !isNow : offset < 0;
              const end = i < 5 ? ds[i + 1].time : tomorrow.slots[0].time;
              return (
                <div key={s.key} className={`fl-prow ${past ? 'past' : ''} ${isNow ? 'now' : ''}`} style={isNow ? rowSky(s.key) : undefined}>
                  {s.isPrayer ? (
                    <button type="button" className="fl-check" aria-label={t('ui.today.prayedLabel', { prayer: s.name })} aria-pressed={!!marks[s.key as TrackedPrayer]} disabled={!started || isFuture} onClick={() => mark(s.key as TrackedPrayer, s.name)}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                    </button>
                  ) : (
                    <span className="fl-check na" aria-hidden="true"><Icon name="sunrise" /></span>
                  )}
                  <div className="fl-pname">
                    {s.name}
                                        <small>
                      {!s.isPrayer ? t('ui.today.fajrEnds') : isNow ? t('ui.today.ends', { time: fmt(end) }) : language === 'ar' ? t('ui.today.ends', { time: fmt(end) }) : <span className="ar-ui" lang="ar">{s.arabic}</span>}
                    </small>
                  </div>
                  <div className="fl-ptime tnum">{fmt(s.time)}</div>
                  <button type="button" className="fl-bell" aria-label={t('ui.today.alertLabel', { prayer: s.name })} aria-pressed={!!alerts?.[s.key]} onClick={() => bell(s)}>
                    <Icon name={alerts?.[s.key] ? 'bell' : 'bellOff'} />
                  </button>
                  {isNow && <div className="gone" aria-hidden="true"><i style={{ width: `${Math.min(100, ((t0 - s.time.getTime()) / (end.getTime() - s.time.getTime())) * 100).toFixed(1)}%` }} /></div>}
                </div>
              );
            })}
          </div>
        </section>

        <div className="col">
          <Link to={PATH.fasting} className="fl-card td-fast">
            <div className="art">
              <div className="pic" aria-hidden="true">
                <div className={`win ${inNight ? 'night' : fastPct > 0.8 ? 'dusk' : ''}`}><i style={{ top: inNight ? 26 : 14 + fastPct * 82 }} /></div>
                <img src={isDark ? iftarDark : iftarArt} alt="" decoding="async" />
              </div>
              <div className="t">{t('ui.today.fastingToday')}<b>{fastLine}</b></div>
            </div>
            <div className="bd">
              <div className="bar"><i style={{ width: `${fastPct * 100}%` }} /></div>
              <div className="ends">
                <div><small>{t('ui.fasting.suhoorEnds')}</small><b className="tnum"><span className="ltr">{fmt(today.times.imsak)}</span></b></div>
                <div><small>{t('ui.fasting.iftar')}</small><b className="tnum"><span className="ltr">{fmt(today.times.maghrib)}</span></b></div>
              </div>
            </div>
          </Link>

          <section className="fl-card td-night">
            <header><h2>{t('ui.now.tonight')}</h2><Moon day={hijriNow.day} /></header>
            <div aria-hidden="true">
              <div className="nb"><u style={{ insetInlineStart: alongNight(night.lastThird.getTime()) }} /><s style={{ insetInlineStart: alongNight(night.midnight.getTime()) }} />{inNight && <em style={{ insetInlineStart: alongNight(t0) }} />}</div>
              <div className="nl"><span>{nightName('maghrib')}</span><span>{nightName('fajr')}</span></div>
            </div>
            <div className="two"><div><b><i />{t('ui.now.middle')}</b><small>{t('ui.now.middleSub')}</small></div><span className="tm tnum ltr">{fmt(night.midnight)}</span></div>
            <div className="two third"><div><b><i />{t('ui.now.lastThird')}</b><small>{t('ui.now.untilFajr')} <Source of="Sahih al-Bukhari 1145" /></small></div><span className="tm tnum ltr">{fmt(night.lastThird)}</span></div>
          </section>
        </div>

        <div className="col">
          <Link to={PATH.qibla} className="fl-card td-qibla">
            <QiblaStrip deg={qibla} />
            <div className="tx"><div><b>{t('ui.today.qiblaCard')}: {direction(qibla)}</b><small>{t('ui.today.qiblaFrom', { deg: qibla, km: km.toLocaleString() })}</small></div><Icon name="chev" className="fl-chev fl-flip" /></div>
          </Link>

          {(inRamadan || occ) && (
            <Link to={PATH.calendar} className="fl-card t-tile t-occ">
              <span className="t-ic"><Icon name="calendar" /></span>
              <div className="lt"><b>{inRamadan || !occ ? t('ui.today.ramadanNow') : t(occ.key, { n: occ.n ?? 0 })}</b><span>{t('ui.today.calendarLink')}</span></div>
              <Icon name="chev" className="fl-chev fl-flip" />
            </Link>
          )}

          <section className="fl-card td-avoid">
            <h2>{t('ui.now.avoid')}</h2>
            {avoid.map((a) => (
              <div key={a.key} className={`av ${t0 >= a.from.getTime() && t0 < a.to.getTime() ? 'on' : ''}`}>
                <AvoidArt k={a.key} />
                <div>
                  <b>{t(`ui.now.${a.key}`)}{t0 >= a.from.getTime() && t0 < a.to.getTime() && <> <span className="fl-pill gold">{t('ui.today.now')}</span></>}</b>
                  <b className="tnum"><span className="ltr">{range(fmt(a.from), fmt(a.to))}</span></b>
                  <small>{t(`ui.now.${a.key}Sub`)}</small>
                </div>
              </div>
            ))}
            <small>{t('ui.now.approx')} <Source of="Sahih Muslim 831" /></small>
          </section>
        </div>
      </div>

      <article className="fl-card td-verse">
        <p className="ar" lang="ar">{verse.arabic}</p>
        <div className="tr">
          <b>{verse.type === 'ayah' ? t('ui.today.verse') : t('ui.today.hadith')}</b>
          {language !== 'ar' && <p>{language === 'bn' ? verse.translationBn : verse.translation}</p>}
          <Source of={verse.reference} />
        </div>
      </article>
      {shareUsed && <Suspense fallback={null}><ShareCardDialog open={shareOpen} onOpenChange={setShareOpen} /></Suspense>}
    </div>
  );
}
