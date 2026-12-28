import { useEffect } from 'react';
import { metaFor, SITE } from '../lib/meta';
import type { Page } from '../lib/routes';

/** Keeps the browser tab and the search tags right while moving between pages. `label` replaces the English title in other languages. */
export function usePageMeta(page: Page, label?: string) {
  useEffect(() => {
    const m = metaFor(page);
    document.title = label ? `${label} | Falah` : m.title;
    const tag = (selector: string, make: () => HTMLElement, attr: string, value: string) => {
      let el = document.head.querySelector<HTMLElement>(selector);
      if (!el) document.head.append((el = make()));
      el.setAttribute(attr, value);
    };
    const meta = (key: 'name' | 'property', name: string) => () => { const e = document.createElement('meta'); e.setAttribute(key, name); return e; };
    tag('meta[name="description"]', meta('name', 'description'), 'content', m.description);
    tag('meta[property="og:title"]', meta('property', 'og:title'), 'content', m.title);
    tag('meta[property="og:description"]', meta('property', 'og:description'), 'content', m.description);
    tag('meta[property="og:url"]', meta('property', 'og:url'), 'content', SITE + m.path);
    tag('meta[property="og:image"]', meta('property', 'og:image'), 'content', m.image);
    document.head.querySelectorAll('link[hreflang]').forEach((l) => l.remove());
    for (const [lang, path] of Object.entries(m.twins ?? {})) {
      const l = document.createElement('link');
      l.rel = 'alternate'; l.hreflang = lang; l.href = SITE + path;
      document.head.append(l);
    }
    document.head.querySelector('meta[name="robots"]')?.remove();
    if (m.noindex) tag('meta[name="robots"]', meta('name', 'robots'), 'content', 'noindex');
    if (page.route === 'notFound') document.head.querySelector('link[rel="canonical"]')?.remove();
    else tag('link[rel="canonical"]', () => { const l = document.createElement('link'); l.rel = 'canonical'; return l; }, 'href', SITE + (m.path === '/' ? '/' : m.path));
  }, [page, label]);
}
