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
      export * from './src/lib/ramadan';
      export { locales } from './src/i18n';
      export { duas } from './src/data/duas';
      export { categories, DUA_COUNT } from './src/data/duaCategories';
      export { sourceUrl } from './src/lib/sources';
      export { calculateQibla, calculateDistanceToMakkah } from './src/services/prayerService';`,
    resolveDir: root, loader: 'ts',
  },
  bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'warning',
});
const { PLACES, SLOTS, clockIn, nearbyPlaces, yearTimes, PATH, placePath, placesPath, locales, FASTS, DIVISIONS, fastOn, fastsAt, fastingFaq, ramadanAt, ramadanWords, rangeText, speakerFor, startText, yearText, duaPath, metaFor, duaTitle, SITE, duas, categories, DUA_COUNT, sourceUrl, calculateQibla, calculateDistanceToMakkah } = await import(pathToFileURL(bundle).href);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const link = (to, text) => `<a href="${to}">${esc(text)}</a>`;
const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const NAMES = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
const NAMES_BN = { fajr: 'ফজর', sunrise: 'সূর্যোদয়', dhuhr: 'যোহর', asr: 'আসর', maghrib: 'মাগরিব', isha: 'ইশা' };
for (const c of categories) {
  const n = duas.filter((d) => d.category === c.id).length;
  if (n !== DUA_COUNT[c.id]) throw new Error(`DUA_COUNT says ${DUA_COUNT[c.id]} for ${c.id}, but there are ${n}: fix src/data/duaCategories.ts`);
}

const NAV = [[PATH.today, 'Today'], [PATH.qibla, 'Qibla'], [PATH.fasting, 'Fasting'], [PATH.calendar, 'Hijri calendar'], [PATH.duas, 'Duas'], [PATH.schedule, 'Monthly times'], [PATH.explore, 'Explore'], [PATH.places, 'Prayer times by city']];

const template = readFileSync(join(dist, 'index.html'), 'utf8');
if (!template.includes('<div id="root"></div>') || !template.includes('<html lang="en">')) throw new Error('dist/index.html is not a fresh vite build');

const twinLinks = (m, tag) => (m.twins ? [...Object.entries(m.twins), ['x-default', m.twins.en]].map(([lang, path]) => `<${tag} rel="alternate" hreflang="${lang}" href="${SITE + path}" />`) : []);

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
    ...twinLinks(m, 'link'),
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
    .replace('<html lang="en">', `<html lang="${p.lang ?? 'en'}">`)
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, () => head)
    .replace('<div id="root"></div>', () => `<div id="root"><div class="static">${crumb}<h1>${esc(h1)}</h1>${body}${m.twins ? `<p>${p.lang ? link(m.twins.en, 'English') : link(m.twins.bn, 'বাংলা')}</p>` : ''}<nav>${NAV.map(([to, n]) => link(to, n)).join(' | ')}</nav></div></div>`);
  const file = join(dist, p.route === 'notFound' ? '404.html' : m.path === '/' ? 'index.html' : `${m.path.slice(1)}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  return m.noindex ? null : m;
}

const urls = [];
const add = (...a) => { const u = page(...a); if (u) urls.push(u); };
const text = (p) => `<p>${esc(metaFor(p).description)}</p>`;
const simple = (route, h1, more = '', view) => { const p = { route, view }; add(p, h1, text(p) + more); };

const bd = PLACES.filter((p) => p.country === 'Bangladesh'), world = PLACES.filter((p) => p.country !== 'Bangladesh');
const byName = (l) => [...l].sort((a, b) => a.name.localeCompare(b.name));
const placeList = (l) => list(byName(l).map((p) => link(placePath(p.slug), `${p.name}${p.nameBn ? ` (${p.nameBn})` : ''}`)));

