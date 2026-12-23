// The game without a browser: enough of a page for its logic to run in Node. Nothing is drawn and nothing is heard, so it needs no turn in the queue,
// an episode takes well under a minute, and the clock is the game's own: a run with the same seed is always the same run.
//   import { game } from './nodraw.mjs';
//   const g = await game('bot=1&only=1&ep=3');          // the built dist/index.html, with this query
//   await g.run(60, () => g.log.some((l) => l.done));   // up to 60 seconds of game time, or until this is true
// One game to a process (the game's modules are loaded once). What it cannot tell you: pictures, layout, real keys, sound, speed. For those there is lib.mjs.
import { readFileSync, unlinkSync, writeFileSync } from 'fs';
import { tmpdir, setPriority } from 'os';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const noop = () => {};
const G = globalThis;
class Bus {
  constructor() {
    this.on = {};
  }
  addEventListener(t, f) {
    (this.on[t] ??= []).push(f);
  }
  removeEventListener(t, f) {
    this.on[t] = (this.on[t] || []).filter((x) => x !== f);
  }
  dispatchEvent(e) {
    e.target ??= this;
    e.preventDefault ??= noop;
    e.stopPropagation ??= noop;
    for (const f of [...(this.on[e.type] || [])]) f.handleEvent ? f.handleEvent(e) : f.call(this, e);
    return true;
  }
}
class Style {
  setProperty(k, v) {
    this[k] = v;
  }
  getPropertyValue(k) {
    return this[k] || '';
  }
  removeProperty(k) {
    delete this[k];
  }
}
class Classes extends Set {
  add(...a) {
    a.forEach((x) => super.add(x));
    return this;
  }
  remove(...a) {
    a.forEach((x) => super.delete(x));
  }
  contains(x) {
    return super.has(x);
  }
  toggle(x, on = !super.has(x)) {
    if (on) super.add(x);
    else super.delete(x);
    return on;
  }
}
/** a 2D canvas that measures text roughly and paints nothing */
const flat = (cv) => {
  const st = { canvas: cv, font: '16px' },
    img = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(4, Math.round(w) * Math.round(h) * 4)) }),
    grad = () => ({ addColorStop: noop, setTransform: noop }),
    fn = {
      createLinearGradient: grad,
      createRadialGradient: grad,
      createConicGradient: grad,
      createPattern: grad,
      getImageData: (x, y, w, h) => img(w, h),
      createImageData: (w, h) => (typeof w === 'object' ? img(w.width, w.height) : img(w, h)),
      measureText: (t) => {
        const s = +(/(\d+(?:\.\d+)?)px/.exec(st.font)?.[1] || 16),
          w = String(t).length * s * 0.52;
        return {
          width: w,
          actualBoundingBoxAscent: s * 0.7,
          actualBoundingBoxDescent: s * 0.2,
          actualBoundingBoxLeft: 0,
          actualBoundingBoxRight: w,
          fontBoundingBoxAscent: s * 0.8,
          fontBoundingBoxDescent: s * 0.2,
        };
      },
      getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
      isPointInPath: () => false,
      getLineDash: () => [],
    };
  return new Proxy(st, { get: (t, k) => (k in t ? t[k] : (fn[k] ?? noop)), set: (t, k, v) => ((t[k] = v), true) });
};
/** a graphics card that agrees to everything */
const card = (cv) => {
  const ids = {},
    names = {};
  let n = 5000;
  const id = (k) => (ids[k] ??= ((names[++n] = k), n)),
    fn = {
      canvas: cv,
      getContextAttributes: () => ({ alpha: false, antialias: false, depth: true, stencil: false }),
      getExtension: (x) => (/astc|etc|pvrtc|s3tc|bptc|rgtc|multiview|parallel|debug|timer/i.test(x) ? null : {}),
      getSupportedExtensions: () => [],
      getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
      getParameter: (p) => {
        const k = names[p] || '';
        return /VERSION/.test(k)
          ? 'WebGL 2.0'
          : /VIEWPORT|SCISSOR_BOX/.test(k)
            ? new Int32Array([0, 0, 960, 540])
            : /RENDERER|VENDOR/.test(k)
              ? 'nobody'
              : 4096;
      },
      getProgramParameter: (_, p) => (/ACTIVE/.test(names[p] || '') ? 0 : true),
      getShaderParameter: () => true,
      getProgramInfoLog: () => '',
      getShaderInfoLog: () => '',
      getShaderSource: () => '',
      checkFramebufferStatus: () => id('FRAMEBUFFER_COMPLETE'),
      getError: () => 0,
      isContextLost: () => false,
      getUniformLocation: () => null,
      getAttribLocation: () => -1,
    };
  return new Proxy(fn, {
    get: (t, k) =>
      typeof k === 'symbol' ? undefined : k in t ? t[k] : /^[A-Z][A-Z0-9_]*$/.test(k) ? id(k) : /^create|^fenceSync/.test(k) ? () => ({}) : noop,
    set: (t, k, v) => ((t[k] = v), true),
  });
};
class El extends Bus {
  constructor(tag = 'div') {
    super();
    this.tagName = tag.toUpperCase();
    this.nodeType = 1;
    this.style = new Style();
    this.classList = new Classes();
    this.dataset = {};
    this.children = this.childNodes = [];
    this.attrs = {};
    this.parentNode = null;
    this.text = '';
    this.hidden = false;
    Object.assign(this, {
      width: 300,
      height: 150,
      offsetWidth: 100,
      offsetHeight: 30,
      clientWidth: 960,
      clientHeight: 540,
      scrollTop: 0,
      value: '',
    });
  }
  get className() {
    return [...this.classList].join(' ');
  }
  set className(v) {
    this.classList.clear();
    this.classList.add(...String(v).split(/\s+/).filter(Boolean));
  }
  get innerHTML() {
    return this.text;
  }
  set innerHTML(v) {
    this.text = String(v);
    this.children.length = 0;
  }
  get textContent() {
    return this.text.replace(/<[^>]*>/g, '') + this.children.map((c) => c.textContent ?? '').join('');
  }
  set textContent(v) {
    this.innerHTML = v;
  }
  get innerText() {
    return this.textContent;
  }
  set innerText(v) {
    this.innerHTML = v;
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
    if (k === 'class') this.className = v;
    if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-(.)/g, (_, c) => c.toUpperCase())] = String(v);
  }
  getAttribute(k) {
    return this.attrs[k] ?? null;
  }
  hasAttribute(k) {
    return k in this.attrs;
  }
  removeAttribute(k) {
    delete this.attrs[k];
  }
  toggleAttribute(k, on = !(k in this.attrs)) {
    if (on) this.attrs[k] = '';
    else delete this.attrs[k];
  }
  appendChild(c) {
    if (c == null) return c;
    if (typeof c !== 'object') {
      this.text += c;
      return c;
    }
    c.parentNode?.removeChild?.(c);
    c.parentNode = this;
    this.children.push(c);
    return c;
  }
  append(...a) {
    a.forEach((c) => this.appendChild(c));
  }
  prepend(...a) {
    this.append(...a);
  }
  insertBefore(c) {
    return this.appendChild(c);
  }
  removeChild(c) {
    const n = this.children.indexOf(c);
    if (n >= 0) this.children.splice(n, 1);
    c.parentNode = null;
    return c;
  }
  remove() {
    this.parentNode?.removeChild(this);
  }
  replaceChildren(...a) {
    this.innerHTML = '';
    this.append(...a);
  }
  replaceWith(c) {
    this.parentNode?.appendChild(c);
    this.remove();
  }
  get firstChild() {
    return this.children[0] || null;
  }
  get firstElementChild() {
    return this.children[0] || null;
  }
  get lastElementChild() {
    return this.children.at(-1) || null;
  }
  get parentElement() {
    return this.parentNode;
  }
  get isConnected() {
    return true;
  }
  all(f, out = []) {
    for (const c of this.children) {
      if (f(c)) out.push(c);
      c.all?.(f, out);
    }
    return out;
  }
  /** only the last part of a selector is looked at: '.panel .list button' finds every button */
  test(sel) {
    const s = sel.trim().split(/\s+/).pop(),
      cls = [...s.matchAll(/\.([\w-]+)/g)].map((x) => x[1]),
      id = s.match(/#([\w-]+)/)?.[1],
      tag = s.match(/^([a-z]+\d?)/)?.[1],
      at = s.match(/\[([\w-]+)(?:="([^"]*)")?\]/);
    return (e) =>
      e instanceof El &&
      cls.every((c) => e.classList.contains(c)) &&
      (!id || e.id === id || e.attrs.id === id) &&
      (!tag || e.tagName.toLowerCase() === tag) &&
      (!at || (at[2] === undefined ? at[1] in e.attrs : e.attrs[at[1]] === at[2]));
  }
  querySelectorAll(s) {
    return s.split(',').flatMap((x) => this.all(this.test(x)));
  }
  querySelector(s) {
    return this.querySelectorAll(s)[0] || (this.text ? new El() : null);
  }
  closest() {
    return null;
  }
  matches() {
    return false;
  }
  contains() {
    return false;
  }
  getContext(k) {
    return k === '2d' ? (this.c2 ??= flat(this)) : (this.gl ??= card(this));
  }
  toDataURL() {
    return 'data:,';
  }
  toBlob(f) {
    f(null);
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, right: 960, bottom: 540, width: 960, height: 540, x: 0, y: 0 };
  }
  click() {
    this.onclick?.({ target: this, preventDefault: noop, stopPropagation: noop });
    this.dispatchEvent({ type: 'click' });
  }
  animate() {
    return { finished: Promise.resolve(), cancel: noop, onfinish: null };
  }
  requestPointerLock() {
    return Promise.resolve();
  }
  requestFullscreen() {
    return Promise.resolve();
  }
  getAnimations() {
    return [];
  }
}
for (const k of ['focus', 'blur', 'setPointerCapture', 'releasePointerCapture', 'scrollIntoView']) El.prototype[k] = noop;
/** the clock of the page: it only moves when the game does */
const clock = { t: 0, jobs: [], n: 0 };
const later = G.setTimeout;
/** window and document, with a query and whatever has been saved before (`store`: an object, like localStorage) */
export function page(query = '', store = {}) {
  const set = (k, value) => Object.defineProperty(G, k, { value, writable: true, configurable: true }),
    doc = new El('document'),
    win = new Bus(),
    byId = {};
  Object.assign(doc, {
    body: new El('body'),
    documentElement: new El('html'),
    head: new El('head'),
    createElement: (t) => new El(t),
    createElementNS: (_, t) => new El(t),
    createTextNode: (t) => Object.assign(new El('span'), { text: String(t) }),
    getElementById: (id) => (byId[id] ??= Object.assign(new El(), { id })),
    fonts: { ready: Promise.resolve(), load: () => Promise.resolve([]), add: noop, check: () => true },
    hidden: false,
    visibilityState: 'visible',
    pointerLockElement: null,
    exitPointerLock: noop,
    hasFocus: () => true,
    activeElement: null,
  });
  doc.querySelectorAll = (s) => Object.values(byId).flatMap((e) => e.querySelectorAll(s));
  doc.querySelector = (s) => (/^#[\w-]+$/.test(s) ? doc.getElementById(s.slice(1)) : doc.querySelectorAll(s)[0] || null);
  for (const k of ['window', 'self', 'top', 'parent']) set(k, G);
  for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) set(k, win[k].bind(win));
  set('document', doc);
  set('location', { search: '?' + query, href: 'http://x/?' + query, hash: '', origin: 'http://x', pathname: '/', reload: noop });
  set('history', { replaceState: noop, pushState: noop });
  set('navigator', {
    userAgent: 'node',
    platform: 'Linux',
    language: 'en-US',
    languages: ['en-US'],
    maxTouchPoints: 0,
    hardwareConcurrency: 4,
    getGamepads: () => [],
    vibrate: noop,
    clipboard: { writeText: async () => {} },
  });
  set('innerWidth', 960);
  set('innerHeight', 540);
  set('devicePixelRatio', 1);
  set('screen', { width: 960, height: 540, orientation: { type: 'landscape-primary', addEventListener: noop } });
  set('matchMedia', () => ({ matches: false, addEventListener: noop, removeEventListener: noop }));
  set('getComputedStyle', () => new Style());
  const ls = {
    getItem: (k) => store[k] ?? null,
    setItem: (k, v) => void (store[k] = String(v)),
    removeItem: (k) => void delete store[k],
    clear: () => Object.keys(store).forEach((k) => delete store[k]),
    key: (n) => Object.keys(store)[n] ?? null,
    get length() {
      return Object.keys(store).length;
    },
  };
  set('localStorage', ls);
  set('sessionStorage', ls);
  /* the frame loop is ours */
  set('requestAnimationFrame', () => 1);
  set('cancelAnimationFrame', noop);
  set('performance', { now: () => clock.t, mark: noop, measure: noop, getEntriesByType: () => [] });
  Date.now = () => 1.7e12 + clock.t;
  set('setTimeout', (f, ms = 0, ...a) => {
    clock.jobs.push({ id: ++clock.n, at: clock.t + ms, f: () => f(...a) });
    return clock.n;
  });
  set('clearTimeout', (id) => void (clock.jobs = clock.jobs.filter((j) => j.id !== id)));
  set('setInterval', () => 0);
  set('clearInterval', noop);
  set('requestIdleCallback', (f) => G.setTimeout(() => f({ timeRemaining: () => 10, didTimeout: false }), 0));
  for (const k of ['HTMLElement', 'HTMLCanvasElement', 'HTMLImageElement', 'HTMLVideoElement', 'HTMLButtonElement', 'HTMLInputElement', 'Element', 'Node', 'Audio']) set(k, El); // prettier-ignore
  const Watch = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  for (const k of ['ResizeObserver', 'IntersectionObserver', 'MutationObserver']) set(k, Watch);
  set(
    'Image',
    class extends El {
      constructor() {
        super('img');
      }
    },
  );
  set(
    'OffscreenCanvas',
    class extends El {
      constructor(w, h) {
        super('canvas');
        this.width = w;
        this.height = h;
      }
    },
  );
  set(
    'ImageData',
    class {
      constructor(a, b, c) {
        const own = typeof a !== 'number';
        this.width = own ? b : a;
        this.height = own ? c : b;
        this.data = own ? a : new Uint8ClampedArray(a * b * 4);
      }
    },
  );
  for (const k of ['Path2D', 'PointerEvent', 'WebGLRenderingContext', 'WebGL2RenderingContext']) set(k, class {});
  set('FontFace', class {});
  set('createImageBitmap', async () => ({ width: 1, height: 1, close: noop }));
  set('CSS', { supports: () => true, escape: (s) => s });
  set('alert', noop);
  set('confirm', () => true);
  set('open', noop);
  return { doc, win, store };
}
/**
 * Loads the built game. Gives back { g: window.__g, E, log: window.__log, errors, store, tick(n, dt), run(seconds, until, dt), rest() }.
 * `dt`: 1/60 unless you say otherwise; 1/30 is good enough for everything that is not about how something feels
 */
