// Just enough of a browser for the level code and for three.js in plain Node: a canvas that counts instead of painting,
// and a graphics card that agrees to everything and keeps the books: what was drawn, what lies in its memory, which shaders were made.
// The first line of a bundle (see bundle.mjs). Everything it knows is in globalThis.__page.
const P = (globalThis.__page = {
  /** true: shaders only tell about their pictures. Everything else a shader wants to know is then not worked out, which is a third of the time */
  lean: false,
  /** 2D canvases: how many, how much was painted on them, and how often one was drawn onto itself (slow in every browser: copy from a small one) */
  canvas: { made: 0, ops: 0, self: 0, selfMB: 0, last: null },
  /** the graphics card */
  gpu: { programs: 0, textures: 0, textureMB: 0, targetMB: 0, buffers: 0, bufferMB: 0, uploads: 0, uploadMB: 0 },
});
const noop = () => {},
  set = (k, value) => Object.defineProperty(globalThis, k, { value, writable: true, configurable: true });

// ---- paper
const grad = () => ({ addColorStop: noop, setTransform: noop });
class Ctx {
  constructor(c) {
    this.canvas = c;
    this.font = '10px x';
  }
  measureText(t) {
    const px = +(/([\d.]+)px/.exec(this.font) || [0, 10])[1],
      w = String(t).length * px * 0.5;
    return {
      width: w,
      actualBoundingBoxAscent: px * 0.7,
      actualBoundingBoxDescent: px * 0.2,
      actualBoundingBoxLeft: 0,
      actualBoundingBoxRight: w,
      fontBoundingBoxAscent: px * 0.8,
      fontBoundingBoxDescent: px * 0.2,
    };
  }
  getImageData(x, y, w, h) {
    return new globalThis.ImageData(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }
  createImageData(w, h) {
    return typeof w === 'object' ? this.getImageData(0, 0, w.width, w.height) : this.getImageData(0, 0, w, h);
  }
  getTransform() {
    return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  }
  getLineDash() {
    return [];
  }
  isPointInPath() {
    return false;
  }
  drawImage(im) {
    P.canvas.ops++;
    if (im !== this.canvas) return;
    P.canvas.self++;
    P.canvas.selfMB += (im.width * im.height * 4) / 1e6;
    P.canvas.last ??= new Error('a canvas is drawn onto itself').stack;
  }
}
for (const k of ['createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern']) Ctx.prototype[k] = grad;
for (const k of 'save restore beginPath closePath moveTo lineTo quadraticCurveTo bezierCurveTo arc arcTo ellipse rect roundRect fill stroke clip fillRect strokeRect clearRect fillText strokeText translate rotate scale transform setTransform resetTransform putImageData setLineDash reset'.split(
  ' ',
))
  // prettier-ignore
  Ctx.prototype[k] = () => void P.canvas.ops++;

// ---- the graphics card. Types of uniforms have their real numbers, because three compares them with its own; all others are made up as they are asked for
const TYPE = { float: 0x1406, vec2: 0x8b50, vec3: 0x8b51, vec4: 0x8b52, int: 0x1404, ivec2: 0x8b53, ivec3: 0x8b54, ivec4: 0x8b55, uint: 0x1405, uvec2: 0x8dc6, uvec3: 0x8dc7, uvec4: 0x8dc8, bool: 0x8b56, mat2: 0x8b5a, mat3: 0x8b5b, mat4: 0x8b5c, sampler2D: 0x8b5e, sampler3D: 0x8b5f, samplerCube: 0x8b60, sampler2DShadow: 0x8b62, samplerCubeShadow: 0x8dc5, sampler2DArray: 0x8dc1, sampler2DArrayShadow: 0x8dc4, isampler2D: 0x8dca, usampler2D: 0x8dd2 }; // prettier-ignore
const BYTES = { RGBA8: 4, SRGB8_ALPHA8: 4, RGBA16F: 8, RGBA32F: 16, RGB16F: 8, RGB8: 4, SRGB8: 4, R8: 1, RG8: 2, R16F: 2, RG16F: 4, R32F: 4, RG32F: 8, R11F_G11F_B10F: 4, RGB9_E5: 4, RGB10_A2: 4, DEPTH_COMPONENT16: 2, DEPTH_COMPONENT24: 4, DEPTH_COMPONENT32F: 4, DEPTH24_STENCIL8: 4, RGBA: 4, RGB: 4, RED: 1, RG: 2, R32UI: 4, R32I: 4, RGBA32UI: 16 }; // prettier-ignore
const seenIf = new Map();
/** what the driver would keep of a shader: the uniforms that are left when every #if has been decided */
export function uniforms(src) {
  const D = new Map(),
    on = [true],
    was = [],
    out = [];
  const known = (e) => {
    let s = e.replace(/\/\/.*|\/\*.*?\*\//g, '').replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, n) => (D.has(n) ? 1 : 0));
    for (let i = 0; i < 5 && /[A-Za-z_]/.test(s); i++) s = s.replace(/[A-Za-z_]\w*/g, (n) => (D.has(n) ? D.get(n) || 0 : 0));
    if (!seenIf.has(s)) {
      try {
        seenIf.set(s, !!new Function(`return (${s})`)());
      } catch {
        seenIf.set(s, true);
      }
    }
    return seenIf.get(s);
  };
  for (const l of src.split('\n')) {
    const m = /^\s*#\s*(\w+)\s*(.*)$/.exec(l),
      live = on[on.length - 1];
    if (!m) {
      if (live) out.push(l);
      continue;
    }
    const [, k, r] = m;
    if (k === 'ifdef' || k === 'ifndef' || k === 'if') {
      const y = live && (k === 'if' ? known(r) : D.has(r.trim().split(/\W/)[0]) === (k === 'ifdef'));
      on.push(y);
      was.push(y || !live);
    } else if (k === 'elif' || k === 'else') {
      const done = was[was.length - 1],
        y = !done && (k === 'else' || known(r));
      on[on.length - 1] = y;
      if (y) was[was.length - 1] = true;
    } else if (k === 'endif') {
      on.pop();
      was.pop();
    } else if (live && k === 'define') {
      const d = /^(\w+)(\([^)]*\))?\s*(.*)$/.exec(r);
      if (d) D.set(d[1], d[2] ? '1' : d[3].replace(/\/\/.*/, '').trim());
    } else if (live && k === 'undef') D.delete(r.trim());
  }
  const code = out.join('\n').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''),
    n = new Map(),
    S = {},
    U = [];
  for (const [w] of code.matchAll(/[A-Za-z_]\w*/g)) n.set(w, (n.get(w) || 0) + 1);
  const size = (x) => (x === undefined ? 0 : +x || +D.get(x) || 1);
  for (const [, name, body] of code.matchAll(/\bstruct\s+(\w+)\s*\{([^}]*)\}/g))
    S[name] = [...body.matchAll(/(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+(\w+)\s*(?:\[\s*(\w+)\s*\])?\s*;/g)].map((x) => [x[1], x[2], size(x[3])]);
  for (const [, type, list] of code.matchAll(/\buniform\s+(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+([^;{]+);/g))
    for (const one of list.split(',')) {
      const x = /^\s*(\w+)\s*(?:\[\s*(\w+)\s*\])?/.exec(one);
      if (!x || n.get(x[1]) < 2) continue;
      const c = size(x[2]);
      if (S[type]) {
        for (let i = 0; i < Math.max(1, c); i++)
          for (const [t, f, k] of S[type])
            U.push({ name: `${x[1]}${c ? `[${i}]` : ''}.${f}${k ? '[0]' : ''}`, kind: t, type: TYPE[t], size: k || 1 });
      } else if (TYPE[type]) U.push({ name: x[1] + (c ? '[0]' : ''), kind: type, type: TYPE[type], size: c || 1 });
    }
  return U;
}
function card(cv) {
  const ids = {},
    names = {},
    G = P.gpu,
    unit = {},
    held = {};
  let n = 50000,
    at = 0,
    rb = null;
  const id = (k) => (ids[k] ??= ((names[++n] = k), n)),
    mem = (o, bytes, key) => {
      if (!o) return;
      const was = o[key] || 0;
      o[key] = bytes;
      G[key] += (bytes - was) / 1e6;
    },
    tex = (t) => (unit[at] ??= {})[t],
    bpp = (f) => BYTES[names[f]] ?? 4,
    face = (t) => (/CUBE_MAP_/.test(names[t]) ? ids.TEXTURE_CUBE_MAP : t);
  for (const [k, v] of Object.entries({ POINTS: 0, LINES: 1, LINE_LOOP: 2, LINE_STRIP: 3, TRIANGLES: 4, TRIANGLE_STRIP: 5, TRIANGLE_FAN: 6, NONE: 0, NO_ERROR: 0, FLOAT: 0x1406, INT: 0x1404, UNSIGNED_INT: 0x1405, SAMPLER_2D_SHADOW: 0x8b62, SAMPLER_CUBE_SHADOW: 0x8dc5, SAMPLER_2D_ARRAY_SHADOW: 0x8dc4 })) names[(ids[k] = v)] = k; // prettier-ignore
  const pic = (target, level, bytes) => {
    const t = tex(face(target));
    if (!t) return;
    t.lv ??= {};
    t.lv[target + '/' + level] = bytes;
    mem(t, Object.values(t.lv).reduce((a, b) => a + b, 0), 'textureMB'); // prettier-ignore
  };
  const fn = {
    canvas: cv,
    drawingBufferWidth: 1280,
    drawingBufferHeight: 720,
    getContextAttributes: () => ({ alpha: false, antialias: false, depth: true, stencil: false }),
    getExtension: (x) => (/astc|etc|pvrtc|s3tc|bptc|rgtc|multiview|parallel|multisampled_render|debug|timer|lose/i.test(x) ? null : { TEXTURE_MAX_ANISOTROPY_EXT: 0x84fe, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 0x84ff }), // prettier-ignore
    getSupportedExtensions: () => [],
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    getParameter: (p) => {
      const k = names[p] || '';
      if (/VERSION/.test(k)) return k === 'VERSION' ? 'WebGL 2.0' : 'WebGL GLSL ES 3.00';
      if (/VIEWPORT|SCISSOR_BOX/.test(k)) return new Int32Array([0, 0, 1280, 720]);
      if (/RENDERER|VENDOR/.test(k)) return 'a card that only counts';
      if (/IMAGE_UNITS/.test(k)) return /COMBINED/.test(k) ? 32 : 16;
      return { MAX_SAMPLES: 4, MAX_VERTEX_ATTRIBS: 16, MAX_VARYING_VECTORS: 30, SAMPLES: 0 }[k] ?? (p === 0x84ff ? 16 : 4096);
    },
    getError: () => 0,
    isContextLost: () => false,
    createShader: (t) => ({ t }),
    shaderSource: (s, src) => void (s.src = src),
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    getShaderSource: (s) => s.src,
    createProgram: () => (G.programs++, { s: [] }),
    deleteProgram: () => void G.programs--,
    attachShader: (p, s) => void p.s.push(s.src),
    getProgramInfoLog: () => '',
    getProgramParameter: (p, k) => (k === ids.ACTIVE_UNIFORMS ? (p.u ??= uniforms(p.s.join('\n#undef __\n')).filter((u) => !P.lean || /ampler/.test(u.kind))).length : k === ids.ACTIVE_ATTRIBUTES ? 0 : true), // prettier-ignore
    getActiveUniform: (p, i) => p.u[i],
    getUniformLocation: (_, name) => ({ name }),
    getAttribLocation: () => -1,
    getUniformBlockIndex: () => 0,
    createTexture: () => (G.textures++, {}),
    deleteTexture: (t) => {
      if (!t || t.gone) return;
      t.gone = true;
      G.textures--;
      mem(t, 0, 'textureMB');
    },
    activeTexture: (u) => void (at = u),
    bindTexture: (t, o) => void ((unit[at] ??= {})[t] = o),
    texStorage2D: (t, levels, f, w, h) => {
      let b = 0;
      for (let i = 0; i < levels; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i) * bpp(f);
      pic(t, 0, b * (t === ids.TEXTURE_CUBE_MAP ? 6 : 1));
    },
    texStorage3D: (t, levels, f, w, h, d) => pic(t, 0, w * h * d * bpp(f) * (levels > 1 ? 4 / 3 : 1)),
    texImage2D: (t, level, f, w, h, b) => {
      const from = typeof b === 'object' && b,
        bytes = from ? (b.width || 1) * (b.height || 1) * bpp(f) : w * h * bpp(f);
      G.uploads++;
      if (from) G.uploadMB += bytes / 1e6;
      pic(t, level, bytes);
    },
    texSubImage2D: (t, l, x, y, w, h, f, k, d) => {
      G.uploads++;
      G.uploadMB += (d === undefined ? (f?.width || 1) * (f?.height || 1) * 4 : w * h * (d?.BYTES_PER_ELEMENT || 1) * 4) / 1e6;
    },
    generateMipmap: (t) => {
      const o = tex(t);
      if (o?.lv && !Object.keys(o.lv).some((k) => !k.endsWith('/0')) && !o.st) o.st = 1;
    },
    createRenderbuffer: () => ({}),
    bindRenderbuffer: (_, r) => void (rb = r),
    renderbufferStorage: (_, f, w, h) => mem(rb, w * h * bpp(f), 'targetMB'),
    renderbufferStorageMultisample: (_, s, f, w, h) => mem(rb, w * h * bpp(f) * s, 'targetMB'),
    deleteRenderbuffer: (r) => mem(r, 0, 'targetMB'),
    checkFramebufferStatus: () => id('FRAMEBUFFER_COMPLETE'),
    createBuffer: () => (G.buffers++, {}),
    bindBuffer: (t, b) => void (held[t] = b),
    bufferData: (t, d) => mem(held[t], typeof d === 'number' ? d : (d?.byteLength ?? 0), 'bufferMB'),
    deleteBuffer: (b) => {
      if (!b || b.gone) return;
      b.gone = true;
      G.buffers--;
      mem(b, 0, 'bufferMB');
    },
    clientWaitSync: () => id('CONDITION_SATISFIED'),
    getSyncParameter: () => id('SIGNALED'),
  };
  /* everything else: a number for a constant, a new thing for create..., and nothing for the rest. Kept, so that it is only looked up once */
  return new Proxy(fn, {
    get: (t, k) => {
      if (typeof k === 'symbol' || k in t) return t[k];
      if (/^[A-Z][A-Z0-9_]*$/.test(k)) return (t[k] = id(k));
      return (t[k] = /^create|^fenceSync/.test(k) ? () => ({}) : noop);
    },
  });
}

// ---- the page round it
class HTMLCanvasElement {
  constructor(w = 300, h = 150) {
    this.width = w;
    this.height = h;
    this.style = {};
    P.canvas.made++;
  }
  getContext(t) {
    return t === '2d' ? (this.c2 ??= new Ctx(this)) : /^webgl2$/.test(t) ? (this.gl ??= card(this)) : null;
  }
  toDataURL() {
    return 'data:,';
  }
  toBlob(f) {
    f(null);
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, right: 1280, bottom: 720, width: 1280, height: 720, x: 0, y: 0 };
  }
}
for (const k of ['addEventListener', 'removeEventListener', 'setAttribute', 'append', 'remove', 'focus', 'requestPointerLock'])
  HTMLCanvasElement.prototype[k] = noop;
/** any other element: whatever you ask of it is there and does nothing */
const el = () => {
  const own = {};
  return new Proxy(function () {}, {
    get: (t, k) => {
      if (k === Symbol.toPrimitive) return () => '';
      if (k === Symbol.iterator) return function* () {};
      if (typeof k === 'symbol' || k === 'then') return undefined;
      if (k in own) return own[k];
      if (k === 'style') return (own.style = { setProperty: noop, removeProperty: noop, getPropertyValue: () => '' });
      if (k === 'classList') return (own.classList = { add: noop, remove: noop, toggle: noop, contains: () => false });
      if (k === 'children' || k === 'childNodes') return [];
      if (/^(offset|client|scroll)(Width|Height|Top|Left)$/.test(k)) return 0;
      if (/^(textContent|innerHTML|className|value|id|tagName)$/.test(k)) return '';
      if (k === 'parentNode' || k === 'firstChild') return null;
      return el();
    },
    set: (t, k, v) => ((own[k] = v), true),
    apply: () => el(),
    construct: () => el(),
  });
};
const make = (t) => (t === 'canvas' ? new HTMLCanvasElement() : el()),
  shelf = () => ({ getItem: () => null, setItem: noop, removeItem: noop, clear: noop, key: () => null, length: 0 }),
  watch = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
set('HTMLCanvasElement', HTMLCanvasElement);
set('OffscreenCanvas', class extends HTMLCanvasElement {});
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
for (const k of ['HTMLElement', 'HTMLImageElement', 'HTMLVideoElement', 'ImageBitmap', 'VideoFrame', 'Element', 'Node', 'FontFace', 'PointerEvent'])
  set(k, class {});
for (const k of ['ResizeObserver', 'IntersectionObserver', 'MutationObserver']) set(k, watch);
set('Path2D', class {});
for (const k of 'moveTo lineTo rect arc ellipse closePath addPath quadraticCurveTo bezierCurveTo roundRect arcTo'.split(' '))
  globalThis.Path2D.prototype[k] = noop;
set('Image', class extends globalThis.HTMLImageElement { addEventListener() {} }); // prettier-ignore
set('document', {
  createElement: make,
  createElementNS: (_, t) => make(t),
  createTextNode: el,
  addEventListener: noop,
  removeEventListener: noop,
  body: el(),
  head: el(),
  documentElement: el(),
  fonts: { load: async () => [], ready: Promise.resolve(), check: () => true, add: noop },
  querySelector: () => null,
  querySelectorAll: () => [],
  getElementById: () => el(),
  hidden: false,
  visibilityState: 'visible',
  hasFocus: () => true,
});
set('location', { search: globalThis.__query || '', href: 'http://x/', hash: '', reload: noop });
set('navigator', { userAgent: 'node', platform: 'node', language: 'en-US', languages: ['en-US'], maxTouchPoints: 0, hardwareConcurrency: 4, getGamepads: () => [], vibrate: noop }); // prettier-ignore
set('matchMedia', () => ({ matches: false, addEventListener: noop, removeEventListener: noop }));
set('innerWidth', 1280);
set('innerHeight', 720);
set('devicePixelRatio', 1);
set('getComputedStyle', () => ({ getPropertyValue: () => '' }));
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent', 'cancelAnimationFrame', 'alert', 'open']) set(k, noop);
set('requestAnimationFrame', () => 0);
set('requestIdleCallback', (f) => setTimeout(() => f({ timeRemaining: () => 10, didTimeout: false }), 0));
set('localStorage', shelf());
set('sessionStorage', shelf());
set('AudioContext', undefined);
set('OfflineAudioContext', undefined);
for (const k of ['window', 'self', 'top', 'parent']) set(k, globalThis);
