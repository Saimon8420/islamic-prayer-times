import { useStore } from '../../store/useStore';
import { useTracker } from '../../store/useTracker';
import { getUpcomingWhiteDays } from '../../services/hijriService';
import { useTranslation } from '../../i18n/useTranslation';
import { PATH } from '../../lib/routes';
import { Icon } from '../icons';
import { Link } from '../Link';
import { MoonPic, Pic } from '../pics';
import { PageHead } from '../shared';
import { RamadanOnFasting } from '../Ramadan';
import { useMinute, useNow, usePrayerDay, useFormatTime, useToast, hms, localeFor, shortDay } from '../lib';

/** The countdown. Only this part wakes every second; the rest of the page follows the minute. */
function Ring({ imsak, iftar, nextImsak }: { imsak: number; iftar: number; nextImsak: number }) {
  const { t } = useTranslation();
  const fmt = useFormatTime();
  const t0 = useNow(1000).getTime();
  const fasting = t0 >= imsak && t0 < iftar;
  const suhoor = t0 < imsak ? imsak : nextImsak;
  const left = (fasting ? iftar : suhoor) - t0;
  const f = fasting ? (t0 - imsak) / (iftar - imsak) : 0;
  const C = 2 * Math.PI * 104;
  return (
    <div className="fl-fring">
      <svg viewBox="0 0 240 240" aria-hidden="true">
        <defs><linearGradient id="fl-fg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e3a13b" /><stop offset="1" stopColor="#0f7a52" /></linearGradient></defs>
        <circle cx="120" cy="120" r="104" fill="none" stroke="var(--line)" strokeWidth="14" />
        <circle cx="120" cy="120" r="104" fill="none" stroke="url(#fl-fg)" strokeWidth="14" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - f)} />
      </svg>
      <div className="c"><div>
        <small>{fasting ? t('ui.fasting.iftarIn') : t('ui.fasting.suhoorIn')}</small>
        <b className="tnum" aria-live="off">{hms(left)}</b>
        <span>{fasting ? t('ui.fasting.ofFast', { n: Math.round(f * 100) }) : t('ui.fasting.eatBefore', { time: fmt(new Date(suhoor)) })}</span>
      </div></div>
    </div>
  );
}

export function FastingScreen() {
  const { t, language } = useTranslation();
  const now = useMinute();
  const today = usePrayerDay(now);
  const tomorrow = usePrayerDay(new Date(now.getTime() + 86400000));
  const fmt = useFormatTime();
  const toast = useToast();
  const locationName = useStore((s) => s.location?.name ?? '');
  const notificationsOn = useStore((s) => s.notificationsEnabled);
  const hijriAdj = useStore((s) => s.hijriAdjustment);
  const makeup = useTracker((s) => s.makeupFasts);
  const setMakeup = useTracker((s) => s.setMakeupFasts);
  if (!today || !tomorrow) return null;

  const locale = localeFor(language);
  const imsak = today.times.imsak.getTime(), iftar = today.times.maghrib.getTime(), t0 = now.getTime();
  const fasting = t0 >= imsak && t0 < iftar;
  const lenMin = Math.round((iftar - imsak) / 60000);
  const suhoorShown = fasting || t0 < imsak ? today.times.imsak : tomorrow.times.imsak;

  // the next 7 days, highlighting Mondays and Thursdays
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() + i); return d; });
  const white = getUpcomingWhiteDays(3, hijriAdj, today.times.maghrib);
  const daysFrom = (d: Date) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000);

  const step = (delta: number) => {
    setMakeup(makeup + delta);
    toast(delta < 0 ? t('ui.fasting.madeUp') : t('ui.fasting.added'));
  };

  return (
    <>
      <PageHead title={t('common.tabs.fasting')} subtitle={`${now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })} · ${locationName}`} />
      <div className="w3 f-top">
        <div className="fl-card fl-fast mid">
          <Ring imsak={imsak} iftar={iftar} nextImsak={tomorrow.times.imsak.getTime()} />
          <div className="fl-ftiles">
            <div className="fl-ftile dawn"><Pic name="dawn" className="land" eager /><span><Icon name="sunrise" />{t('ui.fasting.suhoorEnds')}</span><b className="tnum"><span className="ltr">{fmt(suhoorShown)}</span></b></div>
            <div className="fl-ftile dusk"><Pic name="dusk" className="land" eager /><span><Icon name="sunset" />{t('ui.fasting.iftar')}</span><b className="tnum"><span className="ltr">{fmt(today.times.maghrib)}</span></b></div>
          </div>
          <p>{t('ui.fasting.length', { h: Math.floor(lenMin / 60), m: lenMin % 60 })}</p>
        </div>

        <div className="cc1">
          <h2 className="fl-sh">{t('ui.fasting.thisWeek')} <span>{t('ui.fasting.sunnahNote')}</span></h2>
          <div className="fl-card fl-sunnah">
            {week.map((d, i) => (
              <div key={i} className={i === 0 ? 't' : d.getDay() === 1 || d.getDay() === 4 ? 's' : ''}>
                {shortDay(d, locale)}<b className="tnum">{d.toLocaleDateString(locale, { day: 'numeric' })}</b>
              </div>
            ))}
          </div>
          <div className="w3 two rest">
            <div className="cc1">
              <h2 className="fl-sh">{t('ui.fasting.whiteDays')} <span>{t('ui.fasting.whiteDaysSub')}</span></h2>
              <div className="fl-card grow">
                {white.map((w) => {
                  const n = daysFrom(w.gregorianDate);
                  return (
                    <div key={w.gregorianDate.toISOString()} className="fl-row">
                      <MoonPic day={w.hijriDate.day} />
                      <div className="lt"><b>{w.hijriDate.day} {w.hijriDate.monthName[language === 'en' ? 'en' : language]}</b><span>{w.gregorianDate.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>
                      <span className="fl-pill gold">{n === 0 ? t('ui.fasting.today') : n === 1 ? t('ui.fasting.tomorrow') : t('ui.fasting.inDays', { n })}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="cc1">
              <h2 className="fl-sh">{t('ui.fasting.makeup')}</h2>
              <div className="fl-card grow">
                <div className="fl-row">
                  <div className="lt"><b>{makeup ? t('ui.fasting.makeupLeft', { n: makeup }) : t('ui.fasting.makeupNone')}</b><span>{t('ui.fasting.makeupSub')}</span></div>
                  <div className="fl-stepper">
                    <button type="button" className="fl-iconbtn" aria-label={t('ui.fasting.oneLess')} disabled={makeup === 0} onClick={() => step(-1)}><Icon name="minus" /></button>
                    <b className="tnum" aria-live="polite">{makeup}</b>
                    <button type="button" className="fl-iconbtn" aria-label={t('ui.fasting.oneMore')} onClick={() => step(1)}><Icon name="plus" /></button>
                  </div>
                </div>
              </div>
              <h2 className="fl-sh">{t('ui.fasting.alerts')}</h2>
              <div className="fl-card grow">
                <Link to={PATH.settings} className="fl-row">
                  <div className="lt"><b>{t('settings.prayerNotifications')}</b><span>{t('ui.fasting.alertsSub')}</span></div>
                  <span className="rv">{notificationsOn ? t('ui.settings.adhanOn') : t('ui.settings.off')}<Icon name="chev" className="fl-chev" /></span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
      <RamadanOnFasting now={now} />
    </>
  );
}
