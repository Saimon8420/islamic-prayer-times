/**
 * The prayer globe. The graphics card works out every pixel fresh, so it is sharp at any size
 * and turning it costs almost nothing. Kept free of React: Globe.tsx wraps it.
 */
import type { Place } from '../lib/places';
const RAD = Math.PI / 180,
  FIT = 0.94;

/** The point on earth where the sun is overhead. */
export function sun(d: Date) {
  const n = d.getTime() / 864e5 + 2440587.5 - 2451545,
    L = (280.46 + 0.9856474 * n) % 360,
    g = (357.528 + 0.9856003 * n) * RAD;
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD,
    e = 23.439 * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(lam), Math.cos(lam)) / RAD,
    dec = Math.asin(Math.sin(e) * Math.sin(lam));
  const gmst = (280.46061837 + 360.98564736629 * n) % 360;
  return { lon: ((((ra - gmst) % 360) + 540) % 360) - 180, dec };
}
/** Which prayer time a spot is in: 0 fajr, 1 morning, 2 dhuhr, 3 asr, 4 maghrib, 5 isha. The shader below does the same sum. */
export function zone(sphi: number, cphi: number, phi: number, lonDeg: number, s: { lon: number; dec: number }, shadow = 1) {
  let H = lonDeg - s.lon;
  H = ((((H + 540) % 360) + 360) % 360) - 180;
  const alt = Math.asin(Math.max(-1, Math.min(1, sphi * Math.sin(s.dec) + cphi * Math.cos(s.dec) * Math.cos(H * RAD)))) / RAD;
  if (H < 0) return alt < -18 ? 5 : alt < -0.833 ? 0 : 1;
  if (alt < -17) return 5;
  if (alt < -0.833) return 4;
  return alt < Math.atan(1 / (shadow + Math.tan(Math.abs(phi - s.dec)))) / RAD ? 3 : 2;
}
const VS = `#version 300 es
in vec2 p;out vec2 v;void main(){v=p/${FIT};gl_Position=vec4(p,0.,1.);}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2D;
in vec2 v;out vec4 o;uniform sampler2D map;uniform vec2 c,s;uniform float lon0,dark,texel,shadow;uniform vec3 col[6];
const float PI=3.14159265359;
float up(float x){return clamp(x/max(fwidth(x),1e-6)+.5,0.,1.);}
void main(){
  float q=length(v),px=fwidth(q);
  vec2 xy=q>.9995?v/q*.9995:v;float z=sqrt(1.-dot(xy,xy));
  vec3 P=vec3(z*c.x-xy.y*c.y,xy.x,xy.y*c.x+z*c.y);
  vec3 S=vec3(cos(s.y)*cos(s.x),cos(s.y)*sin(s.x),sin(s.y));
  float alt=asin(clamp(dot(P,S),-1.,1.)),lat=asin(clamp(P.z,-1.,1.)),D=PI/180.;
  float pm=up(P.y*cos(s.x)-P.x*sin(s.x));
  float th=atan(1./(shadow+tan(min(abs(lat-s.y),1.569))));
  float day=up(alt+.833*D);
  vec3 am=mix(mix(col[5],col[0],up(alt+18.*D)),col[1],day);
  vec3 af=mix(mix(col[5],col[4],up(alt+17.*D)),mix(col[3],col[2],up(alt-th)),day);
  vec3 k=mix(am,af,pm);
  vec2 uv=vec2(lon0+atan(P.y,P.x)/(2.*PI)+.5,.5-lat/PI),gx=dFdx(uv),gy=dFdy(uv);gx.x-=round(gx.x);gy.x-=round(gy.x);
  float m=textureGrad(map,uv,gx,gy).r;
  float mag=max(texel*length(vec2(length(gx),length(gy)))*1.2,.0);
  float w=clamp(.5*max(mag,.35),.16,.5),L=smoothstep(.5-w,.5+w,m);
  vec3 sea=mix(mix(vec3(1.),k,.40),mix(vec3(.075,.10,.18),k,.34),dark),land=mix(k*.94,k,dark);
  vec3 r=mix(sea,land,L);
  r*=mix(.70,1.,smoothstep(0.,.62,z))*(1.+.07*dot(normalize(vec3(-.5,.6,.62)),vec3(xy,z)));
  r=mix(r,mix(vec3(.80,.90,1.),vec3(.45,.62,.95),dark),pow(1.-z,4.)*.38);
  float a=clamp((1.-q)/px+.5,0.,1.),g=pow(clamp(1.-(q-1.)/.063,0.,1.),2.6)*mix(.34,.42,dark);
  vec3 G=vec3(.36,.58,.93);float A=a+(1.-a)*g;
  o=vec4(r*a+G*g*(1.-a),A);
}`;
const PV = `#version 300 es
in vec3 a;uniform vec2 c;uniform float lon0,size;out float h;out float f;
void main(){float l=a.x-lon0*6.28318530718,x=cos(a.y)*sin(l),k=cos(a.y)*cos(l),y=c.x*sin(a.y)-c.y*k,z=c.y*sin(a.y)+c.x*k;
h=a.z;f=smoothstep(.06,.2,z);gl_Position=vec4(x*${FIT},y*${FIT},0.,1.);gl_PointSize=(a.z>.5?21.:9.)*size;}`;
const PF = `#version 300 es
precision highp float;in float h;in float f;out vec4 o;
void main(){float R=h>.5?10.5:4.5,d=length(gl_PointCoord-.5)*2.*R,w=max(fwidth(d),.05);
float out1=clamp((R-.5-d)/w+.5,0.,1.),in1=clamp(((h>.5?7.:3.)-d)/w+.5,0.,1.);
vec3 e=h>.5?vec3(1.):vec3(.06,.11,.2),n=h>.5?vec3(.06,.11,.2):vec3(1.);float A=mix(h>.5?1.:.55,1.,in1)*out1*f;o=vec4(mix(e,n,in1)*A,A);}`;