/* Ramadan: the same words and times as the app, for the coming year at the moment of building */
const say = (language) => (key, values = {}) => (key.split('.').reduce((o, k) => o?.[k], locales[language]) ?? key).replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '');
const speakers = { en: speakerFor(say('en'), 'en', 'en-GB', 'Asia/Dhaka'), bn: speakerFor(say('bn'), 'bn', 'bn-BD', 'Asia/Dhaka') };
const ramadan = ramadanAt(new Date(), 'Asia/Dhaka');
const dayMonth = (d, s) => d.toLocaleDateString(s.locale, { day: 'numeric', month: 'long' });
const table = (heads, rows) => `<table><thead><tr>${heads.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const questions = (items) => items.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('');
function ramadanHtml(p, lang) {
  const s = speakers[lang], words = ramadanWords(p, ramadan, s, 'Muslim World League'), n = (x) => x.toLocaleString(s.locale);
  const rows = fastsAt(p, ramadan).map((f) => [n(f.n), `${f.date.toLocaleDateString(s.locale, { weekday: 'long' })}, ${dayMonth(f.date, s)}`, s.short(f.times.imsak), s.short(f.times.maghrib)]);
  return `<h2>${esc(words.title)}</h2><p>${esc(words.lead)}</p>${table([s.t('ui.table.fast'), s.t('ui.table.date'), s.t('ui.ramadan.suhoor'), s.t('ui.ramadan.iftar')], rows)}${questions(words.faq)}`;
}
function fastingRamadan() {
  const s = speakers.en;
  const rows = DIVISIONS.map((p) => { const a = fastOn(p, ramadan, 1), z = fastOn(p, ramadan, FASTS); return [link(placePath(p.slug), p.name), ...[a, z].flatMap((f) => [s.short(f.times.imsak), s.short(f.times.maghrib)])]; });
  const [a, z] = [1, FASTS].map((n) => dayMonth(fastOn(DIVISIONS[0], ramadan, n).date, s));
  return `<h2>${esc(s.t('ui.ramadan.heading', { year: yearText(ramadan, s) }))}: ${esc(s.t('ui.ramadan.divisions'))}</h2>${table(['City', `Suhoor, ${a}`, `Iftar, ${a}`, `Suhoor, ${z}`, `Iftar, ${z}`], rows)}${questions(fastingFaq(s.t))}`;
}

simple('today', 'Prayer times, Qibla, fasting and Hijri calendar', `<h2>Prayer times by city</h2>${list(['dhaka', 'chattogram', 'sylhet', 'makkah', 'madinah', 'istanbul', 'london', 'new-york', 'jakarta', 'karachi'].map((s) => PLACES.find((p) => p.slug === s)).filter(Boolean).map((p) => link(placePath(p.slug), `Prayer times in ${p.name}`)))}`);
simple('qibla', 'Qibla direction');
simple('fasting', 'Suhoor and iftar times', fastingRamadan());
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
    ${p.nameBn ? ramadanHtml(p, 'en') : ''}<h2>Which way is the Qibla from ${esc(p.name)}?</h2><p>${Math.round(calculateQibla(p.lat, p.lon))}° from north, ${calculateDistanceToMakkah(p.lat, p.lon).toLocaleString('en')} km to Makkah.</p>
    <p>Times use the Muslim World League angles and standard Asr.</p><h2>Nearby</h2>${list(nearbyPlaces(p).map((n) => link(placePath(n.slug), `Prayer times in ${n.name}`)))}`,
    [['/', 'Falah'], [PATH.places, 'Prayer times'], [placePath(p.slug), p.name]]);
}

/* the 64 districts again, in Bangla, at their own addresses */
const bnUi = (key, values) => speakers.bn.t(`ui.${key}`, values), digits = (x) => String(x).replace(/\d/g, (c) => '০১২৩৪৫৬৭৮৯'[c]);
const byBangla = (l) => [...l].sort((a, b) => a.nameBn.localeCompare(b.nameBn, 'bn'));
add({ route: 'places', lang: 'bn' }, '৬৪ জেলার নামাজের সময়সূচি', text({ route: 'places', lang: 'bn' }) + list(byBangla(bd).map((p) => link(placePath(p.slug, 'bn'), p.nameBn))));
for (const p of bd) {
  const at = { route: 'place', slug: p.slug, lang: 'bn' }, city = p.nameBn;
  const rows = yearTimes(p, year).map((r) => [dayMonth(new Date(year, r.month - 1, r.day), speakers.bn), ...SLOTS.map((k) => speakers.bn.short(r.times[k]))]);
  add(at, bnUi('place.title', { city }),
    `${text(at)}${ramadanHtml(p, 'bn')}<h2>${esc(bnUi('place.year', { city }))}</h2>${table([bnUi('table.date'), ...SLOTS.map((k) => NAMES_BN[k])], rows)}
    <h2>${esc(bnUi('place.q3', { city }))}</h2><p>${esc(bnUi('place.a3', { deg: digits(Math.round(calculateQibla(p.lat, p.lon))), km: digits(calculateDistanceToMakkah(p.lat, p.lon).toLocaleString('en')) }))}</p>
    <h2>${esc(bnUi('place.near'))}</h2>${list(nearbyPlaces(p).filter((n) => n.nameBn).map((n) => link(placePath(n.slug, 'bn'), n.nameBn)))}`,
    [['/', 'ফালাহ'], [placesPath('bn'), bnUi('place.crumb')], [placePath(p.slug, 'bn'), city]]);
}

writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.map((m) => `  <url><loc>${SITE + m.path}</loc>${twinLinks(m, 'xhtml:link').join('')}</url>`).join('\n')}\n</urlset>\n`);
console.log(`prerendered ${urls.length} addresses for the sitemap`);
