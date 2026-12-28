// Drawing kit for the backgrounds: every helper returns SVG text. No people, no animals, no lettering.
export const f = (v) => +(+v).toFixed(1);
export const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

export function kit(id, w, h) {
  let n = 0;
  const defs = [];
  const uid = () => `${id}-${n++}`;
  const stops = (a) => a.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? "" : ` stop-opacity="${op}"`}/>`).join("");
  const k = {
    w, h, m: w / 2, tall: h > w, defs, uid,
    def: (make) => { const i = uid(); defs.push(make(i)); return `url(#${i})`; },
    lin: (a, x2 = 0, y2 = 1) => k.def((i) => `<linearGradient id="${i}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(a)}</linearGradient>`),
    stars(count, maxY, seed = 7, c = "#fff") {
      const r = rng(seed); let s = "";
      for (let i = 0; i < count; i++) { const y = r() ** 1.5 * maxY; s += `<circle cx="${f(r() * w)}" cy="${f(y)}" r="${f(0.6 + r() ** 5 * 2)}" opacity="${f((0.25 + r() * 0.75) * (1 - (y / maxY) * 0.8) + 0.05)}"/>`; }
      return `<g fill="${c}">${s}</g>`;
    },
    // soft rolling land from y down to the bottom
    hills(y, amp, seed, paint, waves = 2.2) {
      const r = rng(seed), a = r() * 6, b = r() * 6, g = r() * 6; let d = `M-5 ${h + 5}`;
      for (let x = -5; x <= w + w / 30; x += w / 60) { const t = (x / 1600) * 6.28; d += `L${f(x)} ${f(y - amp * (0.55 * Math.sin(t * waves * 0.5 + a) + 0.3 * Math.sin(t * waves + b) + 0.15 * Math.sin(t * waves * 2.3 + g)))}`; }
      return `<path d="${d}V${h + 5}Z" fill="${paint}"/>`;
    },
    // a dune with a sharp crest: lit side and shaded side
    dune(x, y, wd, ht, lit, shade, lean = 0.55) {
      const l = x - wd * lean, r = x + wd * (1 - lean), b = h + 10;
      return `<path d="M${f(l)} ${b}V${f(y + ht)}C${f(l + wd * 0.25)} ${f(y + ht * 0.8)} ${f(x - wd * 0.12)} ${f(y + ht * 0.1)} ${f(x)} ${f(y)}C${f(x + wd * 0.1)} ${f(y + ht * 0.16)} ${f(r - wd * 0.2)} ${f(y + ht * 0.85)} ${f(r)} ${f(y + ht)}V${b}Z" fill="${lit}"/><path d="M${f(x)} ${f(y)}C${f(x + wd * 0.1)} ${f(y + ht * 0.16)} ${f(r - wd * 0.2)} ${f(y + ht * 0.85)} ${f(r)} ${f(y + ht)}V${b}H${f(x - wd * 0.2)}C${f(x + wd * 0.06)} ${f(y + ht * 1.3)} ${f(x - wd * 0.1)} ${f(y + ht * 0.55)} ${f(x)} ${f(y)}Z" fill="${shade}"/>`;
    },
    cloud(x, y, s, paint, op = 1, seed = 5) {
      const r = rng(seed); let c = "";
      for (let i = 0; i < 11; i++) { const t = i / 10 - 0.5; c += `<ellipse cx="${f(t * 260)}" cy="${f(-(0.25 - t * t) * 130 * (0.6 + r() * 0.6))}" rx="${f(34 + r() * 26)}" ry="${f(24 + (0.25 - t * t) * 90)}"/>`; }
      return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" fill="${paint}" opacity="${op}">${c}<rect x="-165" y="-14" width="330" height="36" rx="18"/></g>`;
    },
  };
  return k;
}

// ---- buildings -------------------------------------------------------------
export const box = (x, y, w, h) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;
export const onion = (x, y, r) => `M${f(x - r * 0.84)} ${f(y)}C${f(x - r * 1.3)} ${f(y - r * 0.72)} ${f(x - r * 0.5)} ${f(y - r * 1.12)} ${f(x)} ${f(y - r * 1.7)}C${f(x + r * 0.5)} ${f(y - r * 1.12)} ${f(x + r * 1.3)} ${f(y - r * 0.72)} ${f(x + r * 0.84)} ${f(y)}Z`;
export const half = (x, y, r, k = 0.86) => `M${f(x - r)} ${f(y)}A${f(r)} ${f(r * k)} 0 0 1 ${f(x + r)} ${f(y)}Z`;
export const arch = (x, y, w, h) => `M${f(x - w / 2)} ${f(y)}V${f(y - h + w * 0.62)}Q${f(x - w / 2)} ${f(y - h + w * 0.2)} ${f(x)} ${f(y - h)}Q${f(x + w / 2)} ${f(y - h + w * 0.2)} ${f(x + w / 2)} ${f(y - h + w * 0.62)}V${f(y)}Z`;
export const finial = (x, y, s, c) => `<path d="M${f(x - 1.3 * s)} ${f(y + 4 * s)}V${f(y - 20 * s)}h${f(2.6 * s)}V${f(y + 4 * s)}Z" fill="${c}"/><circle cx="${f(x)}" cy="${f(y - 8 * s)}" r="${f(3.6 * s)}" fill="${c}"/><path transform="translate(${f(x)} ${f(y - 27 * s)}) scale(${s})" d="M-5.6 -5.6A8 8 0 1 0 5.6 -5.6A6.6 6.6 0 1 1 -5.6 -5.6Z" fill="${c}"/>`;

