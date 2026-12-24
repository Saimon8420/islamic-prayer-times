import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref, type RefObject } from 'react';
import landUrl from '../../assets/land.txt?url';
import { Slider } from '../../components/ui/slider';
import { useStore } from '../../store/useStore';
import { useTranslation } from '../../i18n/useTranslation';
import { clockIn, deviceTz, MAJOR_PLACES, placeBySlug, placeName, SLOTS, statusAt, timesAt, type Place, type SlotKey } from '../../lib/places';
import { createGlobe, type Globe } from '../globe';
import { Icon } from '../icons';
import { DAY_COLOURS, useDuration, useNow, usePrayerNames, useRules } from '../lib';

const RGB = DAY_COLOURS.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const DAY = 1440;
/** Minutes of the day that pass in one millisecond of "Play one day" (24 seconds in all). */
const SPEED = 0.06;

let landOnce: Promise<string> | undefined;
const loadLand = () => (landOnce ??= fetch(landUrl).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status))))).catch((e) => { landOnce = undefined; throw e; }));

interface Adhan { at: number; key: SlotKey; place: Place }

export function GlobeView() {
  const { t, language } = useTranslation();
  const names = usePrayerNames();
  const rules = useRules();
  const dur = useDuration();
  const now = useNow(10000);
  const use24 = useStore((s) => s.use24HourFormat);
  const location = useStore((s) => s.location);
  const theme = useStore((s) => s.theme);

  // the user's own city is one of the dots
  const places = useMemo(() => {
    if (!location) return MAJOR_PLACES;
    const me: Place = { slug: 'me', name: location.name.split(',')[0], country: location.name.split(',').slice(1).join(',').trim(), lat: location.lat, lon: location.lon, tz: deviceTz(), major: true };
    return [me, ...MAJOR_PLACES.filter((p) => Math.abs(p.lat - me.lat) > 0.3 || Math.abs(p.lon - me.lon) > 0.3)];
  }, [location]);

  const [sel, setSel] = useState<Place>(() => (location ? places[0] : placeBySlug('makkah')!));
  const [ahead, setAhead] = useState(0); // minutes from now
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  const globe = useRef<Globe | null>(null);
  const minutes = useRef(0);
  const slider = useRef<(minutes: number) => void>(null);

  const setTime = useCallback((m: number) => {
    minutes.current = m;
    const g = globe.current;
    if (g) { g.state.time = Date.now() + m * 60000; g.redraw(); }
  }, []);
  const stop = useCallback(() => { globe.current?.stop(); setPlaying(false); }, []);

  const pick = useCallback((p: Place) => { setSel(p); globe.current?.select(p, placeName(p, language)); }, [language]);
  const latest = useRef({ pick, sel });
  useEffect(() => { latest.current = { pick, sel }; });

  const zoneNames = useMemo(() => SLOTS.map((k) => (k === 'sunrise' ? t('ui.cities.morning') : names[k])), [names, t]);
  const label = t('ui.globe.label');
  useEffect(() => {
    let gone = false;
    loadLand().then((land) => {
      if (gone || !holder.current) return;
      const g = createGlobe(land, RGB, { names: zoneNames, label }, places);
      if (!g) { setFailed(true); return; }
      globe.current = g;
      holder.current.append(g.el);
      g.onPick((p) => latest.current.pick(p));
      g.state.lon = latest.current.sel.lon;
      g.state.dark = document.documentElement.classList.contains('dark');
      latest.current.pick(latest.current.sel);
      setTime(minutes.current);
    }).catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; globe.current?.destroy(); globe.current = null; setPlaying(false); };
  }, [places, zoneNames, label, setTime]);

  useEffect(() => {
    const g = globe.current;
    if (!g) return;
    g.state.dark = document.documentElement.classList.contains('dark');
    g.state.shadow = rules.madhab === 'Hanafi' ? 2 : 1;
    g.redraw();
  }, [theme, rules, now]);
  // keep "now" really now while the page stays open
  useEffect(() => { if (!playing) setTime(minutes.current); }, [now, playing, setTime]);

  const play = () => {
    const g = globe.current;
    if (!g) return;
    if (playing) { stop(); setAhead(minutes.current); return; }
    setPlaying(true);
    if (minutes.current >= DAY) minutes.current = 0;
    let since = 0;
    g.run((dt) => {
      const m = minutes.current + dt * SPEED;
      const over = m >= DAY;
      minutes.current = over ? 0 : m;
      g.state.time = Date.now() + minutes.current * 60000;
      slider.current?.(minutes.current);
      since += dt;
      if (since > 200 || over) { since = 0; setAhead(minutes.current); }
      if (over) setPlaying(false);
      return !over;
    });
  };
  const back = () => { stop(); setTime(0); setAhead(0); slider.current?.(0); };

  // every adhan of the next days, worked out once, so moving the time only looks things up
  const [adhans, setAdhans] = useState<Adhan[]>([]);
  const hour = Math.floor(now.getTime() / 3600000);
  useEffect(() => {
    const id = setTimeout(() => {
      const from = new Date();
      setAdhans(places.flatMap((place) => [0, 1, 2].flatMap((add) => {
        const times = timesAt(place, from, add, rules);
        return SLOTS.filter((k) => k !== 'sunrise').map((key) => ({ at: times[key].getTime(), key, place }));
      })).sort((a, b) => a.at - b.at));
    }, 60);
    return () => clearTimeout(id);
  }, [places, rules, hour]);

  const shown = new Date(now.getTime() + ahead * 60000);
  const status = statusAt(sel, shown, rules);
  const listBox = useRef<HTMLDivElement>(null);
  const rows = useRowsThatFit(listBox);
  const next: Adhan[] = [];
  for (const a of adhans) {
    if (next.length >= rows) break;
    if (a.at >= shown.getTime() && !next.some((x) => x.place === a.place)) next.push(a);
  }

  return (
    <div className="gl">
      <section className="fl-card gc">
        <div ref={holder} className="gh">{failed && <p>{t('ui.globe.noGl')}</p>}</div>
        <div className="tl">
          <div className="rw">
            <div>
              <b className="tnum">{ahead ? t('ui.globe.yourTime', { time: clockIn(shown, deviceTz(), use24) }) : t('ui.globe.nowAt', { time: clockIn(shown, deviceTz(), use24) })}</b>{' '}
              {ahead >= 1 && <small>{t('ui.globe.inTime', { time: dur(ahead * 60000) })}</small>}
            </div>
            <div className="bt">
              <button type="button" className="fl-btn" onClick={play} disabled={failed}><Icon name={playing ? 'stop' : 'play'} />{t(playing ? 'ui.globe.stop' : 'ui.globe.play')}</button>
              <button type="button" className="fl-btn ghost" onClick={back}>{t('ui.globe.back')}</button>
            </div>
          </div>
          <TimeSlider label={t('ui.globe.slider')} ref={slider} onMove={(m) => { if (playing) stop(); setTime(m); setAhead(m); }} />
        </div>
        <div className="keyz">{zoneNames.map((n, i) => <span key={i}><i style={{ background: DAY_COLOURS[i] }} />{n}</span>)}</div>
      </section>

      <aside className="fl-card gs">
        <div className="cc">
          <h3>{placeName(sel, language)}</h3>
          <p>{t('ui.globe.line', { time: clockIn(shown, sel.tz, use24), now: zoneNames[SLOTS.indexOf(status.current)], next: names[status.next], left: dur(status.nextAt.getTime() - shown.getTime()) })}</p>
          <div className="six">
            {SLOTS.map((k) => <div key={k} className={k === status.current ? 'on' : ''}><small>{names[k]}</small><span className="tnum ltr">{clockIn(status.times[k], sel.tz, use24)}</span></div>)}
          </div>
        </div>
        <h2>{t('ui.globe.next')}</h2>
        <div className="nxs" ref={listBox}>
          {next.map((a) => (
            <button key={a.place.slug} type="button" className="nx" onClick={() => { pick(a.place); globe.current?.fly(a.place.lon, Math.max(-40, Math.min(40, a.place.lat))); }}>
              <i style={{ background: DAY_COLOURS[SLOTS.indexOf(a.key)] }} />
              <div><b>{t('ui.globe.prayerIn', { prayer: names[a.key], city: placeName(a.place, language) })}</b><small>{t('ui.globe.there', { place: a.place.country || placeName(a.place, language), time: clockIn(new Date(a.at), a.place.tz, use24) })}</small></div>
              <em>{a.at - shown.getTime() < 60000 ? t('ui.globe.nowShort') : dur(a.at - shown.getTime())}</em>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}

/** Moves on its own state, so the thumb can glide on every frame without redrawing the rest of the page. */
function TimeSlider({ label, ref, onMove }: { label: string; ref: Ref<(minutes: number) => void>; onMove: (minutes: number) => void }) {
  const [v, setV] = useState(0);
  useImperativeHandle(ref, () => setV, []);
  return <Slider aria-label={label} min={0} max={DAY} step={1} value={[v]} onValueChange={([m]) => { setV(m); onMove(m); }} />;
}

/** As many rows as the globe beside the list leaves room for; five when they are stacked. */
function useRowsThatFit(box: RefObject<HTMLDivElement | null>) {
  const [n, setN] = useState(5);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setN(window.matchMedia('(max-width: 1100px)').matches ? 5 : Math.max(2, Math.min(9, Math.floor(el.clientHeight / 64))));
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [box]);
  return n;
}
