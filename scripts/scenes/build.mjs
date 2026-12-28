// Draws every picture in the app: npm run gen:scenes
// Everything is worked out here once, so the page only has to show still images.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { kit } from './kit.mjs';
import { HERO, iftar, arcade, band } from './scenes.mjs';
import { PICS, CITIES, ABOVE } from './pics.mjs';

const OUT = 'src/assets/scenes';
const SKIES = JSON.parse(readFileSync(new URL('./skies.json', import.meta.url)));
/** wide: beside the text (cut from the left). tall: under it on a phone (cut from both sides). Shown 1:1, never scaled. */
const SIZES = { wide: { w: 2400, h: 372, Y: 250, cx: 2076, u: 1, dense: 2 }, tall: { w: 680, h: 500, Y: 372, cx: 340, u: 0.68, dense: 1.6 } };

/** The dark-mode copy of a daytime picture: dimmer, a little richer, pulled towards night blue. */
function dim(hex, level = 0.56, blue = 0.2) {
  const n = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1);
  const rgb = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
  const grey = 0.213 * rgb[0] + 0.715 * rgb[1] + 0.072 * rgb[2];
  const night = [20, 29, 72];
  return '#' + rgb.map((v, i) => Math.round(Math.min(255, Math.max(0, (grey + (v - grey) * 1.4) * level)) * (1 - blue) + night[i] * blue).toString(16).padStart(2, '0')).join('');
}
const dimAll = (svg) => svg.replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})(?=")/gi, (c) => dim(c));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
let total = 0;
const save = (name, svg) => { total += svg.length; writeFileSync(`${OUT}/${name}.svg`, svg); };
const skies = {};

for (const [id, { tone, sky }] of Object.entries(SKIES)) {
  const day = tone === 'light';
  skies[id] = { tone, light: sky };
  if (day) skies[id].dark = sky.map(([o, c]) => [o, dim(c)]);
  for (const [size, s] of Object.entries(SIZES)) {
    for (const layer of ['sky', 'land']) {
      const k = Object.assign(kit(id[0] + layer[0], s.w, s.h), s);
      const body = HERO[id][layer](k);
      if (!body) continue;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}" viewBox="0 0 ${s.w} ${s.h}" preserveAspectRatio="none"><defs>${k.defs.join('')}</defs>${body}</svg>`;
      save(`${id}-${layer}-${size}`, svg);
      if (day) save(`${id}-${layer}-${size}-dark`, dimAll(svg));
    }
  }
}
for (const [name, svg] of [['iftar', iftar()], ['arcade', arcade()]]) { save(name, svg); save(`${name}-dark`, dimAll(svg)); }
save('band', band());
writeFileSync('src/redesign/skies.json', JSON.stringify(skies, null, 1) + '\n');

// the small pictures of the other pages: one file each, so a page only loads its own
const SMALL = 'src/assets/pics';
rmSync(SMALL, { recursive: true, force: true });
mkdirSync(SMALL, { recursive: true });
let small = 0;
const thin = (svg) => svg.replace(/ fill="none" (?=stroke)/g, ' fill="none" ').replace(/ +(?=\/?>)/g, '').replace(/(\d)\.0+(?=\D)/g, '$1');
for (const [name, svg] of Object.entries(PICS)) { const s = thin(svg); small += s.length; writeFileSync(`${SMALL}/pic-${name}.svg`, s); }
writeFileSync('src/redesign/cities.json', JSON.stringify({ above: ABOVE, land: Object.fromEntries(Object.entries(CITIES).map(([k, v]) => [k, { day: thin(v.day), night: thin(v.night) }])) }) + '\n');
console.log(`wrote ${SMALL}, ${Object.keys(PICS).length} files, ${Math.round(small / 1024)} KB`);
console.log(`wrote ${OUT}, ${Math.round(total / 1024)} KB`);
