import { useMemo, useState } from 'react';
import { duas } from '../../data/duas';
import { categories, type DuaCategory } from '../../data/duaCategories';
import { useTracker } from '../../store/useTracker';
import { useTranslation } from '../../i18n/useTranslation';
import { Icon } from '../icons';
import { duaPath } from '../../lib/routes';
import { Link } from '../Link';
import { Arches, Pic } from '../pics';
import { PageHead, Source } from '../shared';
import { useToast } from '../lib';

const DHIKR = [
  { ar: 'سُبْحَانَ اللَّهِ', key: 'subhanallah' },
  { ar: 'الْحَمْدُ لِلَّهِ', key: 'alhamdulillah' },
  { ar: 'اللَّهُ أَكْبَرُ', key: 'allahuakbar' },
] as const;
const PAGE = 12;

/** 33 beads on a round string. */
const BEADS = Array.from({ length: 33 }, (_, i) => {
  const a = (2 * Math.PI * (i + 0.5)) / 33;
  return [+(60 + 52 * Math.cos(a)).toFixed(1), +(60 + 52 * Math.sin(a)).toFixed(1)];
});

/** The counter keeps its own state, so a tap never redraws the list of duas. */
function Tasbih() {
  const { t } = useTranslation();
  const [count, setCount] = useState(0);
  const [set, setSet] = useState(0);
  const tap = () => {
    let n = count + 1, s = set;
    if (n > 33) { n = 1; s = (s + 1) % 3; }
    setCount(n);
    setSet(s);
    if (navigator.vibrate) navigator.vibrate(n === 33 ? [30, 60, 30] : 10);
  };
  const dh = DHIKR[set];
  return (
    <div className="fl-card fl-tasbih">
      <button type="button" className="fl-tbtn" onClick={tap} aria-label={t('ui.duas.count', { name: t(`ui.duas.${dh.key}`), n: count })}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="var(--surface)" stroke="var(--line)" strokeWidth="1.5" />
            {BEADS.map(([x, y], i) => <circle key={i} className={i < count ? 'bead on' : 'bead'} cx={x} cy={y} r="4.5" />)}
          </svg>
          <svg className="tassel" viewBox="0 0 24 34" aria-hidden="true"><path d="M12 0V8" stroke="var(--emerald)" strokeWidth="2" /><rect x="8.5" y="6" width="7" height="6" rx="2" fill="#e3a13b" /><path d="M9 12H15L17.5 32H6.5Z" fill="var(--emerald)" /></svg>
        <b className="tnum">{count}</b>
      </button>
      <div>
        <div className="ar" lang="ar">{dh.ar}</div>
        <p>{t(`ui.duas.${dh.key}`)} · {t('ui.duas.progress', { n: count, s: set + 1 })}</p>
        <button type="button" className="fl-btn ghost" onClick={() => { setCount(0); setSet(0); }}><Icon name="reset" />{t('ui.duas.startAgain')}</button>
      </div>
      <Arches />
    </div>
  );
}

export function DuasScreen({ category }: { category?: DuaCategory }) {
  const { t, language } = useTranslation();
  const toast = useToast();
  const saved = useTracker((s) => s.savedDuas);
  const toggleSaved = useTracker((s) => s.toggleSavedDua);
  const [onlySaved, setOnlySaved] = useState(false);
  const cat = category ?? (onlySaved ? 'saved' : 'all');
  const [more, setMore] = useState({ cat: cat as string, n: PAGE });
  const shown = more.cat === cat ? more.n : PAGE;

  const list = useMemo(
    () => duas.filter((d) => cat === 'all' || (cat === 'saved' ? saved.includes(d.id) : d.category === cat)),
    [cat, saved],
  );
  const catLabel = (id: DuaCategory) => {
    const c = categories.find((x) => x.id === id)!;
    if (language === 'ar') return c.labelAr;
    const k = `dua.categories.${id}` as 'dua.categories.prayer';
    const v = t(k);
    return v === k ? c.label : v;
  };


  return (
    <>
      <PageHead title={category ? catLabel(category) : t('ui.duas.title')} subtitle={t('ui.duas.subtitle')} pic={category && `dua-${category}`} />
      <Tasbih />

      <nav className="fl-chips" aria-label={t('ui.duas.title')}>
        <Link to={duaPath()} keepScroll className="fl-chip" aria-current={cat === 'all' ? 'page' : undefined} onClick={() => setOnlySaved(false)}>{t('ui.duas.all')}</Link>
        <Link to={duaPath()} keepScroll className="fl-chip" aria-current={cat === 'saved' ? 'page' : undefined} onClick={() => setOnlySaved(true)}>{t('ui.duas.saved')}{saved.length ? ` · ${saved.length}` : ''}</Link>
        {categories.map((c) => (
          <Link key={c.id} to={duaPath(c.id)} keepScroll className="fl-chip with-pic" aria-current={cat === c.id ? 'page' : undefined}><Pic name={`dua-${c.id}`} />{catLabel(c.id)}</Link>
        ))}
      </nav>

      <div className="fl-duas">
        {list.length === 0 && <div className="fl-soft fl-empty">{t('ui.duas.noSaved')}</div>}
        {list.slice(0, shown).map((d) => {
          const isSaved = saved.includes(d.id);
          const name = catLabel(d.category);
          return (
            <article key={d.id} className="fl-card fl-dua">
              <div className="top">
                <b>{!category && <Pic name={`dua-${d.category}`} />}{name}</b>
                <div style={{ display: 'flex' }}>
                  <button type="button" className="fl-iconbtn" aria-label={t('ui.duas.copy', { name })} onClick={() => { navigator.clipboard?.writeText(`${d.arabic}\n\n${d.translation}\n— ${d.reference}`); toast(t('ui.duas.copied')); }}><Icon name="copy" /></button>
                  <button type="button" className="fl-iconbtn" aria-label={t('ui.duas.save', { name })} aria-pressed={isSaved} style={isSaved ? { color: 'var(--emerald)' } : undefined} onClick={() => { toggleSaved(d.id); toast(isSaved ? t('ui.duas.removed') : t('ui.duas.savedToast')); }}><Icon name="bookmark" filled={isSaved} /></button>
                </div>
              </div>
              <div className="ar" lang="ar">{d.arabic}</div>
              <p>{d.translation}</p>
              <small><Source of={d.reference} /></small>
            </article>
          );
        })}
      </div>
      {list.length > shown && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}>
          <button type="button" className="fl-btn ghost" onClick={() => setMore({ cat, n: shown + PAGE })}>{t('ui.duas.showMore')}</button>
        </div>
      )}
    </>
  );
}
