// The small pictures on the other pages (Qibla, Fasting, Calendar, Duas, Explore, Settings, city pages).
// Same drawing kit and sky colours as the Today card. No people, no animals, no lettering.
import { readFileSync } from 'fs';
import { mosque, palm, tree, onion, finial, arch, box, starPts, khatam } from './kit.mjs';
const SK = Object.fromEntries(Object.entries(JSON.parse(readFileSync(new URL('./skies.json', import.meta.url)))).map(([k, v]) => [k, v.sky]));
const NS = 'xmlns="http://www.w3.org/2000/svg"';
let n = 0;
const P = (d, c, x = '') => `<path d="${d}" fill="${c}" ${x}/>`;
const C = (x, y, r, c, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const L = (d, c, w = 1.5, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const sun = (x, y, r = 5, c = '#fff6cf') => C(x, y, r * 2.1, c, .28) + C(x, y, r, c);
const cres = (x, y, s = 1, c = '#fbeec5') => `<path transform="translate(${x} ${y}) scale(${s}) rotate(-25)" d="M3 -7A7.5 7.5 0 1 0 3 7A6 6 0 1 1 3 -7Z" fill="${c}"/>`;
const stars = (a, c = '#fff') => a.map(([x, y, r = .7]) => C(x, y, r, c, .85)).join('');
const S1 = [[6, 8], [14, 5, .5], [24, 10, .6], [46, 6], [51, 15, .5], [36, 4, .5], [8, 19, .5]];
const grad = (st, h) => { const i = `g${n++}`; return [`<linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1">${st.map(([o, c]) => `<stop offset="${(o / .68 * h).toFixed(2)}" stop-color="${c}"/>`).join('')}</linearGradient>`, `url(#${i})`]; };
function pic(sky, body, { w = 56, h = 46, hz = .84 } = {}) {
  const [d, u] = grad(typeof sky === 'string' ? SK[sky] : sky, hz);
  return `<svg ${NS} width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice"><defs>${d}</defs><rect width="${w}" height="${h}" fill="${u}"/>${body}</svg>`;
}
const flat = (a, b) => [[0, a], [.68, b]];
const ground = (c, y = 38, w = 56) => box(0, y, w, 50) && P(box(-2, y, w + 4, 50), c);
const kaaba = (x, b, s) => P(box(x - 9 * s, b - 18 * s, 18 * s, 18 * s), '#15151a') + P(box(x - 9 * s, b - 13.6 * s, 18 * s, 2.6 * s), '#e3a13b') + P(box(x + 2 * s, b - 8 * s, 3.4 * s, 6 * s), '#d9a24a');
const lantern = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${L('M0 -30V-15', '#e3b45c', 1)}${P('M-3 -13A3 3 0 0 1 3 -13L6 -9H-6Z', '#d99b36')}${P('M-6 -9H6L8 5L4 10H-4L-8 5Z', '#ffe2a0')}${L('M-6 -9L-8 5L-4 10H4L8 5L6 -9ZM-2 -9L-2.6 10M2 -9L2.6 10M-7 -2H7', '#c98529', 1.2)}${P('M-5 10H5L3 13H-3Z', '#d99b36')}</g>`;
const wave = (y, c, o = .5) => L(`M4 ${y}h7M20 ${y + 2}h10M40 ${y}h9`, c, .8, `opacity="${o}"`);
/* ── one small picture per prayer ── */
const PRAYER = {
  fajr: () => pic('fajr', stars(S1.slice(0, 6)) + mosque(30, 39, .1, '#33416f', '#ffd98a') + ground('#27335d', 38.6)),
  sunrise: () => pic('sunrise', sun(28, 30, 7, '#fffaf0') + P('M-2 34Q12 28 26 33T58 31V50H-2Z', '#d8a363') + P('M-2 40Q20 35 58 39V50H-2Z', '#bf8547')),
  dhuhr: () => pic('dhuhr', sun(42, 10, 5) + mosque(26, 39, .1, '#2f8a60', '', { gold: '#d9a24a' }) + ground('#4fa36f', 38.6)),
  asr: () => pic('asr', sun(38, 21, 5.5, '#fff1c4') + P('M-2 37Q18 29 34 35T58 33V50H-2Z', '#c98a4e') + palm(15, 40, 23, 3, '#7a4a2a') + P('M-2 40Q26 36 58 40V50H-2Z', '#a96a38')),
  maghrib: () => pic('maghrib', sun(32, 33, 7, '#ffe3a6') + P(box(-2, 34, 60, 14), '#7d2f50') + L('M26 37h12M28.5 40h7M24 43h16', '#ffc277', 1, 'opacity=".75"') + palm(11, 39, 22, 3, '#381531') + P('M-2 39Q8 35 20 39Q24 41 18 42H-2Z', '#381531')),
  isha: () => pic('isha', stars(S1) + cres(44, 11, .8) + mosque(25, 40, .1, '#1a2758', '#ffd27a', { style: 'ottoman' }) + ground('#101a40', 39.6)),
};

/* ── cities, painted with the sky that is over them now ── */
const tower = (x, y, w, b, c) => P(box(x, y, w, b - y), c);
const wins = (pts, c) => c ? pts.map(([x, y]) => P(box(x, y, 1.2, 1.6), c)).join('') : '';
const CITY = {
  dhaka: (c, g, l) => P(box(13, 20, 30, 20) + box(6, 25, 9, 15) + box(41, 25, 9, 15) + box(20, 15, 16, 6), c) + `<g fill="${l || '#fff'}" opacity="${l ? 1 : .55}"><circle cx="28" cy="28" r="4.2"/><path d="M17 34l3 -9l3 9ZM33 34l3 -9l3 9Z"/><path d="M8.5 36v-6h3v6zM44.500 36v-6h3v6z"/></g>` + P(box(-2, 39, 60, 10), g) + wave(42, '#fff', .35),
  tokyo: (c, g, l) => P('M-4 40L17 17Q20 15 23 17L46 40Z', c, 'opacity=".55"') + P('M12.400 22L17 17Q20 15 23 17L28 22L25 24L22 21.500L19.500 24.500L16 21.500Z', '#fff', 'opacity=".9"') + P('M43 9L44 9L45.500 24L50 40H47L43.500 31L40 40H37L41.500 24Z', '#d6503c') + L('M43.500 4V10M40.500 28H46.500M39.500 33H47.500', '#d6503c', 1) + P(box(-2, 39, 60, 10), g),
  jakarta: (c, g, l) => P('M27 14H29L30 32H26Z', '#f4efe4') + P('M28 7Q31 10.500 29.500 13H26.500Q25 10.500 28 7Z', '#e3a13b') + P('M19 31H37L34 35H22Z', '#f4efe4') + P(box(25, 35, 6, 4), c) + tree(9, 39, .13, c) + tree(47, 39, .13, c) + P(box(-2, 39, 60, 10), g),
  makkah: (c, g, l) => P('M-2 32Q8 20 18 28T42 25T58 30V46H-2Z', c, 'opacity=".5"') + tower(36, 14, 9, 40, c) + P('M36 14L40.500 4L45 14Z', c) + C(40.5, 18, 2.8, l || '#fff') + tower(47, 24, 5, 40, c) + tower(30, 26, 5, 40, c) + kaaba(16, 40, .85) + P(box(-2, 39.6, 60, 10), g),
  istanbul: (c, g, l) => mosque(28, 37, .105, c, l, { style: 'ottoman' }) + P(box(-2, 36.6, 60, 12), g) + wave(40, '#fff', .3),
  cairo: (c, g, l) => P('M6 40L24 14L42 40Z', c) + P('M24 14L42 40H29Z', '#000', 'opacity=".16"') + P('M32 40L43 24L54 40Z', c) + P('M43 24L54 40H46.500Z', '#000', 'opacity=".16"') + P(box(-2, 39, 60, 10), g) + palm(8, 41, 15, -2, l ? c : '#3c6b45'),
  london: (c, g, l) => tower(35, 13, 7, 40, c) + P('M34 13H43L38.500 3Z', c) + C(38.5, 18, 2.4, l || '#fff') + P(box(4, 29, 31, 11), c) + P('M6 29V25l1.500 -3l1.500 3v4zM15 29V26l1.500 -3l1.500 3v3zM24 29V25l1.500 -3l1.500 3v4z', c) + wins([[7, 33], [11, 33], [15, 33], [19, 33], [23, 33], [27, 33], [31, 33]], l) + P(box(-2, 39, 60, 10), g) + wave(42, '#fff', .3),
  'new-york': (c, g, l) => tower(3, 24, 8, 40, c) + tower(12, 18, 7, 40, c) + tower(20, 27, 6, 40, c) + tower(26, 14, 8, 40, c) + tower(27.5, 10, 5, 15, c) + L('M30 3V11', c, 1) + tower(36, 22, 7, 40, c) + P('M44 20L50 16V40H44Z', c) + tower(51, 28, 5, 40, c) + wins([[5, 27], [8, 31], [14, 21], [16, 26], [14, 32], [28, 18], [31, 22], [28, 27], [31, 33], [38, 26], [40, 31], [46, 23], [48, 29], [46, 34]], l) + P(box(-2, 39, 60, 10), g),
  other: (c, g, l) => mosque(24, 39, .085, c, l) + tower(44, 24, 6, 40, c) + tower(50, 29, 6, 40, c) + tower(1, 31, 5, 40, c) + wins([[46, 27], [46, 32], [52, 33]], l) + P(box(-2, 38.6, 60, 10), g),
};
/** Land only, by day and with lit windows. The page puts the sky behind it and fills in $c (buildings) and $g (ground). */
export const CITIES = Object.fromEntries(Object.entries(CITY).map(([k, draw]) => [k, { day: draw('$c', '$g', ''), night: draw('$c', '$g', '#ffd483') }]));
/** What stands in the sky above a city at each part of the day. */
export const ABOVE = { fajr: stars(S1), sunrise: sun(12, 27, 5), dhuhr: sun(10, 9, 4), asr: sun(50, 15, 4.5), maghrib: sun(50, 34, 5, '#ffe3a6'), isha: stars(S1) + cres(9, 10, .6), night: stars(S1) + cres(9, 10, .6) };

const FLAGS = L('M-1 3Q28 14 57 3', '#0f5a40', .9) + [['M5 5.2l5 1.6l-3.400 4z', '#c2412d'], ['M15 8l5 .8l-3 4.200z', '#e3a13b'], ['M25.500 9h5l-2.500 4.400z', '#0f7a52'], ['M36 8.800l5 -.8l-2 5z', '#c2412d'], ['M46 6.800l5 -1.600l-1.600 5.600z', '#e3a13b']].map(([d, c]) => P(d, c)).join('');
/* ── days of the Hijri year ── */
const EVENT = {
  newYear: () => pic('fajr', stars(S1) + cres(29, 15, 1.1) + P('M-2 38Q14 31 30 37T58 34V50H-2Z', '#27335d')),
  ashura: () => pic('sunrise', sun(28, 24, 6, '#fffaf0') + P(box(-2, 27, 60, 20), '#3f8fa8') + P('M-2 33Q5 28 12 33T26 33T40 33T54 33T68 33V50H-2Z', '#2f7d98') + P('M-9 40Q-2 35 5 40T19 40T33 40T47 40T61 40V50H-9Z', '#256a84') + L('M22 29.500h12', '#fffaf0', 1, 'opacity=".7"')),
  rajab: () => pic('maghrib', cres(29, 14, 1.1) + P('M-2 38Q14 32 30 37T58 35V50H-2Z', '#381531')),
  shaban: () => pic('isha', stars(S1) + cres(29, 19, 1.35) + P('M-2 38Q14 32 30 37T58 35V50H-2Z', '#101a40')),
  ramadan: () => pic('night', stars(S1.slice(0, 5)) + lantern(28, 27, .95) + lantern(11, 15, .5) + lantern(45, 15, .5)),
  lastTen: () => pic('night', stars([...S1, [18, 14, .9], [42, 13, .9], [30, 17, .5]]) + `<polygon points="${starPts(43, 9, 5, 1.3, 4)}" fill="#fff3c9"/>` + mosque(24, 40, .1, '#1c2a5e', '#ffd27a') + ground('#0c1435', 39.6)),
  eidFitr: () => pic('sunrise', sun(45, 23, 5, '#fffaf0') + mosque(26, 40, .095, '#2f8a60', '', { gold: '#d9a24a' }) + ground('#d8a363', 39.4) + FLAGS),
  eidAdha: () => pic('dhuhr', sun(46, 21, 4) + mosque(26, 40, .095, '#2f8a60', '', { gold: '#d9a24a' }) + ground('#4fa36f', 39.4) + FLAGS),
  arafah: () => pic('asr', sun(46, 12, 4.5, '#fff1c4') + P('M-2 41Q10 36 17 26Q23 17 30 18Q38 19 43 30Q48 38 58 40V50H-2Z', '#935b35') + P('M30 18Q38 19 43 30Q48 38 58 40V50H34Q38 32 30 18Z', '#7d4b2a') + P(box(27.6, 9.5, 3.4, 9.5), '#fffaf0') + P('M-2 42Q28 38 58 42V50H-2Z', '#bd7d44')),
};

/* ── dua categories ── */
const DUA = {
  prayer: () => pic(flat('#e8dcc4', '#dcc9a9'), P(arch(28, 46, 34, 44), '#0f5a40') + P(arch(28, 46, 25, 37), '#147552') + L('M28 9V17', '#e3b45c', .8) + P('M25 17H31L30 22H26Z', '#ffe2a0') + P('M20 46L22.500 36H33.500L36 46Z', '#a63a3a') + L('M25 37.500h6M24 43.500h8', '#f1cf8b', 1)),
  'morning-evening': () => `<svg ${NS} width="56" height="46" viewBox="0 0 56 46" preserveAspectRatio="xMidYMax slice"><rect width="28" height="46" fill="#fcd9ab"/><rect x="28" width="28" height="46" fill="#1b2a5e"/>${sun(14, 22, 6, '#fff6dc')}${cres(42, 17, 1)}${stars([[34, 8], [50, 9, .5], [51, 25, .6], [34, 26, .5]])}${P('M-2 36Q14 28 28 34V50H-2Z', '#d8a363')}${P('M28 34Q42 40 58 33V50H28Z', '#0f1842')}</svg>`,
  'food-drink': () => pic(flat('#f6dcb6', '#f0cb98'), P(box(-2, 35, 60, 14), '#a8532f') + [[16, 24], [21, 21], [27, 20], [32, 23], [19, 26], [25, 25], [30, 26.500]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.700" fill="${x % 2 ? '#5b2414' : '#74301a'}"/>`).join('') + P('M10 26H38Q36 37 28 37H20Q12 37 10 26Z', '#1c7f7c') + L('M12.500 30H35.500', '#e3b45c', 1.4, 'stroke-dasharray=".1 3"') + P('M42 22H51L50 37H43Z', '#fff', 'opacity=".75"') + P('M42.500 28H50.600L50 37H43Z', '#a9d8e6')),
  travel: () => pic('asr', sun(41, 17, 5, '#fff1c4') + P('M-2 32Q14 21 32 29T58 26V50H-2Z', '#d39a5c') + P('M-2 38Q20 28 58 36V50H-2Z', '#b9783f') + P('M20 48Q24 41 31 38Q36 35.500 33 32L34.600 32Q40 36 36 40Q33 43 35 48Z', '#f7e3bd') + palm(10, 39, 19, 2, '#6b4526')),
  sleep: () => pic(flat('#2b2f63', '#353a76'), P(arch(38, 30, 20, 25), '#101a45') + stars([[33, 14], [43, 12, .5], [44, 21, .5]]) + cres(38, 18, .7) + P(box(4, 24, 4, 20), '#8a5a3a') + P(box(8, 35, 46, 8), '#e9e3f4') + P('M9 35Q9 29.500 16 30T22 35Z', '#fff') + P('M20 35Q36 29 54 33V40H20Z', '#5b78c7')),
  protection: () => pic('dhuhr', P('M-2 37Q28 30 58 37V50H-2Z', '#6faf7d') + P(box(7, 17, 10, 23) + box(39, 17, 10, 23) + box(15, 24, 26, 16) + [6, 10.5, 15, 38, 42.5, 47].map((x) => box(x, 13.5, 3, 5)).join('') + [19, 24.500, 30, 35].map((x) => box(x, 21, 3, 4)).join(''), '#c79a63') + P(arch(28, 40, 9, 12), '#5d3a22') + P(arch(12, 29, 3, 6) + arch(44, 29, 3, 6), '#5d3a22')),
  forgiveness: () => pic(flat('#b9dbe6', '#e9f5ec'), P('M14 17A6 6 0 0 1 16 6A9 9 0 0 1 33 5A7 7 0 0 1 41 17Z', '#fff') + L('M18 22l-1.500 4M26 21l-1.500 4M34 22l-1.500 4M21 28l-1 3M38 28l-1 3', '#5aa5c0', 1.4) + P('M-2 40Q28 34 58 40V50H-2Z', '#7a5234') + L('M28 38V29', '#2f8a4f', 1.600) + P('M28 31Q20 31 19 25Q27 24 28 31ZM28 30Q36 30 37.500 23.500Q29 23 28 30Z', '#3aa563')),
  'daily-life': () => pic('dhuhr', sun(45, 10, 4.5) + P('M9 23L26 10L43 23Z', '#a8532f') + P(box(12, 23, 28, 17), '#f7eddc') + P(arch(26, 40, 8, 13), '#0f5a40') + P(box(15.500, 27, 5, 6) + box(31.500, 27, 5, 6), '#7fb9d6') + P(box(-2, 39.500, 60, 10), '#4fa36f') + tree(49, 40, .12, '#2f8a60')),
  prophets: () => pic('night', stars(S1) + P('M-2 42L14 21L21 27L31 11L46 30L58 24V50H-2Z', '#32406f') + P('M31 11L46 30L58 24V50H35L38 32Z', '#26325c') + P('M23 39Q23 30 28.500 30T34 39Z', '#ffd98a') + P('M-2 39Q28 36 58 39V50H-2Z', '#141d43')),
  rabbana: () => pic(flat('#0f5a40', '#17704f'), `<polygon points="${khatam(28, 16, 15)}" fill="none" stroke="#e3b45c" stroke-width=".8" opacity=".5"/>` + P('M14 44L36 27L39 29L18 45ZM42 44L20 27L17 29L38 45Z', '#8a5a3a') + P('M28 27Q18 20 7 24V12Q18 8.500 28 15Z', '#fffaf0') + P('M28 27Q38 20 49 24V12Q38 8.500 28 15Z', '#f4e9d2') + L('M11 15.500Q18 13.500 24 17M11 19Q18 17 24 20.500M45 15.500Q38 13.500 32 17M45 19Q38 17 32 20.500', '#b8a27a', .9)),
  purification: () => pic(flat('#d4ecf3', '#b6dfeb'), P('M28 5Q38 17 38 23A10 10 0 0 1 18 23Q18 17 28 5Z', '#3f9fc4') + P('M22.500 23A6 6 0 0 0 27 28.500', 'none', 'stroke="#fff" stroke-width="1.600" stroke-linecap="round" opacity=".8"') + P(box(-2, 38, 60, 10), '#6dbad3') + `<g fill="none" stroke="#fff" stroke-width="1"><ellipse cx="28" cy="40" rx="8" ry="1.700"/><ellipse cx="28" cy="40.500" rx="17" ry="3.400" opacity=".6"/></g>`),
  'hajj-umrah': () => pic('dhuhr', P('M-2 33Q8 18 20 27T40 22T58 30V46H-2Z', '#b08d63') + P(box(-2, 33, 60, 7), '#efe3cc') + [2, 8, 14, 40, 46, 52].map((x) => P(arch(x, 40, 4, 5.5), '#a98a5e')).join('') + kaaba(28, 41, 1.15) + P(box(-2, 40.500, 60, 9), '#f3ecdf')),
  nature: () => pic(flat('#6d8ba5', '#b7cbd2'), P('M12 22A7 7 0 0 1 14 9A10 10 0 0 1 33 7A8 8 0 0 1 43 22Z', '#f3f6f9') + P('M29 21L23 30H27.500L25 38L34 27.500H29.500L32 21Z', '#f5c451') + L('M16 26l-1.500 4M21 32l-1.500 4M38 26l-1.500 4M43 31l-1.500 4', '#e6f2f7', 1.400) + P('M-2 40Q18 34 34 38T58 36V50H-2Z', '#4b9166')),
  family: () => pic('sunrise', sun(12, 14, 5, '#fffaf0') + P('M-2 39Q28 33 58 39V50H-2Z', '#8db870') + P('M19 26L30 17L41 26Z', '#a8532f') + P(box(21, 26, 18, 13), '#fff6e6') + P(arch(30, 39, 5.500, 9), '#7a4a2a') + tree(10, 39, .17, '#3b8a5a') + tree(47, 40, .13, '#3b8a5a') + tree(53, 41, .08, '#3b8a5a')),
  'ramadan-fasting': () => EVENT.ramadan(),
  'illness-death': () => pic(flat('#dfeee6', '#cbe5d9'), P(box(-2, 36, 60, 12), '#8fbfa8') + P('M31 17H45L43.500 37H32.500Z', '#fff', 'opacity=".8"') + P('M31.500 24H44.500L43.500 37H32.500Z', '#a9d8e6') + L('M16 38Q17 26 21 13', '#2f7a55', 1.500) + P('M17 28Q9 28 8 21Q16 20 17 28ZM18.500 22Q12 20 13 13Q20 15 18.500 22ZM18 27Q25 27 26.500 20.500Q19 20 18 27ZM21 14Q18 9 22.500 5Q26 10 21 14Z', '#3b9468')),
};