export function mosque(x, b, s, c, lit, { gold = c, style = "onion", rim } = {}) {
  let p = "", top = "", win = "";
  const tower = (dx, ht, r) => {
    const X = x + dx * s, T = b - ht * s, q = r * s;
    p += `M${f(X - q * 1.15)} ${b}L${f(X - q * 0.85)} ${f(T)}H${f(X + q * 0.85)}L${f(X + q * 1.15)} ${b}Z`;
    for (const t of style === "ottoman" ? [0.52, 0.74, 0.92] : [0.45, 0.74]) { const y = b - ht * s * t; p += `M${f(X - q * 1.9)} ${f(y - q * 0.7)}H${f(X + q * 1.9)}L${f(X + q)} ${f(y + q * 0.9)}H${f(X - q)}Z`; }
    if (style === "ottoman") { p += `M${f(X - q)} ${f(T)}L${f(X)} ${f(T - q * 7)}L${f(X + q)} ${f(T)}Z`; top += finial(X, T - q * 7, 0.6 * s, gold); }
    else { p += box(X - q * 1.6, T - q * 0.4, q * 3.2, q * 0.8) + box(X - q * 0.75, T - q * 2.4, q * 1.5, q * 2.2) + onion(X, T - q * 2.3, q * 1.25); top += finial(X, T - q * 4.3, 0.6 * s, gold); }
  };
  const row = (x0, x1, y, w, ht, n) => { for (let i = 0; i < n; i++) win += arch(x + (x0 + ((x1 - x0) * (i + 0.5)) / n) * s, y, w * s, ht * s); };
  if (style === "ottoman") {
    p += box(x - 210 * s, b - 88 * s, 420 * s, 90 * s) + box(x - 112 * s, b - 136 * s, 224 * s, 50 * s) + half(x, b - 136 * s, 108 * s, 0.92);
    for (const d of [-1, 1]) p += half(x + d * 118 * s, b - 88 * s, 62 * s) + half(x + d * 180 * s, b - 88 * s, 30 * s) + box(x + d * 116 * s - 7 * s, b - 156 * s, 14 * s, 70 * s) + half(x + d * 116 * s, b - 156 * s, 8 * s, 1.3);
    top += finial(x, b - 235 * s, 1.1 * s, gold);
    tower(-246, 300, 8); tower(246, 300, 8); tower(-196, 236, 7); tower(196, 236, 7);
    row(-92, 92, b - 104 * s, 11, 22, 9); row(-200, 200, b - 14 * s, 15, 38, 13);
  } else {
    p += box(x - 196 * s, b - 92 * s, 392 * s, 94 * s) + box(x - 62 * s, b - 128 * s, 124 * s, 128 * s) + box(x - 54 * s, b - 146 * s, 108 * s, 20 * s) + onion(x, b - 144 * s, 62 * s);
    for (let i = 0; i < 28; i++) p += box(x + (-195 + i * 14.1) * s, b - 99 * s, 8 * s, 8 * s);
    for (const d of [-1, 1]) for (const [dx, r] of [[98, 27], [156, 22]]) { p += box(x + (d * dx - r * 0.9) * s, b - 106 * s, r * 1.8 * s, 16 * s) + onion(x + d * dx * s, b - 105 * s, r * s); top += finial(x + d * dx * s, b - (105 + r * 1.68) * s, 0.55 * s, gold); }
    top += finial(x, b - 248 * s, 1.1 * s, gold);
    tower(-226, 252, 11); tower(226, 252, 11);
    row(-184, -70, b - 12 * s, 17, 50, 4); row(70, 184, b - 12 * s, 17, 50, 4); win += arch(x, b, 46 * s, 96 * s);
  }
  return `<path d="${p}" fill="${c}"${rim ? ` stroke="${rim}" stroke-width="1.4"` : ""}/>${top}${lit ? `<path d="${win}" fill="${lit}"/>` : ""}`;
}

