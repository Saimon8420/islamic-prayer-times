import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { isNativePlatform } from '../services/platformService';
import { CALCULATION_METHODS } from '../services/prayerService';
import { useInstall } from '../hooks/useInstall';
import { useStore } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';
import { PATH, type Route } from '../lib/routes';
import { placeBySlug, placeName } from '../lib/places';
import { FalahLogo } from '../components/FalahLogo';
import { Icon, type IconName } from './icons';
import { Link } from './Link';
import { goBack, navigate, usePage } from './router';
import { ToastProvider, PageHead } from './shared';
import { usePageMeta } from './usePageMeta';
import { TodayScreen } from './screens/Today';
import { loadShare } from './loadShare';
import { QiblaScreen } from './screens/Qibla';
import { FastingScreen } from './screens/Fasting';
import { CalendarScreen } from './screens/Calendar';

const load = { explore: () => import('./screens/Explore'), schedule: () => import('./screens/Schedule'), place: () => import('./screens/Place'), duas: () => import('./screens/Duas'), settings: () => import('./screens/Settings'), share: loadShare };
const DuasScreen = lazy(() => load.duas().then((m) => ({ default: m.DuasScreen })));
const SettingsScreen = lazy(() => load.settings().then((m) => ({ default: m.SettingsScreen })));
const ExploreScreen = lazy(() => load.explore().then((m) => ({ default: m.ExploreScreen })));
const ScheduleScreen = lazy(() => load.schedule().then((m) => ({ default: m.ScheduleScreen })));
const PlaceScreen = lazy(() => load.place().then((m) => ({ default: m.PlaceScreen })));
const PlacesScreen = lazy(() => load.place().then((m) => ({ default: m.PlacesScreen })));

type NavRoute = 'today' | 'qibla' | 'fasting' | 'calendar' | 'duas' | 'schedule' | 'explore' | 'settings' | 'more';
const SIDE: NavRoute[] = ['today', 'qibla', 'fasting', 'calendar', 'duas', 'schedule', 'explore', 'settings'];
const TABS: NavRoute[] = ['today', 'qibla', 'fasting', 'duas', 'more'];
const UNDER_MORE: NavRoute[] = ['more', 'calendar', 'schedule', 'explore', 'settings'];
/** These pages are about where you are, so they ask for a location first. */
const NEEDS_LOCATION: Route[] = ['today', 'qibla', 'fasting', 'schedule'];

function MoreScreen() {
  const { t } = useTranslation();
  const items: { r: NavRoute & IconName; sub: string; tone: string }[] = [
    { r: 'calendar', sub: t('ui.more.calendarSub'), tone: 'var(--gold-soft)' },
    { r: 'schedule', sub: t('ui.more.scheduleSub'), tone: 'var(--emerald-soft)' },
    { r: 'explore', sub: t('ui.more.exploreSub'), tone: 'var(--surface)' },
    { r: 'settings', sub: t('ui.more.settingsSub'), tone: 'var(--surface)' },
  ];
  return (
    <>
      <PageHead title={t('ui.nav.more')} />
      <div className="fl-card">
        {items.map((it) => (
          <Link key={it.r} to={PATH[it.r]} className="fl-row">
            <span className="fl-iconbtn" style={{ background: it.tone, color: 'var(--ink)' }}><Icon name={it.r} /></span>
            <div className="lt"><b>{t(`ui.nav.${it.r}`)}</b><span>{it.sub}</span></div>
            <Icon name="chev" className="fl-chev" />
          </Link>
        ))}
      </div>
    </>
  );
}

function NotFoundScreen() {
  const { t } = useTranslation();
  return <PageHead title={t('ui.place.missing')} subtitle={t('ui.place.missingSub')}><Link to="/" className="fl-btn">{t('ui.place.home')}</Link></PageHead>;
}

