// A page without a browser, for the menus: a real tree of elements that can be asked, pressed, typed into and touched, and a graphics card that draws
// nothing. It needs no turn in the queue. What it cannot tell you: how anything looks, whether it fits, what is heard, how fast it is (lib.mjs).
//   import { open } from './glass-page.mjs';
//   const p = await open('ep=1&sc=beat-the-lamps', { w: 844, h: 390, touch: true });     // the built dist/index.html, with this query
//   await p.keyboard.press('Enter');  await p.sleep(500);  document.querySelector('.menu').innerText
// One game to a process. The clock is the game's own and runs as fast as the computer can.
import { readFileSync, unlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const G = globalThis,
  noop = () => {},
  later = G.setTimeout,
  soon = G.setImmediate;

// ---- events: down from the window and up again, as in a browser
export class Ev {
  constructor(type, o = {}) {
    Object.assign(this, { type, bubbles: true, cancelable: true, defaultPrevented: false, timeStamp: G.performance.now() }, o);
  }
  preventDefault() {
    this.defaultPrevented = true;
  }
  stopPropagation() {
    this.held = true;
  }
  stopImmediatePropagation() {
    this.held = this.over = true;
  }
}
class Target {
  heard = {};
  addEventListener(t, f, o) {
    const c = typeof o === 'boolean' ? o : !!o?.capture,
      l = (this.heard[t] ??= []);
    if (f && !l.some((x) => x.f === f && x.c === c)) l.push({ f, c, once: !!o?.once });
  }
  removeEventListener(t, f, o) {
    const c = typeof o === 'boolean' ? o : !!o?.capture;
    this.heard[t] = (this.heard[t] || []).filter((x) => x.f !== f || x.c !== c);
  }
  hear(ev, c) {
    const me = this === win ? G : this;
    ev.currentTarget = this;
    for (const x of [...(this.heard[ev.type] || [])]) {
      if (ev.over || x.c !== c) continue;
      if (x.once) this.removeEventListener(ev.type, x.f, x.c);
      if (x.f.handleEvent) x.f.handleEvent(ev);
      else x.f.call(me, ev);
    }
    if (!c && !ev.over && typeof me['on' + ev.type] === 'function') me['on' + ev.type](ev);
  }
  dispatchEvent(ev) {
    Object.defineProperty(ev, 'target', { value: this, configurable: true });
    const way = [];
    for (let n = this; n; n = n.parentNode) way.push(n);
    if (this !== win) way.push(...(way.includes(doc) ? [win] : [doc, win]));
    for (const n of [...way].reverse()) if (!ev.held) n.hear(ev, true);
    for (const n of way) if (!ev.held && (n === this || ev.bubbles)) n.hear(ev, false);
    return !ev.defaultPrevented;
  }
}

// ---- selectors: what the game and its tests use, and an error for everything else
const known = new Map();
/** cut at `c`, but not inside brackets */
const cutAt = (s, c) => {
  const out = [];
  let d = 0,
    b = 0;
  for (let i = 0; i < s.length; i++) {
    if ('(['.includes(s[i])) d++;
    if (')]'.includes(s[i])) d--;
    if (s[i] === c && !d) {
      out.push(s.slice(b, i));
      b = i + 1;
    }
  }
  return [...out, s.slice(b)];
};
const STATES = {
  disabled: (e) => e.disabled,
  checked: (e) => !!e.checked,
  focus: (e) => doc.activeElement === e,
  'focus-visible': (e) => doc.activeElement === e,
  'first-child': (e) => e.parentNode?.children[0] === e,
  'last-child': (e) => e.parentNode?.children.at(-1) === e,
};
/** one simple thing at the start of `s`: how long it is and how to tell */
function simple(s) {
  let m;
  if ((m = /^\*/.exec(s))) return [1, () => true];
  if ((m = /^\.([\w-]+)/.exec(s)))
    return [
      m[0].length,
      (
        (c) => (e) =>
          e.classList.contains(c)
      )(m[1]),
    ];
  if ((m = /^#([\w-]+)/.exec(s)))
    return [
      m[0].length,
      (
        (c) => (e) =>
          e.id === c
      )(m[1]),
    ];
  if ((m = /^\[([\w-]+)(?:([\^*$]?=)["']?([^"'\]]*)["']?)?\]/.exec(s))) {
    const [all, k, op, v] = m,
      is = { '=': (x) => x === v, '^=': (x) => x.startsWith(v), '*=': (x) => x.includes(v), '$=': (x) => x.endsWith(v) }[op] || (() => true);
    return [all.length, (e) => e.hasAttribute(k) && is(e.getAttribute(k))];
  }
  if ((m = /^:(not|is|where)\(/.exec(s))) {
    let d = 1,
      j = m[0].length;
    for (; d; j++) d += s[j] === '(' ? 1 : s[j] === ')' ? -1 : 0;
    const l = read(s.slice(m[0].length, j - 1)),
      no = m[1] === 'not';
    return [j, (e) => l.some((q) => fits(e, q)) !== no];
  }
  if ((m = /^:nth-child\((\d+)\)/.exec(s)))
    return [
      m[0].length,
      (
        (n) => (e) =>
          e.parentNode?.children[n - 1] === e
      )(+m[1]),
    ];
  if ((m = /^::?([\w-]+)/.exec(s))) return [m[0].length, STATES[m[1]] || (() => false)];
  if ((m = /^[a-z][\w-]*/i.exec(s)))
    return [
      m[0].length,
      (
        (t) => (e) =>
          e.tagName === t
      )(m[0].toUpperCase()),
    ];
  throw new Error('a selector this page cannot read: ' + s);
}
function read(s) {
  if (known.has(s)) return known.get(s);
  const l = cutAt(s, ',').map((a) => {
    const steps = [];
    let by = ' ';
    for (a = a.trim(); a;) {
      const m = /^\s*([>+~])\s*|^\s+/.exec(a);
      if (m) {
        by = m[1] || ' ';
        a = a.slice(m[0].length);
        continue;
      }
      const tests = [];
      while (a && !/^[\s>+~]/.test(a)) {
        const [n, f] = simple(a);
        tests.push(f);
        a = a.slice(n);
      }
      steps.push({ by, tests });
      by = ' ';
    }
    return steps;
  });
  known.set(s, l);
  return l;
}
function fits(e, q, n = q.length - 1) {
  if (!(e instanceof El) || e === doc || !q[n].tests.every((t) => t(e))) return false;
  if (!n) return true;
  const up = e.parentNode,
    kin = up?.children || [],
    i = kin.indexOf(e);
  if (q[n].by === '>') return fits(up, q, n - 1);
  if (q[n].by === '+') return fits(kin[i - 1], q, n - 1);
  if (q[n].by === '~') return kin.slice(0, i).some((x) => fits(x, q, n - 1));
  for (let p = up; p; p = p.parentNode) if (fits(p, q, n - 1)) return true;
  return false;
}

// ---- elements
class Txt {
  nodeType = 3;
  parentNode = null;
  constructor(t) {
    this.data = t;
  }
  get textContent() {
    return this.data;
  }
  remove() {
    out(this);
  }
}
/** counts every change of the tree: the layout is only worked out anew when something is different */
let stamp = 0;
const out = (n) => {
  const p = n.parentNode;
  if (!p) return;
  p.childNodes.splice(p.childNodes.indexOf(n), 1);
  n.parentNode = null;
  stamp++;
  if (n instanceof El && n.contains(doc.activeElement)) doc.activeElement = doc.body;
};
const BLOCK = /^(DIV|P|H\d|SMALL|LI|FIGURE|FIGCAPTION|BR|BUTTON)$/,
  VOID = /^(BR|IMG|INPUT|META|LINK|HR)$/,
  dash = (k) => 'data-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
export class El extends Target {
  nodeType = 1;
  childNodes = [];
  parentNode = null;
  attr = {};
  scrollTop = 0;
  constructor(tag = 'div') {
    super();
    this.tagName = tag.toUpperCase();
    const own = (f) => Object.assign(f, { toString: () => '' }),
      ways = {
        setProperty: (t) => (k, v) => void (t[k] = String(v)),
        removeProperty: (t) => (k) => delete t[k],
        getPropertyValue: (t) => (k) => t[k] || '',
      };
    this.style = new Proxy({}, { get: (t, k) => (ways[k] ? own(ways[k](t)) : (t[k] ?? '')), set: (t, k, v) => ((t[k] = String(v)), true) });
    this.dataset = new Proxy(
      {},
      {
        get: (_, k) => (typeof k === 'string' ? this.attr[dash(k)] : undefined),
        set: (_, k, v) => (this.setAttribute(dash(k), v), true),
        deleteProperty: (_, k) => delete this.attr[dash(k)],
      },
    );
    const now = () => (this.attr.class || '').split(/\s+/).filter(Boolean),
      put = (l) => void (this.attr.class = [...new Set(l)].join(' '));
    this.classList = {
      add: (...a) => put([...now(), ...a]),
      remove: (...a) => put(now().filter((x) => !a.includes(x))),
      toggle: (x, on = !now().includes(x)) => (put(on ? [...now(), x] : now().filter((y) => y !== x)), !!on),
      contains: (x) => now().includes(x),
    };
  }
  // what it is
  get className() {
    return this.attr.class || '';
  }
  set className(v) {
    this.attr.class = String(v);
  }
  get value() {
    return this.typed ?? this.attr.value ?? '';
  }
  set value(v) {
    if (this.attr.type === 'range') {
      const { min = 0, max = 100, step = 1 } = this.attr,
        x = Math.min(+max, Math.max(+min, +v));
      v = +(+min + Math.round((x - min) / step) * step).toFixed(6);
    }
    this.typed = String(v);
  }
  setAttribute(k, v) {
    this.attr[k] = String(v);
    if (k === 'style') for (const [, a, b] of String(v).matchAll(/([\w-]+)\s*:\s*([^;]+)/g)) this.style.setProperty(a, b);
  }
  getAttribute(k) {
    return this.attr[k] ?? null;
  }
  hasAttribute(k) {
    return k in this.attr;
  }
  removeAttribute(k) {
    delete this.attr[k];
  }
  // where it is
  get children() {
    return this.childNodes.filter((x) => x instanceof El);
  }
  get parentElement() {
    return this.parentNode === doc ? null : this.parentNode;
  }
  get firstChild() {
    return this.childNodes[0] || null;
  }
  get lastChild() {
    return this.childNodes.at(-1) || null;
  }
  get firstElementChild() {
    return this.children[0] || null;
  }
  get lastElementChild() {
    return this.children.at(-1) || null;
  }
  get nextElementSibling() {
    const k = this.parentNode?.children || [];
    return k[k.indexOf(this) + 1] || null;
  }
  get previousElementSibling() {
    const k = this.parentNode?.children || [];
    return k[k.indexOf(this) - 1] || null;
  }
  get ownerDocument() {
    return doc;
  }
  get isConnected() {
    return doc.contains(this);
  }
  contains(x) {
    for (; x; x = x.parentNode) if (x === this) return true;
    return false;
  }
  insertBefore(x, ref) {
    const n = x instanceof El || x instanceof Txt ? x : new Txt(String(x));
    out(n);
    this.childNodes.splice(ref ? this.childNodes.indexOf(ref) : this.childNodes.length, 0, n);
    n.parentNode = this;
    stamp++;
    return x;
  }
  append(...a) {
    for (const x of a) this.insertBefore(x);
  }
  appendChild(x) {
    return this.insertBefore(x);
  }
  prepend(...a) {
    const f = this.childNodes[0];
    for (const x of a) this.insertBefore(x, f);
  }
  before(...a) {
    for (const x of a) this.parentNode.insertBefore(x, this);
  }
  remove() {
    out(this);
  }
  replaceChildren(...a) {
    while (this.childNodes[0]) out(this.childNodes[0]);
    this.append(...a);
  }
  replaceWith(...a) {
    this.before(...a);
    out(this);
  }
  cloneNode(deep) {
    const e = make(this.tagName);
    Object.assign(e.attr, this.attr);
    if (deep) e.append(...this.childNodes.map((c) => (c instanceof El ? c.cloneNode(true) : c.data)));
    return e;
  }
  querySelectorAll(s) {
    const q = read(s),
      l = [],
      go = (e) => {
        for (const c of e.children) {
          if (q.some((x) => fits(c, x))) l.push(c);
          go(c);
        }
      };
    go(this);
    return l;
  }
  querySelector(s) {
    return this.querySelectorAll(s)[0] || null;
  }
  matches(s) {
    return read(s).some((q) => fits(this, q));
  }
  closest(s) {
    for (let p = this; p; p = p.parentNode) if (p.matches(s)) return p;
    return null;
  }
  // what it says
  set innerHTML(s) {
    this.replaceChildren();
    markup(this, String(s));
  }
  get innerHTML() {
    return this.childNodes.map((n) => (n instanceof El ? n.outerHTML : n.data)).join('');
  }
  get outerHTML() {
    const t = this.tagName.toLowerCase();
    return `<${t}${Object.entries(this.attr).map(([k, v]) => ` ${k}="${v}"`).join('')}>${this.innerHTML}</${t}>`; // prettier-ignore
  }
  get textContent() {
    return this.childNodes.map((n) => n.textContent).join('');
  }
  set textContent(v) {
    this.replaceChildren(...(v === '' ? [] : [String(v)]));
  }
  /** only what is not hidden, with a new line for whatever stands on a line of its own */
  get innerText() {
    let s = '';
    for (const n of this.childNodes) {
      if (n instanceof Txt) s += n.data;
      else if (n.there) s += BLOCK.test(n.tagName) ? '\n' + n.innerText + '\n' : n.innerText;
    }
    return s.replace(/\s*\n\s*/g, '\n').trim();
  }
  get there() {
    return !this.hidden && this.style.display !== 'none';
  }
  get offsetParent() {
    if (!doc.contains(this)) return null;
    for (let p = this; p !== doc; p = p.parentNode) if (!p.there || p.classList.contains('bye')) return null;
    return doc.body;
  }
  // what one can do with it
  focus() {
    if (!this.offsetParent || this.disabled || doc.activeElement === this) return;
    doc.activeElement?.blur();
    doc.activeElement = this;
    this.dispatchEvent(new Ev('focus', { bubbles: false }));
  }
  blur() {
    if (doc.activeElement !== this || this === doc.body) return;
    doc.activeElement = doc.body;
    this.dispatchEvent(new Ev('blur', { bubbles: false }));
  }
  click() {
    const [clientX, clientY] = middle(this);
    if (!this.disabled) this.dispatchEvent(new Ev('click', { clientX, clientY, button: 0 }));
  }
  requestPointerLock() {
    doc.pointerLockElement = this;
    queueMicrotask(() => doc.dispatchEvent(new Ev('pointerlockchange')));
    return Promise.resolve();
  }
  requestFullscreen() {
    return Promise.reject(new Error('there is no screen'));
  }
  animate() {
    return { finished: Promise.resolve(), cancel: noop, finish: noop, play: noop, pause: noop, addEventListener: noop };
  }
  getAnimations() {
    return [];
  }
  getBoundingClientRect() {
    const [x, y, width, height] = places().get(this) || [0, 0, 0, 0];
    return { x, y, width, height, left: x, top: y, right: x + width, bottom: y + height };
  }
  get offsetWidth() {
    return this.getBoundingClientRect().width || 160;
  }
  get offsetHeight() {
    return this.getBoundingClientRect().height || 46;
  }
  get scrollHeight() {
    return this.offsetHeight;
  }
  get clientHeight() {
    return this.offsetHeight;
  }
  get clientWidth() {
    return this.offsetWidth;
  }
}
for (const k of ['select', 'scrollIntoView', 'scrollTo', 'setPointerCapture', 'releasePointerCapture']) El.prototype[k] = noop;
for (const k of ['id', 'src', 'type', 'min', 'max', 'step', 'alt'])
  Object.defineProperty(El.prototype, k, {
    get() {
      return this.attr[k] ?? '';
    },
    set(v) {
      this.attr[k] = String(v);
    },
  });
for (const k of ['hidden', 'disabled'])
  Object.defineProperty(El.prototype, k, {
    get() {
      return k in this.attr;
    },
    set(v) {
      if (v) this.attr[k] = '';
      else delete this.attr[k];
      stamp++;
    },
  });
const SIGNS = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0' },
  plain = (t) => t.replace(/&(#\d+|\w+);/g, (m, k) => (k[0] === '#' ? String.fromCodePoint(+k.slice(1)) : (SIGNS[k] ?? m)));
/** text with tags in it, into an element */
function markup(into, s) {
  const open = [into],
    /* a tag with its attributes, or everything up to the next one */
    re = /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|([^<]+|<)/gi;
  for (const [, end, tag, rest, self, text] of s.matchAll(re)) {
    if (text) open.at(-1).append(plain(text));
    else if (end) {
      const i = open.findLastIndex((e, k) => k && e.tagName === tag.toUpperCase());
      if (i > 0) open.length = i;
    } else if (tag) {
      const e = make(tag);
      for (const [, k, a, b, c] of rest.matchAll(/([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g))
        e.setAttribute(k, plain(a ?? b ?? c ?? ''));
      open.at(-1).append(e);
      if (!self && !VOID.test(e.tagName)) open.push(e);
    }
  }
}

// ---- where things are, roughly: under each other, and beside each other where the style sheets say so. Enough for "the next line down"
let done = -1,
  rects = new Map();
const beside = (e) => /\b(pno|tabs|less|three|krow|foot|pads|top|frow)\b/.test(e.className) || (/\bcols\b/.test(e.className) && G.innerHeight <= 480);
function places() {
  if (done === stamp) return rects;
  done = stamp;
  rects = new Map();
  const put = (e, x, y, w) => {
    const l = e.children.filter((c) => c.there),
      press = /^(BUTTON|INPUT)$/.test(e.tagName);
    let hh = 0;
    if (press || !l.length) {
      hh = press ? 48 : 22;
      for (const c of [e, ...l]) rects.set(c, [x, y, w, hh]);
      return hh;
    }
    if (beside(e)) l.forEach((c, i) => (hh = Math.max(hh, put(c, x + (i * w) / l.length, y, w / l.length - 6))));
    else for (const c of l) hh += put(c, x, y + hh, w) + 4;
    rects.set(e, [x, y, w, hh]);
    return hh;
  };
  put(doc.body, 20, 0, 600);
  return rects;
}
const middle = (e) => {
  const r = e.getBoundingClientRect();
  return [r.x + r.width / 2, r.y + r.height / 2];
};
/** the smallest thing at this place */
const thingAt = (x, y) => {
  let best = null,
    size = 1e12;
  for (const [e, [l, t, w, hh]] of places())
    if (x >= l && x <= l + w && y >= t && y <= t + hh && w * hh <= size && e.offsetParent) {
      best = e;
      size = w * hh;
    }
  return best;
};

// ---- pictures that are never painted
const pen = (canvas) => {
  const measureText = (s) => {
      const px = +(/([\d.]+)px/.exec(kept.font)?.[1] || 10),
        width = String(s).length * px * 0.55;
      return {
        width,
        actualBoundingBoxAscent: px * 0.7,
        actualBoundingBoxDescent: px * 0.2,
        actualBoundingBoxLeft: 0,
        actualBoundingBoxRight: width,
        fontBoundingBoxAscent: px * 0.8,
        fontBoundingBoxDescent: px * 0.2,
      };
    },
    dots = (w, h, v = 0) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(0, w * h * 4)).fill(v) }),
    blend = () => ({ addColorStop: noop }),
    kept = {
      canvas,
      font: '10px x',
      globalAlpha: 1,
      measureText,
      getImageData: (x, y, w, h) => dots(w, h, 120),
      createImageData: (w, h) => dots(w, h),
      createLinearGradient: blend,
      createRadialGradient: blend,
      createConicGradient: blend,
      createPattern: () => ({ setTransform: noop }),
      getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
      getLineDash: () => [],
      isPointInPath: () => false,
    };
  return new Proxy(kept, { get: (t, k) => (k in t ? t[k] : noop) });
};
/** the names three.js compares, by their real numbers. Everything else gets a number of its own */
const GL = {
  VERSION: 7938,
  SHADING_LANGUAGE_VERSION: 35724,
  VIEWPORT: 2978,
  SCISSOR_BOX: 3088,
  ACTIVE_UNIFORMS: 35718,
  ACTIVE_ATTRIBUTES: 35721,
  FRAMEBUFFER_COMPLETE: 36053,
  TRIANGLES: 4,
};
const MOST = { 34930: 16, 35660: 16, 3379: 8192, 34076: 8192, 34921: 16, 36347: 4096, 36348: 31, 36349: 1024, 36183: 4, 35375: 24 };
const card = (canvas) => {
  let n = 40000;
  const SIZE = new Int32Array([0, 0, 640, 360]),
    can = {
      canvas,
      drawingBufferWidth: 640,
      drawingBufferHeight: 360,
      drawingBufferColorSpace: 'srgb',
      MAX_TEXTURE_IMAGE_UNITS: 34930,
      MAX_VERTEX_TEXTURE_IMAGE_UNITS: 35660,
      MAX_TEXTURE_SIZE: 3379,
      MAX_CUBE_MAP_TEXTURE_SIZE: 34076,
      MAX_VERTEX_ATTRIBS: 34921,
      MAX_VERTEX_UNIFORM_VECTORS: 36347,
      MAX_VARYING_VECTORS: 36348,
      MAX_FRAGMENT_UNIFORM_VECTORS: 36349,
      MAX_SAMPLES: 36183,
      MAX_UNIFORM_BUFFER_BINDINGS: 35375,
      ...GL,
      getContextAttributes: () => ({ alpha: false, depth: true, antialias: false, stencil: false, premultipliedAlpha: true }),
      getExtension: () => new Proxy({}, { get: () => noop }),
      getSupportedExtensions: () => [],
      getParameter: (p) => ({ 7938: 'WebGL 2.0', 35724: 'WebGL GLSL ES 3.00', 2978: SIZE, 3088: SIZE, ...MOST })[p] ?? 0,
      getShaderPrecisionFormat: () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }),
      getProgramParameter: (_, p) => (p === GL.ACTIVE_UNIFORMS || p === GL.ACTIVE_ATTRIBUTES ? 0 : true),
      getShaderParameter: () => true,
      getAttribLocation: () => -1,
      getUniformBlockIndex: () => 0,
      checkFramebufferStatus: () => GL.FRAMEBUFFER_COMPLETE,
      getError: () => 0,
      isContextLost: () => false,
      clientWaitSync: () => 37146,
    };
  for (const k of ['getProgramInfoLog', 'getShaderInfoLog', 'getShaderSource']) can[k] = () => '';
  for (const k of ['getActiveUniform', 'getActiveAttrib', 'getUniformLocation']) can[k] = () => null;
  return new Proxy(can, {
    get: (t, k) => (k in t ? t[k] : typeof k === 'string' && /^[A-Z0-9_]+$/.test(k) ? (t[k] = n++) : /^create/.test(k) ? () => ({}) : noop),
  });
};
class Canvas extends El {
  width = 300;
  height = 150;
  getContext(k) {
    return k === '2d' ? (this.flat ??= pen(this)) : /^webgl/.test(k) ? (this.deep ??= card(this)) : null;
  }
  toDataURL() {
    return 'data:image/jpeg;base64,AAAA';
  }
  toBlob(f) {
    f(new Blob([]));
  }
}
class Img extends El {
  naturalWidth = 1;
  naturalHeight = 1;
  complete = true;
  constructor() {
    super('img');
  }
  get src() {
    return this.attr.src || '';
  }
  set src(v) {
    this.attr.src = v;
    queueMicrotask(() => this.dispatchEvent(new Ev('load', { bubbles: false })));
  }
  decode() {
    return Promise.resolve();
  }
}
const make = (t) => (/^canvas$/i.test(t) ? new Canvas('canvas') : /^img$/i.test(t) ? new Img() : new El(t));
const win = new Target(),
  doc = new El('#document');

// ---- the clock: whoever waits, waits for this one
const clock = { t: 1000, n: 0, jobs: new Map() };
const inTime = (f, ms = 0, ...a) => {
  clock.jobs.set(++clock.n, { at: clock.t + Math.max(0, +ms || 0), f: () => f(...a) });
  return clock.n;
};
/** 16 ms of the game, then a breath for whatever has been promised, over and over */
function pump() {
  clock.t += 16;
  for (const [id, j] of [...clock.jobs].sort((a, b) => a[1].at - b[1].at)) {
    if (j.at > clock.t || !clock.jobs.delete(id)) continue;
    try {
      j.f();
    } catch (e) {
      console.error('uncaught', e);
    }
  }
  soon(pump);
}

// ---- the page
const KEYS = { Enter: 'Enter', Escape: 'Escape', Space: ' ' };
/** `init(arg)` runs before the game does, `keep: false` is a browser that keeps nothing, `store` what it has kept so far */
export async function open(query = '', { w = 1024, h = 576, touch = false, keep = true, store = {}, init, arg } = {}) {
  const errs = [],
    kept = new Map(Object.entries(store)),
    html = new El('html'),
    body = new El('body'),
    set = (k, value) => Object.defineProperty(G, k, { value, configurable: true, writable: true }),
    tell = (...a) => {
      const s = a.map((x) => x?.stack || String(x)).join(' ');
      if (!/could not record/.test(s)) errs.push(s.slice(0, 900));
    },
    /* a window in which every try to keep something throws */
    may = (f) => {
      if (!keep) throw new Error('SecurityError: nothing is kept here');
      return f();
    };
  doc.nodeType = 9;
  doc.append(html);
  html.append(new El('head'), body);
  Object.assign(doc, {
    documentElement: html,
    head: html.children[0],
    body,
    activeElement: body,
    hidden: false,
    visibilityState: 'visible',
    pointerLockElement: null,
    fullscreenElement: null,
    fonts: { load: async () => [], ready: Promise.resolve(), add: noop, check: () => true },
    createElement: make,
    createElementNS: (_, t) => make(t),
    createTextNode: (t) => new Txt(t),
    getElementById: (id) => doc.querySelector('#' + id),
    elementFromPoint: thingAt,
    exitFullscreen: async () => {},
    exitPointerLock: () => {
      doc.pointerLockElement = null;
      queueMicrotask(() => doc.dispatchEvent(new Ev('pointerlockchange')));
    },
  });
  for (const k of ['window', 'self', 'top', 'parent']) set(k, G);
  for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) set(k, win[k].bind(win));
  set('document', doc);
  set('location', { search: '?' + query, href: 'http://x/?' + query, hash: '', pathname: '/', origin: 'http://x', reload: noop });
  set('history', { replaceState: noop, pushState: noop });
  set('localStorage', {
    getItem: (k) => may(() => kept.get(k) ?? null),
    setItem: (k, v) => may(() => void kept.set(k, String(v))),
    removeItem: (k) => may(() => void kept.delete(k)),
    key: (i) => [...kept.keys()][i] ?? null,
    get length() {
      return kept.size;
    },
  });
  set('matchMedia', (q) => ({
    matches: /coarse/.test(q) ? touch : /pointer: fine/.test(q) ? !touch : /max-aspect-ratio/.test(q) ? w <= h : false,
    addEventListener: noop,
    removeEventListener: noop,
  }));
  set('innerWidth', w);
  set('innerHeight', h);
  set('devicePixelRatio', 1);
  set('screen', { width: w, height: h, orientation: {} });
  set('navigator', {
    userAgent: 'node',
    platform: 'x',
    language: 'en-US',
    maxTouchPoints: touch ? 5 : 0,
    clipboard: { writeText: async () => {} },
    vibrate: () => true,
    getGamepads: () => [],
  });
  set('getComputedStyle', () => ({ paddingLeft: '0', paddingTop: '0', paddingRight: '0', paddingBottom: '0', getPropertyValue: () => '' }));
  set('getSelection', () => null);
  set('performance', { now: () => clock.t, mark: noop, measure: noop, getEntriesByType: () => [] });
  set('setTimeout', inTime);
  set('clearTimeout', (id) => void clock.jobs.delete(id));
  set('requestAnimationFrame', (f) => inTime(() => f(clock.t), 1));
  set('cancelAnimationFrame', (id) => void clock.jobs.delete(id));
  for (const k of ['Event', 'KeyboardEvent', 'MouseEvent', 'PointerEvent']) set(k, Ev);
  for (const k of ['HTMLElement', 'Element', 'Node', 'HTMLInputElement', 'HTMLVideoElement']) set(k, El);
  set('HTMLCanvasElement', Canvas);
  set('HTMLImageElement', Img);
  set('Image', Img);
  for (const k of ['WebGL2RenderingContext', 'WebGLRenderingContext']) set(k, class {});
  for (const k of ['MutationObserver', 'ResizeObserver', 'IntersectionObserver'])
    set(
      k,
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  set(
    'ImageData',
    class {
      constructor(data, width, height) {
        Object.assign(this, { data, width, height });
      }
    },
  );
  set('Path2D', function () {
    return new Proxy({}, { get: () => noop });
  });
  console.error = tell;
  console.warn = noop;
  process.on('unhandledRejection', (e) => tell('unhandled', e));
  process.on('uncaughtException', (e) => tell('uncaught', e));
  init?.(arg);

  const page = readFileSync(process.env.HTML || join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html'), 'utf8'),
    from = page.indexOf('>', page.indexOf('<body')) + 1;
  markup(body, page.slice(from, page.lastIndexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, ''));
  const a = page.indexOf('>', page.indexOf('<script type="module"')) + 1,
    js = join(tmpdir(), `glass-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  writeFileSync(js, page.slice(a, page.indexOf('</script>', a)));
  soon(pump);
  try {
    await import(js);
  } finally {
    unlinkSync(js);
  }

  // ---- used like a page of the browser (lib.mjs): only what the tests need
  const sleep = (ms = 0) => new Promise((r) => inTime(r, ms)),
    key = (type, k) => {
      const code = /^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : k,
        on = doc.contains(doc.activeElement) ? doc.activeElement : body,
        ev = new Ev(type, { code, key: KEYS[code] || code.replace(/^(Key|Digit)/, '').replace(/^[A-Z]$/, (c) => c.toLowerCase()), repeat: false });
      /* what a browser does with a button by itself */
      if (on.dispatchEvent(ev) && on.tagName === 'BUTTON' && (type === 'keydown' ? code === 'Enter' : code === 'Space')) on.click();
    },
    at = (s) => {
      const e = doc.querySelector(s);
      if (!e) throw new Error('nothing like ' + s);
      return e;
    },
    finger = (e, x, y) => {
      const o = { pointerId: 1, pointerType: 'touch', clientX: x, clientY: y, button: 0 };
      for (const t of ['pointerdown', 'pointerup', 'click']) e.dispatchEvent(new Ev(t, o));
    };
  return {
    errs,
    kept,
    sleep,
    evaluate: async (f, x) => f(x),
    waitForTimeout: sleep,
    async waitForFunction(f, x, { timeout = 30000 } = {}) {
      for (const end = clock.t + timeout; clock.t < end;) {
        const v = await f(x);
        if (v) return v;
        await sleep(32);
      }
      throw new Error('waited too long');
    },
    keyboard: {
      press: async (k) => (key('keydown', k), key('keyup', k)),
      down: async (k) => key('keydown', k),
      up: async (k) => key('keyup', k),
      type: async (t) => [...t].forEach((c) => (key('keydown', c), key('keyup', c))),
    },
    tap: async (s) => finger(at(s), ...middle(at(s))),
    click: async (s) => at(s).click(),
    touchscreen: {
      tap: async (x, y) => {
        const e = thingAt(x, y);
        if (e) finger(e.closest('button,input') || e, x, y);
      },
    },
    /** only fingers on the glass: the left half belongs to one thumb, the right half to the other */
    context: () => ({
      close: async () => {},
      newCDPSession: async () => {
        let on = null;
        return {
          send: async (_, { type, touchPoints: [q] }) => {
            const o = { pointerId: 1, pointerType: 'touch', clientX: q?.x, clientY: q?.y, button: 0 };
            if (type === 'touchStart') on = doc.querySelector(q.x < w * 0.45 ? '.touch .l' : '.touch .r');
            on?.dispatchEvent(new Ev({ touchStart: 'pointerdown', touchMove: 'pointermove' }[type] || 'pointerup', o));
          },
        };
      },
    }),
    screenshot: async () => Buffer.alloc(0),
    close: async () => {},
    /** a pause by the clock on the wall, for whoever waits for something outside the game */
    rest: (ms = 0) => new Promise((r) => later(r, ms)),
  };
}
