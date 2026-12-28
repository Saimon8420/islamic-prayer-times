import { useSyncExternalStore } from 'react';
import { fromOldHash, parsePath, type Page } from '../lib/routes';
import { useStore } from '../store/useStore';

/** How many pages deep we are, so the Android back button knows when to leave the app. */
const depth = () => (window.history.state as { d?: number } | null)?.d ?? 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

const fixHash = () => {
  const to = window.location.pathname === '/' ? fromOldHash(window.location.hash) : null;
  if (to) window.history.replaceState({ d: depth() }, '', to);
};
/** Opening a Bangla address turns the app to Bangla, so the rest of the visit stays in one language. */
const followLanguage = () => {
  const { lang } = parsePath(window.location.pathname);
  if (lang && useStore.getState().language !== lang) useStore.getState().setLanguage(lang);
};
fixHash();
followLanguage();
window.addEventListener('popstate', () => { fixHash(); followLanguage(); emit(); });

let cached: { path: string; page: Page } | null = null;
const snapshot = () => {
  const path = window.location.pathname;
  if (cached?.path !== path) cached = { path, page: parsePath(path) };
  return cached!.page;
};
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export const usePage = () => useSyncExternalStore(subscribe, snapshot);

export function navigate(path: string, opts: { replace?: boolean; keepScroll?: boolean } = {}) {
  if (path !== window.location.pathname) {
    if (opts.replace) window.history.replaceState({ d: depth() }, '', path);
    else window.history.pushState({ d: depth() + 1 }, '', path);
    followLanguage();
    emit();
  }
  if (!opts.keepScroll) window.scrollTo(0, 0);
}

/** One page back. False when there is nothing to go back to. */
export function goBack(): boolean {
  if (depth() > 0) { window.history.back(); return true; }
  if (window.location.pathname !== '/') { navigate('/', { replace: true }); return true; }
  return false;
}