export async function game(query = '', o = {}) {
  try {
    setPriority(10);
  } catch {
    /* then not */
  }
  const { store, doc, win } = page(query, o.store),
    file = o.html || process.env.HTML || join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html'),
    html = readFileSync(file, 'utf8'),
    a = html.indexOf('>', html.indexOf('<script type="module"')) + 1,
    js = join(tmpdir(), `nodraw-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`),
    errors = [],
    keep = (...x) => errors.push(x.map((y) => String(y?.stack || y)).join(' ').slice(0, 900)); // prettier-ignore
  console.error = keep;
  console.warn = noop;
  process.on('unhandledRejection', (e) => keep('unhandled', e));
  for (const [k, v] of Object.entries(o.window || {})) G[k] = v;
  writeFileSync(js, html.slice(a, html.lastIndexOf('</script>')));
  try {
    await import(js);
  } finally {
    unlinkSync(js);
  }
  const rest = (ms = 0) => new Promise((r) => later(r, ms));
  let steps = 0;
  const tick = async (n = 1, dt = 1 / 60) => {
    const E = G.__g.E;
    for (let k = 0; k < n; k++) {
      clock.t += dt * 1000;
      if (clock.jobs.length) {
        const due = clock.jobs.filter((j) => j.at <= clock.t).sort((x, y) => x.at - y.at);
        if (due.length) {
          clock.jobs = clock.jobs.filter((j) => j.at > clock.t);
          for (const j of due) j.f();
        }
      }
      E.draw = false;
      E.step(dt);
      for (let m = 0; m < 6; m++) await null;
      /* what has been loaded, thrown away or thrown gets its turn */
      if (++steps % 60 === 0) await rest();
    }
  };
  for (let k = 0; k < 100 && !G.__g; k++) await rest(5);
  if (!G.__g) throw new Error('the game did not start: ' + errors.slice(0, 2).join('\n'));
  await tick(2);
  return {
    g: G.__g,
    E: G.__g.E,
    log: G.__log || [],
    errors,
    store,
    doc,
    win,
    tick,
    rest,
    /** up to so many seconds of game time. True when `until` came true */
    run: async (sec, until = () => false, dt = 1 / 60) => {
      const end = clock.t + sec * 1000;
      while (clock.t < end) {
        await tick(4, dt);
        if (await until()) return true;
      }
      return false;
    },
  };
}
