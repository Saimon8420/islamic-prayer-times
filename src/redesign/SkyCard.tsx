import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../i18n/useTranslation';
import { isDay, MIN, SKIES, type Period, type Stops } from './sky';

/** The picture behind the prayer card. The pictures are still files made by `npm run gen:scenes`; only the sun moves. */
type Size = 'wide' | 'tall';

const FILES = import.meta.glob<string>('../assets/scenes/*-{wide,tall}*.svg', { query: '?url&no-inline', import: 'default', eager: true });
const ORDER: Period[] = ['night', 'fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const file = (p: Period, layer: 'sky' | 'land', size: Size, dark: boolean): string | undefined =>
  FILES[`../assets/scenes/${p}-${layer}-${size}${dark && isDay(p) ? '-dark' : ''}.svg`];

/** The moon as it looks on that day of the Hijri month. */
export const Moon = memo(function Moon({ day }: { day: number }) {
  const lit = (1 - Math.cos((2 * Math.PI * day) / 29.53)) / 2, waxing = day < 15, rx = (48 * Math.abs(1 - 2 * lit)).toFixed(1);
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" className="sk-moon">
      <circle r="48" fill="#2b3a6c" />
      <g transform={waxing ? 'scale(-1 1)' : undefined}>
        <path d={`M0 -48A48 48 0 0 0 0 48A${rx} 48 0 0 ${lit > 0.5 ? 0 : 1} 0 -48Z`} fill="#fbeec5" />
        {lit > 0.6 && <g fill="#8d7c58" opacity=".2"><circle cx="-20" cy="-16" r="11" /><circle cx="-6" cy="16" r="8" /><circle cx="-28" cy="14" r="6" /><circle cx="6" cy="-14" r="6" /></g>}
      </g>
    </svg>
  );
});

/** Sky and land are drawn once per part of the day; the minute tick never touches them. */
const Layer = memo(function Layer({ src, size, shift }: { src?: string; size: Size; shift: number }) {
  if (!src) return null;
  return <img key={src} src={src} alt="" aria-hidden="true" draggable={false} decoding="async" className={`sk-img ${size}`} style={size === 'wide' ? { insetInlineEnd: shift } : undefined} />;
});

/** The card's width, known before anything is drawn: measuring it while the page starts would make the
    browser lay everything out twice. Page padding and the side menu are the ones in redesign.css. */
let firstWidth = window.innerWidth < 900 ? window.innerWidth - 32 : window.innerWidth - 316;

export interface PathPoint { key: string; label: string; at: number }

interface Props {
  now: number;
  period: Period;
  /** Fajr to Isha by day, Maghrib to Fajr by night */
  points: PathPoint[];
  /** when the sun (or the night) begins and ends: the two places the path meets the horizon */
  rise: number;
  set: number;
  hijriDay: number;
  children: ReactNode;
}