export function city(k, b, c, lit, seed, { lo = 40, hi = 130, minarets = 0.12, domes = 0.3 } = {}) {
  const r = rng(seed); let p = "", win = "";
  for (let x = -20; x < k.w + 20;) {
    const w = 44 + r() * 70, h = lo + r() * (hi - lo), t = b - h, kind = r();
    p += box(x, t, w + 1, k.h - t + 5);
    if (kind < domes) p += half(x + w / 2, t + 1, w * 0.34, 1.05) + box(x + w / 2 - 1, t - w * 0.36 - 12, 2, 14);
    else if (kind < domes + minarets) { const X = x + w * 0.5; p += box(X - 6, t - 92, 12, 94) + box(X - 11, t - 62, 22, 6) + box(X - 10, t - 94, 20, 5) + onion(X, t - 94, 9); }
    else if (kind > 0.8) p += box(x + w * 0.6, t - 14, w * 0.26, 15);
    if (lit) for (let i = 0; i < 4; i++) if (r() > 0.45) win += `<path d="${arch(x + 12 + r() * (w - 24), t + 34 + r() * Math.max(10, h - 30), 8, 14)}" opacity="${f(0.45 + r() * 0.55)}"/>`;
    x += w;
  }
  return `<path d="${p}" fill="${c}"/>${lit ? `<g fill="${lit}">${win}</g>` : ""}`;
}

// ---- plants ----------------------------------------------------------------
export function palm(x, b, ht, bend, c, seed = 3) {
  const r = rng(seed), tx = x + bend, ty = b - ht, tw = Math.max(3, ht * 0.03), N = 11, J = ht < 135 ? 12 : 17; let leaf = "", rib = "";
  for (let i = 0; i < N; i++) {
    // fronds fan out from the crown; the outer ones hang
    const a = Math.PI * (1.12 - (1.24 * i) / (N - 1)) + (r() - 0.5) * 0.14, L = ht * (0.36 + r() * 0.08), C = Math.cos(a), S = Math.sin(a);
    const ex = tx + C * L, ey = ty - S * L * 0.72 + L * (0.12 + 0.34 * C * C), cx = tx + C * L * 0.5 - S * L * 0.02, cy = ty - S * L * 0.62 - L * 0.16;
    rib += `M${f(tx)} ${f(ty)}Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}`;
    for (let j = 1; j < J; j++) {
      const t = j / J, X = (1 - t) ** 2 * tx + 2 * (1 - t) * t * cx + t * t * ex, Y = (1 - t) ** 2 * ty + 2 * (1 - t) * t * cy + t * t * ey;
      const dx = 2 * (1 - t) * (cx - tx) + 2 * t * (ex - cx), dy = 2 * (1 - t) * (cy - ty) + 2 * t * (ey - cy), q = Math.hypot(dx, dy) || 1, ux = dx / q, uy = dy / q, l = L * 0.21 * Math.sin(Math.PI * (0.18 + t * 0.74));
      for (const d of [-1, 1]) leaf += `M${f(X)} ${f(Y)}q${f(l * (ux * 0.5 - uy * d * 0.5))} ${f(l * (uy * 0.5 + ux * d * 0.5))} ${f(l * (ux * 0.85 - uy * d * 0.62))} ${f(l * (uy * 0.85 + ux * d * 0.62) + l * 0.3)}`;
    }
  }
  return `<path d="M${f(x - tw)} ${b + 6}Q${f(x + bend * 0.15 - tw * 0.6)} ${f(b - ht * 0.5)} ${f(tx - tw * 0.5)} ${f(ty)}h${f(tw)}Q${f(x + bend * 0.15 + tw)} ${f(b - ht * 0.5)} ${f(x + tw)} ${b + 6}Z" fill="${c}"/><circle cx="${f(tx)}" cy="${f(ty + tw * 0.4)}" r="${f(tw * 1.1)}" fill="${c}"/><g fill="none" stroke="${c}" stroke-linecap="round"><path d="${rib}" stroke-width="${f(tw * 0.5)}"/><path d="${leaf}" stroke-width="${f(Math.max(1.2, ht * 0.0105 * (17 / J)))}"/></g>`;
}
export function tree(x, b, s, c, seed = 4) {
  const r = rng(seed); let p = "";
  for (let i = 0; i < 15; i++) { const a = r() * 6.28, q = r() ** 0.6; p += `<circle cx="${f(x + Math.cos(a) * q * 58 * s)}" cy="${f(b - 104 * s + Math.sin(a) * q * 38 * s)}" r="${f((20 + r() * 15) * s)}"/>`; }
  return `<g fill="${c}"><path d="M${f(x - 6 * s)} ${b + 4}Q${f(x)} ${f(b - 40 * s)} ${f(x - 5 * s)} ${f(b - 90 * s)}h${f(10 * s)}Q${f(x + 3 * s)} ${f(b - 40 * s)} ${f(x + 8 * s)} ${b + 4}Z"/>${p}</g>`;
}

export const starPts = (x, y, R, r, n = 8, rot = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = (Math.PI * i) / n - Math.PI / 2 + rot, q = i % 2 ? r : R; return `${f(x + q * Math.cos(a))},${f(y + q * Math.sin(a))}`; }).join(" ");
export const khatam = (x, y, R) => starPts(x, y, R, R * 0.7654, 8);
