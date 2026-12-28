import { useSyncExternalStore } from 'react';

/** The browser's own "install this app" question, kept until the person presses our button. */
interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let waiting: InstallEvent | null = null;
const listeners = new Set<() => void>();
const set = (e: InstallEvent | null) => { waiting = e; listeners.forEach((l) => l()); };

/** Called once at start-up: the browser may offer before the page has drawn anything. */
export function listenForInstall() {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); set(e as InstallEvent); });
  window.addEventListener('appinstalled', () => set(null));
}

/** Null when there is nothing to offer: already installed, the Android app, or a browser without this feature. */
export function useInstall(): (() => Promise<void>) | null {
  const e = useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => waiting);
  if (!e) return null;
  return async () => {
    await e.prompt();
    await e.userChoice;
    set(null); // each offer can be used once; the browser sends a new one if it was dismissed
  };
}