export function SkyCard({ now, period: p, points, rise, set, hijriDay, children }: Props) {
  const { t, language } = useTranslation();
  const { isDark } = useTheme();
  const ref = useRef<HTMLElement>(null);
  const [w, setW] = useState(firstWidth);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW((firstWidth = Math.round(e.contentRect.width))));
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);

  const size: Size = w < 640 ? 'tall' : 'wide', tall = size === 'tall';
  const night = p === 'isha' || p === 'night';

  // Once the page is quiet, keep this device's pictures for later, so the next one is ready and works offline.
  useEffect(() => {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const id = setTimeout(() => {
      const from = ORDER.indexOf(p);
      for (let i = 1; i < ORDER.length; i++) for (const l of ['sky', 'land'] as const) {
        const url = file(ORDER[(from + i) % ORDER.length], l, size, isDark);
        if (url) fetch(url, { priority: 'low' } as RequestInit).catch(() => {});
      }
    }, 6000);
    return () => clearTimeout(id);
  }, [size, isDark]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── geometry, in real pixels (the pictures are shown 1:1 and share this horizon)
  const H = tall ? 500 : 372, hz = tall ? 372 : 250, top = tall ? 92 : 182, deep = tall ? 44 : 84;
  const x0 = tall ? 22 : Math.max(w * 0.47, w - 600), x1 = w - (tall ? 22 : 36), rtl = language === 'ar';
  const pad = (night ? 20 : 34) * MIN, a = points[0].at - pad, b = points[points.length - 1].at + pad;
  const half = set - rise;
  const x = (m: number) => { const v = x0 + ((Math.min(b, Math.max(a, m)) - a) / (b - a)) * (x1 - x0); return rtl ? w - v : v; };
  const y = (m: number) => {
    const c = Math.min(b, Math.max(a, m));
    if (c >= rise && c <= set) return hz - Math.sin((Math.PI * (c - rise)) / half) * top;
    // below the horizon the line keeps its slope, then levels out
    const out = c < rise ? rise - c : c - set;
    return hz + deep * Math.tanh((top * Math.PI * out) / half / deep);
  };
  const line = (to: number) => {
    let d = '';
    const step = (b - a) / 160;
    for (let m = a; m < to; m += step) d += `${d ? 'L' : 'M'}${x(m).toFixed(1)} ${y(m).toFixed(1)}`;
    return d ? `${d}L${x(to).toFixed(1)} ${y(to).toFixed(1)}` : '';
  };
  const c = Math.min(b, Math.max(a, now)), nextI = points.findIndex((q) => q.at > now);
  const dir = rtl ? -1 : 1, last = points.length - 1;

  const grad = (s: Stops) => `linear-gradient(${s.map(([o, col]) => `${col} ${o * 100}%`).join(',')})`;
  const sky = SKIES[p];
  const shift = tall ? 0 : Math.min(0, Math.round(w - (x0 + x1) / 2 - 324));

  return (
    <section ref={ref} className={`sk ${tall ? 'tall' : ''} ${isDay(p) && !isDark ? 'lit' : ''} ${isDay(p) && isDark ? 'dim' : ''}`} style={{ background: grad((isDark && sky.dark) || sky.light), '--veil': ((isDark && sky.dark) || sky.light)[0][1] } as CSSProperties}>
      <div className="sk-pic" aria-hidden="true">
        <Layer src={file(p, 'sky', size, isDark)} size={size} shift={shift} />
        <div className={`sk-orb ${night ? 'moon' : `sun ${p}`}`} style={{ transform: `translate(${x(c).toFixed(1)}px, ${y(c).toFixed(1)}px)` }}>{night && <Moon day={hijriDay} />}</div>
        <Layer src={file(p, 'land', size, isDark)} size={size} shift={shift} />
        <div className="sk-veil" />
      </div>
      <svg className="sk-path" viewBox={`0 0 ${w} ${H}`} role="img" aria-label={t('ui.today.curve')}>
        <path d={line(b)} className="todo" />
        <path d={line(c)} className="done" />
        {points.map((q, i) => {
          const under = i === 0 || i === last, near = !under && Math.abs(x(q.at) - x(c)) < 32;
          const nudge = i === 0 ? -6 : i === last ? 6 : i === 1 ? -10 : i === last - 1 ? 12 : i === 3 && !night ? 14 : 0;
          // on a phone the two night labels sit close together
          const spread = tall && night ? (i === 2 ? -8 : i === 3 ? 10 : 0) : 0;
          const anchor = under ? ((i === 0) === !rtl ? 'start' : 'end') : 'middle';
          return (
            <g key={q.key}>
              <circle cx={x(q.at)} cy={y(q.at)} r={i === nextI ? 6.5 : 5} className={q.at <= now ? 'past' : ''} />
              <text x={x(q.at) + (nudge + spread) * dir} y={y(q.at) + (under ? 24 : near ? (tall ? -28 : -34) : -14)} textAnchor={anchor}>{q.label}</text>
            </g>
          );
        })}
        {!night && (c < rise || c > set) && <circle cx={x(c)} cy={y(c)} r="9" className="here" />}
      </svg>
      <div className="sk-info">{children}</div>
    </section>
  );
}
