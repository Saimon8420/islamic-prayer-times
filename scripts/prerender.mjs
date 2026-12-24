/**
 * Runs after `vite build` for the website (not the Android app). Writes one HTML page per address with its
 * own title, description and readable content, plus sitemap.xml and 404.html, from the same data the app uses.
 */
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..'), dist = join(root, 'dist'), bundle = join(root, 'node_modules/.cache/falah-pages.mjs');
await build({
  stdin: {
    contents: `
      export * from './src/lib/places';
      export * from './src/lib/routes';
      export * from './src/lib/meta';
      export { duas, categories } from './src/data/duas';
      export { sourceUrl } from './src/lib/sources';
      export { calculateQibla, calculateDistanceToMakkah } from './src/services/prayerService';`,
    resolveDir: root, loader: 'ts',
  },
  bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'warning',
});
const { PLACES, SLOTS, clockIn, nearbyPlaces, yearTimes, PATH, placePath, duaPath, metaFor, duaTitle, SITE, duas, categories, sourceUrl, calculateQibla, calculateDistanceToMakkah } = await import(pathToFileURL(bundle).href);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const link = (to, text) => `<a href="${to}">${esc(text)}</a>`;
const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const NAMES = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
const NAV = [[PATH.today, 'Today'], [PATH.qibla, 'Qibla'], [PATH.fasting, 'Fasting'], [PATH.calendar, 'Hijri calendar'], [PATH.duas, 'Duas'], [PATH.schedule, 'Monthly times'], [PATH.explore, 'Explore'], [PATH.places, 'Prayer times by city']];

const template = readFileSync(join(dist, 'index.html'), 'utf8');
if (!template.includes('<div id="root"></div>')) throw new Error('dist/index.html is not a fresh vite build');

function page(p, h1, body, crumbs) {
  const m = metaFor(p), url = SITE + m.path;
  const ld = crumbs
    ? { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([path, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) }
    : p.route === 'today'
      ? { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Falah', url: `${SITE}/`, applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', inLanguage: ['en', 'bn', 'ar'], description: m.description, image: m.image, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }
      : null;
  const head = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    m.noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`, `<meta property="og:site_name" content="Falah" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`, `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${url}" />`, `<meta property="og:image" content="${m.image}" />`,
    `<meta property="og:image:width" content="1200" />`, `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ld && `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
    // the app draws the page itself; this copy is for readers without JavaScript
    `<script>document.documentElement.classList.add('js')</script><style>.js .static{display:none}.static{max-width:880px;margin:0 auto;padding:24px 16px;font:16px/1.6 system-ui,sans-serif}.static table{border-collapse:collapse;width:100%}.static td,.static th{padding:6px;text-align:start;border-bottom:1px solid #ddd}.static [lang=ar]{font-size:24px;line-height:1.9;direction:rtl}</style>`,
  ].filter(Boolean).join('\n    ');
  const crumb = crumbs ? `<p>${crumbs.map(([path, name], i) => (i === crumbs.length - 1 ? esc(name) : link(path, name))).join(' / ')}</p>` : '';
  const html = template
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, () => head)
    .replace('<div id="root"></div>', () => `<div id="root"><div class="static">${crumb}<h1>${esc(h1)}</h1>${body}<nav>${NAV.map(([to, n]) => link(to, n)).join(' | ')}</nav></div></div>`);
  const file = join(dist, p.route === 'notFound' ? '404.html' : m.path === '/' ? 'index.html' : `${m.path.slice(1)}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  return m.noindex ? null : url;
}

const urls = [];
const add = (...a) => { const u = page(...a); if (u) urls.push(u); };
const text = (p) => `<p>${esc(metaFor(p).description)}</p>`;
const simple = (route, h1, more = '', view) => { const p = { route, view }; add(p, h1, text(p) + more); };

const bd = PLACES.filter((p) => p.country === 'Bangladesh'), world = PLACES.filter((p) => p.country !== 'Bangladesh');
const byName = (l) => [...l].sort((a, b) => a.name.localeCompare(b.name));
const placeList = (l) => list(byName(l).map((p) => link(placePath(p.slug), `${p.name}${p.nameBn ? ` (${p.nameBn})` : ''}`)));

simple('today', 'Prayer times, Qibla, fasting and Hijri calendar', `<h2>Prayer times by city</h2>${list(['dhaka', 'chattogram', 'sylhet', 'makkah', 'madinah', 'istanbul', 'london', 'new-york', 'jakarta', 'karachi'].map((s) => PLACES.find((p) => p.slug === s)).filter(Boolean).map((p) => link(placePath(p.slug), `Prayer times in ${p.name}`)))}`);
simple('qibla', 'Qibla direction');
simple('fasting', 'Suhoor and iftar times');
simple('calendar', 'Hijri calendar');
simple('schedule', 'Printable prayer timetable');
simple('explore', 'Prayer times around the world', `<p>${link('/explore/globe', 'See it on the live globe')}</p>`);
simple('explore', 'Live prayer globe', `<p>${link(PATH.explore, 'Compare cities')}</p>`, 'globe');
simple('settings', 'Settings');
simple('more', 'More');
simple('notFound', 'Page not found');

const duaItem = (d) => `<article><p lang="ar">${esc(d.arabic)}</p><p>${esc(d.translation)}</p><p>${sourceUrl(d.reference) ? link(sourceUrl(d.reference), d.reference) : esc(d.reference)}</p></article>`;
add({ route: 'duas' }, 'Duas in Arabic with meaning', text({ route: 'duas' }) + list(categories.map((c) => link(duaPath(c.id), `${duaTitle(c.label)} (${duas.filter((d) => d.category === c.id).length})`))));
for (const c of categories) {
  const p = { route: 'duas', dua: c.id };
  add(p, duaTitle(c.label), text(p) + duas.filter((d) => d.category === c.id).map(duaItem).join(''), [['/', 'Falah'], [PATH.duas, 'Duas'], [duaPath(c.id), duaTitle(c.label)]]);
}

add({ route: 'places' }, 'Prayer times by city', `${text({ route: 'places' })}<h2>Bangladesh</h2>${placeList(bd)}<h2>Around the world</h2>${placeList(world)}`);
const year = new Date().getFullYear();
const date = (month, day) => new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
for (const p of PLACES) {
  const rows = yearTimes(p, year).map((r) => `<tr><td>${date(r.month, r.day)}</td>${SLOTS.map((k) => `<td>${clockIn(r.times[k], p.tz)}</td>`).join('')}</tr>`).join('');
  add({ route: 'place', slug: p.slug }, `Prayer times in ${p.name}`,
    `${text({ route: 'place', slug: p.slug })}<h2>Through the year in ${esc(p.name)}</h2><table><thead><tr><th>Date</th>${SLOTS.map((k) => `<th>${NAMES[k]}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <h2>Which way is the Qibla from ${esc(p.name)}?</h2><p>${Math.round(calculateQibla(p.lat, p.lon))}° from north, ${calculateDistanceToMakkah(p.lat, p.lon).toLocaleString('en')} km to Makkah.</p>
    <p>Times use the Muslim World League angles and standard Asr.</p><h2>Nearby</h2>${list(nearbyPlaces(p).map((n) => link(placePath(n.slug), `Prayer times in ${n.name}`)))}`,
    [['/', 'Falah'], [PATH.places, 'Prayer times'], [placePath(p.slug), p.name]]);
}

writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`prerendered ${urls.length} addresses for the sitemap`);