export function AppShell({ locationPrompt }: { locationPrompt?: ReactNode }) {
  const { t, language } = useTranslation();
  const page = usePage();
  const { route } = page;
  const location = useStore((s) => s.location);
  const method = useStore((s) => s.calculationMethod);
  const install = useInstall();
  const backdrop = useStore((s) => s.backdrop);

  // city pages belong to Explore in the menu
  const active: Route = route === 'place' || route === 'places' ? 'explore' : route;
  const label = (r: NavRoute) => t(`ui.nav.${r}`);
  const place = page.slug ? placeBySlug(page.slug) : undefined;
  usePageMeta(page, language === 'en' || page.lang ? undefined : place ? t('ui.place.title', { city: placeName(place, language) }) : route === 'places' ? t('ui.cities.pages') : route === 'notFound' ? t('ui.place.missing') : label(route as NavRoute));

  // phone-only "More" page has no meaning on wide screens
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)');
    const fix = () => { if (mq.matches && route === 'more') navigate(PATH.today, { replace: true }); };
    fix();
    mq.addEventListener('change', fix);
    return () => mq.removeEventListener('change', fix);
  }, [route]);

  // Android back button: previous page, then Today, then exit
  useEffect(() => {
    if (!isNativePlatform()) return;
    const handle = CapacitorApp.addListener('backButton', () => { if (!goBack()) CapacitorApp.exitApp(); });
    return () => { handle.then((h) => h.remove()); };
  }, []);

  // fetch the bigger pages while nothing else is going on, so opening them is instant
  useEffect(() => {
    const id = setTimeout(() => { for (const k of ['duas', 'settings', 'explore', 'schedule', 'share'] as const) load[k]().catch(() => {}); }, 3000);
    return () => clearTimeout(id);
  }, []);

  // Desktop page background (web only; the native app stays plain)
  const bdClass = !isNativePlatform() && backdrop.style !== 'none'
    ? ` fl-bd fl-bd-${backdrop.style} fl-bdk-${backdrop.strength} fl-bdt-${backdrop.tint}${backdrop.sidebar ? ' fl-bd-side' : ''}`
    : '';

  const methodName = CALCULATION_METHODS.find((m) => m.id === method)?.name ?? method;
  const asking = !location && NEEDS_LOCATION.includes(route);
  let screen: ReactNode;
  if (asking) screen = <>{route !== 'today' && <PageHead title={label(route as NavRoute)} subtitle={route === 'qibla' ? t('ui.qibla.subtitle') : route === 'schedule' ? t('ui.table.sub') : undefined} />}{locationPrompt}</>;
  else if (route === 'today') screen = <TodayScreen />;
  else if (route === 'qibla') screen = <QiblaScreen />;
  else if (route === 'fasting') screen = <FastingScreen />;
  else if (route === 'calendar') screen = <CalendarScreen />;
  else if (route === 'duas') screen = <DuasScreen category={page.dua} />;
  else if (route === 'schedule') screen = <ScheduleScreen />;
  else if (route === 'explore') screen = <ExploreScreen view={page.view} />;
  else if (route === 'settings') screen = <SettingsScreen />;
  else if (route === 'more') screen = <MoreScreen />;
  else if (route === 'places') screen = <PlacesScreen />;
  else if (route === 'place') screen = <PlaceScreen key={page.slug} slug={page.slug!} />;
  else screen = <NotFoundScreen />;

  return (
    <div className={'fl' + bdClass}>
      <ToastProvider>
        <div className="fl-shell">
          <aside className="fl-side" aria-label={t('ui.nav.main')}>
            <div className="fl-brand">
              <FalahLogo size={42} />
              <div><b>{t('common.appName')}</b><span lang="ar">فلاح</span></div>
            </div>
            <nav style={{ display: 'grid', gap: 4 }}>
              {SIDE.map((r) => (
                <Link key={r} to={PATH[r]} className="fl-nav" aria-current={active === r ? 'page' : undefined}>
                  <Icon name={r as IconName} />{label(r)}
                </Link>
              ))}
            </nav>
            <div className="grow" />
            {install && <button type="button" className="fl-nav fl-install" onClick={install}><Icon name="install" />{t('ui.today.install')}</button>}
            {location && (
              <Link to={PATH.settings} className="fl-loc-card">
                <b>{location.name}</b>
                <span>{methodName}</span>
              </Link>
            )}
          </aside>
          <main className="fl-main">
            <div className="fl-page"><Suspense fallback={<div className="fl-wait" />}>{screen}</Suspense></div>
          </main>
        </div>
        {!asking && (
          <nav className="fl-tabbar" aria-label={t('ui.nav.main')}>
            {TABS.map((r) => (
              <Link key={r} to={PATH[r]} className="fl-tab" aria-current={r === active || (r === 'more' && UNDER_MORE.includes(active as NavRoute)) ? 'page' : undefined}>
                <Icon name={r as IconName} />{label(r)}
              </Link>
            ))}
          </nav>
        )}
      </ToastProvider>
    </div>
  );
}