export type Globe = NonNullable<ReturnType<typeof createGlobe>>;
export function createGlobe(landPath: string, colors: number[][], text: { names: string[]; label: string }, cities: Place[]) {
  const names = text.names;
  const box = document.createElement('div'),
    cv = document.createElement('canvas');
  box.className = 'gw';
  box.append(cv);
  box.tabIndex = 0;
  box.setAttribute('role', 'application');
  box.setAttribute('aria-label', text.label);
  const context = cv.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!context) return null;
  const gl: WebGL2RenderingContext = context;
  const prog = (v: string, f: string) => {
    const p = gl.createProgram()!;
    for (const [t, s] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ] as const) {
      const h = gl.createShader(t)!;
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)!);
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)!);
    return p;
  };
  let A: WebGLProgram,
    B: WebGLProgram,
    va: WebGLVertexArrayObject,
    vb: WebGLVertexArrayObject,
    pts: WebGLBuffer,
    texW = 4096;
  const u: Record<string, WebGLUniformLocation | null> = {};
  const setup = () => {
    A = prog(VS, FS);
    B = prog(PV, PF);
    for (const n of ['c', 's', 'lon0', 'dark', 'texel', 'shadow', 'col', 'map']) u[n] = gl.getUniformLocation(A, n);
    for (const n of ['c', 'lon0', 'size']) u['p' + n] = gl.getUniformLocation(B, n);
    va = gl.createVertexArray()!;
    gl.bindVertexArray(va);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    let l = gl.getAttribLocation(A, 'p');
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    vb = gl.createVertexArray()!;
    gl.bindVertexArray(vb);
    pts = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, pts);
    l = gl.getAttribLocation(B, 'a');
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0);
    texW = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 4096);
    const m = document.createElement('canvas');
    m.width = texW;
    m.height = texW / 2;
    const x = m.getContext('2d')!;
    x.fillStyle = '#000';
    x.fillRect(0, 0, texW, texW / 2);
    x.scale(texW / 18000, texW / 18000);
    x.fillStyle = '#fff';
    x.fill(new Path2D(landPath), 'evenodd');
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, m);
    gl.generateMipmap(gl.TEXTURE_2D);
    m.width = m.height = 0;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    dots();
  };
  const S = { lon: 80, lat: 18, vx: 0, vy: 0, time: Date.now(), dark: false, shadow: 1, sel: cities[0] };
  const dots = () => {
    const o = cities.filter((c) => c !== S.sel);
    const a = new Float32Array([...o, S.sel].flatMap((c, i) => [c.lon * RAD, c.lat * RAD, i === o.length ? 1 : 0]));
    gl.bindBuffer(gl.ARRAY_BUFFER, pts);
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
  };
  const labels = names.map((n, i) => {
    const e = document.createElement('span');
    e.className = 'lb';
    e.textContent = n;
    box.append(e);
    return { e, x: 0, y: 0, on: false, skip: i === 1 };
  });
  const tag = document.createElement('span');
  tag.className = 'lb tag';
  box.append(tag);
  let css = 0,
    scale = 1,
    raf = 0,
    last = 0,
    slow = 0,
    frames = 0,
    fly: null | { a: number; b: number; c: number; d: number; t: number } = null,
    tick: null | ((dt: number) => boolean) = null,
    down = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const project = (la: number, lo: number) => {
    const f = la * RAD,
      g = (lo - S.lon) * RAD,
      sl = Math.sin(S.lat * RAD),
      cl = Math.cos(S.lat * RAD),
      k = Math.cos(f) * Math.cos(g);
    return { x: (css / 2) * (1 + FIT * Math.cos(f) * Math.sin(g)), y: (css / 2) * (1 - FIT * (cl * Math.sin(f) - sl * k)), z: sl * Math.sin(f) + cl * k };
  };
  function size() {
    css = box.clientWidth;
    const w = Math.min(1800, Math.round(css * Math.min(3, devicePixelRatio || 1) * scale));
    if (w && cv.width !== w) {
      cv.width = cv.height = w;
    }
  }
  function paint(dt: number) {
    if (!css || gl.isContextLost()) return;
    const g = gl,
      s = sun(new Date(S.time)),
      la = S.lat * RAD,
      lon0 = (((S.lon % 360) + 360) % 360) / 360;
    g.viewport(0, 0, cv.width, cv.height);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    g.useProgram(A);
    g.bindVertexArray(va);
    g.uniform2f(u.c, Math.cos(la), Math.sin(la));
    g.uniform2f(u.s, (s.lon - S.lon) * RAD, s.dec);
    g.uniform1f(u.lon0, lon0);
    g.uniform1f(u.dark, S.dark ? 1 : 0);
    g.uniform1f(u.texel, texW);
    g.uniform1f(u.shadow, S.shadow);
    g.uniform3fv(
      u.col,
      colors.flat().map((x) => x / 255),
    );
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.useProgram(B);
    g.bindVertexArray(vb);
    g.uniform2f(u.pc, Math.cos(la), Math.sin(la));
    g.uniform1f(u.plon0, lon0);
    g.uniform1f(u.psize, cv.width / css);
    g.drawArrays(g.POINTS, 0, cities.length);
    // labels sit in the middle of each colour and glide instead of jumping
    const N = 36,
      cen = names.map(() => [0, 0, 0]),
      sl = Math.sin(la),
      cl = Math.cos(la);
    let all = 0;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = ((i + 0.5) / N) * 2 - 1,
          y = 1 - ((j + 0.5) / N) * 2,
          q = x * x + y * y;
        if (q > 0.74) continue;
        const z = Math.sqrt(1 - q),
          sp = y * cl + z * sl,
          ph = Math.asin(Math.max(-1, Math.min(1, sp))),
          c = cen[zone(sp, Math.cos(ph), ph, S.lon + Math.atan2(x, z * cl - y * sl) / RAD, s, S.shadow)];
        c[0] += x;
        c[1] += y;
        c[2]++;
        all++;
      }
    const p = project(S.sel.lat, S.sel.lon),
      f = 1 - Math.exp(-dt / 90);
    const put: number[][] = [];
    labels.forEach((l, i) => {
      const c = cen[i],
        on = !l.skip && c[2] > all * (l.on ? 0.045 : 0.06);
      if (c[2]) {
        const x = (css / 2) * (1 + (FIT * c[0]) / c[2]);
        let y = (css / 2) * (1 - (FIT * c[1]) / c[2]);
        if (p.z > 0.1 && Math.abs(x - p.x) < 75 && Math.abs(y - (p.y - 14)) < 40) y = p.y + 34;
        if (on) {
          for (const o of put) if (Math.abs(o[0] - x) < 78 && Math.abs(o[1] - y) < 32) y = o[1] + (y < o[1] && o[1] - 32 > 0 ? -32 : 32);
          put.push([x, y]);
        }
        const k = l.on ? f : 1;
        l.x += (x - l.x) * k;
        l.y += (y - l.y) * k;
        moving = moving || Math.abs(x - l.x) + Math.abs(y - l.y) > 0.4;
        l.e.style.transform = `translate3d(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px,0) translate(-50%,-50%)`;
      }
      if (on !== l.on) {
        l.on = on;
        l.e.style.opacity = on ? '1' : '0';
      }
    });
    tag.style.opacity = p.z > 0.1 ? '1' : '0';
    tag.style.transform = `translate3d(${p.x.toFixed(1)}px,${(p.y - 25).toFixed(1)}px,0) translate(-50%,-50%)`;
  }
  let moving = false;
  function frame(t: number) {
    raf = 0;
    if (!box.isConnected) {
      tick = null;
      last = 0;
      return;
    }
    const gap = last ? t - last : 16.7,
      dt = Math.min(50, gap);
    last = t;
    moving = false;
    if (fly) {
      const k = Math.min(1, (fly.t += dt) / 650),
        e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      S.lon = fly.a + fly.b * e;
      S.lat = fly.c + fly.d * e;
      if (k === 1) fly = null;
      moving = true;
    } else if (!down && Math.hypot(S.vx, S.vy) > 0.002) {
      S.lon += S.vx * dt;
      S.lat = Math.max(-75, Math.min(75, S.lat + S.vy * dt));
      const k = Math.exp(-dt / 420);
      S.vx *= k;
      S.vy *= k;
      moving = true;
    }
    if (tick) {
      if (tick(dt)) moving = true;
      else tick = null;
    }
    paint(dt);
    // weak phone: lower the sharpness a step instead of dropping frames
    if (moving && gap < 200) {
      frames++;
      if (gap > 24) slow++;
      if (frames >= 40) {
        if (slow > 20 && scale > 0.5) {
          scale *= 0.8;
          size();
        }
        frames = slow = 0;
      }
    }
    if (moving || down) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  const go = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  let st: null | { x: number; y: number; t: number; m: number } = null,
    pick: (c: Place) => void = () => {};
  box.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    st = { x: e.clientX, y: e.clientY, t: e.timeStamp, m: 0 };
    down = true;
    fly = null;
    S.vx = S.vy = 0;
    box.setPointerCapture(e.pointerId);
    go();
  });
  box.addEventListener('pointermove', (e) => {
    if (!st) return;
    const k = 180 / Math.PI / ((css / 2) * FIT),
      dx = e.clientX - st.x,
      dy = e.clientY - st.y,
      dt = Math.max(1, e.timeStamp - st.t);
    st.m += Math.hypot(dx, dy);
    S.lon -= dx * k;
    S.lat = Math.max(-75, Math.min(75, S.lat + dy * k));
    const a = Math.min(1, dt / 40);
    S.vx += ((-dx * k) / dt - S.vx) * a;
    S.vy += ((dy * k) / dt - S.vy) * a;
    st.x = e.clientX;
    st.y = e.clientY;
    st.t = e.timeStamp;
  });
  const end = (e: PointerEvent) => {
    const q = st;
    st = null;
    down = false;
    if (!q) return;
    if (calm || e.timeStamp - q.t > 70) S.vx = S.vy = 0;
    if (e.type === 'pointerup' && q.m < 6) {
      S.vx = S.vy = 0;
      const b = box.getBoundingClientRect();
      let best: Place | null = null,
        bd = 24;
      for (const c of cities) {
        const p = project(c.lat, c.lon);
        if (p.z < 0.1) continue;
        const d = Math.hypot(b.left + p.x - e.clientX, b.top + p.y - e.clientY);
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
      if (best) {
        pick(best);
      }
    }
    go();
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  box.addEventListener('keydown', (e) => {
    const d = ({ ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] } as Record<string, number[]>)[e.key];
    if (!d) return;
    e.preventDefault();
    api.fly(S.lon + d[0], S.lat + d[1]);
  });
  cv.addEventListener('webglcontextlost', (e) => e.preventDefault());
  cv.addEventListener('webglcontextrestored', () => {
    setup();
    go();
  });
  const ro = new ResizeObserver(() => {
    size();
    paint(1e3);
  });
  ro.observe(box);
  const api = {
    el: box,
    state: S,
    redraw: go,
    onPick(f: (c: Place) => void) {
      pick = f;
    },
    select(c: Place, name = c.name) {
      S.sel = c;
      tag.textContent = name;
      dots();
      go();
    },
    fly(lon: number, lat: number) {
      S.vx = S.vy = 0;
      const b = ((((lon - S.lon + 540) % 360) + 360) % 360) - 180;
      lat = Math.max(-75, Math.min(75, lat));
      if (calm) {
        S.lon += b;
        S.lat = lat;
      } else fly = { a: S.lon, b, c: S.lat, d: lat - S.lat, t: 0 };
      go();
    },
    run(f: (dt: number) => boolean) {
      tick = f;
      go();
    },
    stop() {
      tick = null;
    },
    destroy() {
      cancelAnimationFrame(raf);
      tick = null;
      ro.disconnect();
      box.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  setup();
  api.select(S.sel);
  return api;
}