/* ── the rest ── */
const CELL = { w: 170, h: 62, hz: .8 };
const CELLS = {
  fajr: () => pic('fajr', stars([[12, 10], [34, 18, .8], [60, 8], [92, 14, .9], [118, 7], [140, 20, .7], [158, 9]]) + mosque(85, 54, .14, '#33416f', '#ffd98a') + P('M-4 52Q40 46 85 53T174 50V66H-4Z', '#27335d'), CELL),
  sunrise: () => pic('sunrise', sun(85, 45, 12, '#fffaf0') + P('M-4 48Q40 40 85 47T174 44V66H-4Z', '#d8a363') + P('M-4 55Q60 48 174 55V66H-4Z', '#bf8547'), CELL),
  dhuhr: () => pic('dhuhr', sun(128, 14, 7) + mosque(85, 54, .14, '#2f8a60', '', { gold: '#d9a24a' }) + tree(32, 54, .2, '#4b9a6c') + P(box(-4, 53.5, 180, 12), '#4fa36f'), CELL),
  asr: () => pic('asr', sun(116, 26, 8, '#fff1c4') + P('M-4 50Q50 38 100 47T174 44V66H-4Z', '#c98a4e') + palm(52, 56, 34, 4, '#7a4a2a') + palm(68, 57, 24, 3, '#7a4a2a') + P('M-4 55Q80 49 174 56V66H-4Z', '#a96a38'), CELL),
  maghrib: () => pic('maghrib', sun(92, 45, 10, '#ffe3a6') + P(box(-4, 46, 180, 20), '#7d2f50') + L('M80 50h24M86 54h13M76 58h32', '#ffc277', 1.4, 'opacity=".75"') + palm(38, 54, 34, 4, '#381531') + P('M-4 54Q30 47 62 54Q70 57 50 58H-4Z', '#381531'), CELL),
  isha: () => pic('isha', stars([[12, 10], [34, 18, .8], [52, 7], [98, 9, .9], [118, 18], [158, 22]]) + cres(136, 15, 1) + mosque(80, 55, .14, '#1a2758', '#ffd27a', { style: 'ottoman' }) + P(box(-4, 54.5, 180, 12), '#101a40'), CELL),
};
const HOME = `<svg ${NS} width="150" height="96" viewBox="0 0 150 96">${tree(16, 82, .26, '#4b9a6c')}${mosque(74, 82, .22, '#2f8a60', '#eafaf0', { gold: '#d9a24a' })}${palm(134, 83, 40, 4, '#2f7a55')}</svg>`;
const HARAM = `<svg ${NS} width="150" height="96" viewBox="0 0 150 96">${P('M-4 82V62Q18 34 40 52T88 40T154 58V82Z', '#c9a87a')}${P('M-4 82V70Q30 52 70 66T154 64V82Z', '#b89465')}${P(box(8, 64, 134, 18), '#f3e8d2')}${[16, 28, 40, 112, 124, 136].map((x) => P(arch(x, 82, 8, 13), '#b99b6d')).join('')}${[22, 128].map((x) => P(`M${x - 2.4} 66V34H${x + 2.4}V66Z`, '#f3e8d2') + P(box(x - 4, 44, 8, 2) + box(x - 4, 34, 8, 2), '#e0cfae') + P(onion(x, 34, 2.8), '#e0cfae') + finial(x, 28, .35, '#d9a24a')).join('')}${kaaba(75, 83, 1.9)}</svg>`;
const FLAT = pic(flat('#dff1e8', '#cfe8dc'), P('M8 34H48L42 38H14Z', '#0f5a40', 'opacity=".18"') + P('M13 30L22 19H46L41 30Z', '#0f1b33') + P('M17 28.500L23.500 20.500H43.500L39.800 28.500Z', '#dff1e8') + P('M31 21.500L33.500 25H30.500Z', '#0f7a52') + L('M7 12H49', '#0f7a52', 1.2, 'stroke-dasharray="3 3"') + C(28, 12, 2.6, '#0f7a52'));
const EIGHT = pic(flat('#fdf1df', '#f8e2c0'), L('M28 23C20 10 8 12 8 23S20 36 28 23S48 10 48 23S36 36 28 23Z', '#d08a2c', 1.8, 'stroke-dasharray="1 4"') + `<g transform="rotate(24 40 14)">${P('M35.500 5H44.500V21H35.500Z', '#0f1b33')}${P('M37 7H43V18.500H37Z', '#fdf1df')}</g>` + P('M12 31l-5 -1.500l3.500 -3.500z', '#d08a2c'));
/** land only, for the suhoor and iftar tiles: the time stands on clear sky */
const DAWN = `<svg ${NS} width="170" height="44" viewBox="0 0 170 44" preserveAspectRatio="xMaxYMax slice">${mosque(128, 40, .1, '#33416f', '#ffd98a')}${P('M-4 38Q50 32 100 38T174 37V50H-4Z', '#27335d')}</svg>`;
const DUSK = `<svg ${NS} width="170" height="44" viewBox="0 0 170 44" preserveAspectRatio="xMaxYMax slice">${sun(126, 31, 8, '#ffe3a6')}${P(box(-4, 31, 180, 20), '#7d2f50')}${L('M117 35h18M121 38.500h10', '#ffc277', 1.2, 'opacity=".8"')}${palm(154, 40, 27, 3, '#381531')}${P('M132 40Q150 34 174 38V50H128Z', '#381531')}</svg>`;
const c = '#cfe6da';
const SKYLINE = `<svg ${NS} width="300" height="54" viewBox="0 0 300 54">${mosque(150, 54, .185, c)}${tree(70, 54, .17, c)}${palm(92, 54, 26, -3, c)}${palm(222, 54, 28, 3, c)}${tree(248, 54, .15, c)}${mosque(280, 54, .07, c)}${mosque(26, 54, .08, c)}</svg>`;
const BAND = `<svg ${NS} width="800" height="104" viewBox="0 0 800 104" preserveAspectRatio="xMidYMax slice">${Array.from({ length: 46 }, (_, i) => C((i * 173) % 800, (i * 37) % 70 + 4, .6 + (i % 4) * .25, '#fff', .35 + (i % 5) * .12)).join('')}${[40, 130, 215, 600, 690, 775].map((x, i) => mosque(x, 99, .1 + (i % 3) * .025, '#0f1a44', '#ffd27a', { style: i % 2 ? 'ottoman' : 'onion' })).join('')}${P('M-4 100Q200 92 400 99T804 97V110H-4Z', '#0b1335')}</svg>`;
/** Arches inside arches, for the tasbih card. */
const ARCHES = (tones, glow) => `<svg ${NS} width="340" height="180" viewBox="0 0 340 180" preserveAspectRatio="xMaxYMax slice">${tones.map((c, i) => i ? P(arch(190, 180, 150 - i * 30 + 30, 170 - i * 34 + 34), c) : '').join('')}${P(arch(190, 180, 46, 46), glow)}</svg>`;

/** file name -> picture */
export const PICS = {
  ...Object.fromEntries([['', PRAYER], ['day-', EVENT], ['dua-', DUA], ['wide-', CELLS]].flatMap(([pre, set]) => Object.entries(set).map(([k, draw]) => [pre + k, draw()]))),
  dawn: DAWN, dusk: DUSK, home: HOME, haram: HARAM, flat: FLAT, eight: EIGHT, skyline: SKYLINE, stars: BAND,
  arch: ARCHES([0, '#f8f1e4', '#f0e4cc', '#e6d4b2', '#dbc295'], '#ffe9b0'), 'arch-dark': ARCHES([0, '#212a47', '#283358', '#313e69', '#3b4a7b'], '#e8cf94'),
};
