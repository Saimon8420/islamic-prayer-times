/** Page addresses. Kept free of React so the build script can use it too. */
import { categories, type DuaCategory } from '../data/duaCategories';
import { placeBySlug } from './places';

export type Route = 'today' | 'qibla' | 'fasting' | 'calendar' | 'duas' | 'schedule' | 'explore' | 'settings' | 'more' | 'places' | 'place' | 'notFound';

export const PATH: Record<Exclude<Route, 'place' | 'notFound'>, string> = {
  today: '/', qibla: '/qibla', fasting: '/fasting', calendar: '/calendar', duas: '/duas', schedule: '/monthly-times',
  explore: '/explore', settings: '/settings', more: '/more', places: '/prayer-times',
};

export interface Page { route: Route; dua?: DuaCategory; view?: 'globe'; slug?: string; /** set when the address itself is in Bangla, e.g. /bn/prayer-times/dhaka */ lang?: 'bn' }

/** The districts of Bangladesh also have a page in Bangla. */
export const placePath = (slug: string, lang?: string) => `${lang === 'bn' && placeBySlug(slug)?.nameBn ? '/bn' : ''}/prayer-times/${slug}`;
export const placesPath = (lang?: string) => (lang === 'bn' ? '/bn/prayer-times' : PATH.places);
export const duaPath = (cat?: DuaCategory) => (cat ? `/duas/${cat}` : '/duas');

export function parsePath(pathname: string): Page {
  const path = pathname.replace(/\/index\.html$/, '/').replace(/(.)\/+$/, '$1');
  if (path.startsWith('/bn/')) {
    const page = parsePath(path.slice(3));
    const known = page.route === 'places' || (page.route === 'place' && placeBySlug(page.slug!)!.nameBn);
    return known && !page.lang ? { ...page, lang: 'bn' } : { route: 'notFound' };
  }
  const [, first, second, third] = path.split('/');
  if (!third && second) {
    if (first === 'prayer-times' && placeBySlug(second)) return { route: 'place', slug: second };
    if (first === 'duas') { const c = categories.find((x) => x.id === second); if (c) return { route: 'duas', dua: c.id }; }
    if (first === 'explore' && second === 'globe') return { route: 'explore', view: 'globe' };
    return { route: 'notFound' };
  }
  const hit = (Object.keys(PATH) as (keyof typeof PATH)[]).find((r) => PATH[r] === path);
  return { route: hit ?? 'notFound' };
}

/** Addresses used before the pages had real ones, e.g. /#qibla. */
export function fromOldHash(hash: string): string | null {
  const key = hash.replace(/^#\/?/, '');
  return key && key !== 'today' && key in PATH ? PATH[key as keyof typeof PATH] : key === 'today' ? '/' : null;
}
