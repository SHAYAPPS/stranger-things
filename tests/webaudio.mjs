// A small WebAudio without a browser, for tests that listen: written after the W3C text, and where that leaves room, after the way Chromium does it.
// Everything is worked out in blocks of 128 samples, from the loudspeaker backwards, faster than real time. Compared with Chromium on 22 cues of the
// score it is never more than 0.6 decibels off. It is no good for real time, for pictures, or for how long something takes in a browser.
// Used through tests/nobrowser.mjs.
const Q = 128;
const lin = (db) => 10 ** (db / 20),
  dbOf = (x) => 20 * Math.log10(x);
// ---- parameters: a list of events, and whatever is plugged in
export class AudioParam {
  constructor(c, v, k = false) {
    this.c = c;
    this.defaultValue = v;
    this.base = v; // before the first event
    this.cur = v;
    this.k = k;
    this.ev = [];
    this.i = -1; // the event we are in
    this.s = v; // its value at its beginning
    this.ins = [];
    this.buf = null;
    this.live = true;
    this.minValue = -3.4e38;
    this.maxValue = 3.4e38;
  }
  get value() {
    return this.cur;
  }
  set value(v) {
    this.cur = v;
    this.put({ y: 0, v, t: this.c._t });
  }
  put(e) {
    if (!Number.isFinite(e.v) || !Number.isFinite(e.t)) throw new TypeError(`AudioParam: ${e.v} at ${e.t} is not finite`);
    if (e.t < 0) throw new RangeError('AudioParam: time below zero ' + e.t);
    const L = this.ev;
    let i = L.length;
    while (i > 0 && L[i - 1].t > e.t) i--;
    if (i > 0 && L[i - 1].t === e.t && L[i - 1].y === e.y) L[i - 1] = e;
    else L.splice(i, 0, e);
    if (i <= this.i) {
      /* the past has changed: start again from the beginning */
      this.i = -1;
      this.s = this.base;
    }
    return this;
  }
  setValueAtTime(v, t) {
    return this.put({ y: 0, v, t });
  }
  linearRampToValueAtTime(v, t) {
    return this.put({ y: 1, v, t });
  }
  exponentialRampToValueAtTime(v, t) {
    if (v === 0) throw new RangeError('exponential ramp to zero');
    return this.put({ y: 2, v, t });
  }
  setTargetAtTime(v, t, k) {
    if (!(k >= 0)) throw new RangeError('time constant');
    return this.put({ y: 3, v, t, k: Math.max(k, 1e-9) });
  }
  cancelScheduledValues(t) {
    const L = this.ev;
    let i = L.length;
    while (i > 0 && L[i - 1].t >= t) i--;
    L.length = i;
    if (i <= this.i) {
      this.i = -1;
      this.s = this.base;
    }
    return this;
  }
  /** value at `t` inside of event i (which begins with the value s) */
  at(t) {
    const e = this.ev[this.i],
      n = this.ev[this.i + 1];
    if (n && (n.y === 1 || n.y === 2)) {
      const a = this.s,
        t0 = e ? e.t : 0,
        x = n.t > t0 ? Math.min(1, Math.max(0, (t - t0) / (n.t - t0))) : 1;
      return n.y === 1 ? a + (n.v - a) * x : a * n.v > 0 ? a * (n.v / a) ** x : a;
    }
    if (!e) return this.base;
    if (e.y === 3) return e.v + (this.s - e.v) * Math.exp(-(t - e.t) / e.k);
    return this.s;
  }
  go(t) {
    const L = this.ev;
    while (this.i + 1 < L.length && L[this.i + 1].t <= t) {
      const n = L[this.i + 1],
        v = n.y === 3 ? this.at(n.t) : n.v;
      this.i++;
      this.s = v;
    }
  }
  /** true: it stays the same during this quantum, and is in `cur`. Otherwise it is in `buf` */
  fill(t0) {
    const sr = this.c.sampleRate,
      end = t0 + Q / sr,
      L = this.ev;
    this.go(t0 + 1e-9);
    let still = !(this.i + 1 < L.length && (L[this.i + 1].t < end || L[this.i + 1].y === 1 || L[this.i + 1].y === 2));
    if (still && this.i >= 0 && L[this.i].y === 3) {
      const e = L[this.i],
        v = this.at(t0);
      if (Math.abs(v - e.v) < 1e-7 + Math.abs(e.v) * 1e-6) {
        this.cur = e.v;
      } else still = false;
    } else if (still) this.cur = this.at(t0);
    if (this.k) {
      this.cur = this.at(t0);
      if (this.ins.length) for (const l of this.ins) if (l.n.pull(this.c._q)) this.cur += l.n.L[0];
      return true;
    }
    const mod = this.ins.length > 0;
    if (still && !mod) return true;
    const b = (this.buf ??= new Float32Array(Q));
    if (still) b.fill(this.cur);
    else {
      let k = 0;
      while (k < Q) {
        const t = t0 + k / sr;
        this.go(t + 1e-9);
        const n = L[this.i + 1],
          e = L[this.i];
        let to = Q;
        if (n) to = Math.min(Q, Math.max(k + 1, Math.ceil((n.t - t0) * sr - 1e-6)));
        if (!(n && (n.y === 1 || n.y === 2)) && !(e && e.y === 3)) {
          const v = this.at(t);
          for (; k < to; k++) b[k] = v;
        } else if (n && n.y === 1) {
          const v = this.at(t),
            d = to - k > 1 ? (this.at(t0 + (to - 1) / sr) - v) / (to - 1 - k) : 0;
          for (let x = v; k < to; k++, x += d) b[k] = x;
        } else if (n && n.y === 2) for (; k < to; k++) b[k] = this.at(t0 + k / sr);
        else {
          const q = Math.exp(-1 / sr / e.k);
          for (let x = this.at(t) - e.v; k < to; k++, x *= q) b[k] = e.v + x;
        }
      }
      this.cur = b[Q - 1];
    }
    if (mod)
      for (const l of this.ins) {
        const n = l.n;
        if (!n.pull(this.c._q)) continue;
        if (n.R && n.ch === 2) for (let k = 0; k < Q; k++) b[k] += (n.L[k] + n.R[k]) * 0.5;
        else for (let k = 0; k < Q; k++) b[k] += n.L[k];
      }
    return false;
  }
  attach(l) {
    this.ins.push(l);
  }
  detach(l) {
    const i = this.ins.indexOf(l);
    if (i >= 0) this.ins.splice(i, 1);
  }
}
// ---- nodes
/** a node is only in the list of its neighbors while something can come out of it: thousands of notes that are over, or not yet due, cost nothing */
export class AudioNode {
  constructor(c) {
    this.context = this.c = c;
    this.ins = [];
    this.outs = [];
    this.live = false;
    this._n = -1;
    this.L = new Float32Array(Q);
    this.R = null;
    this.ch = 1;
    this.loud = false;
    this.channelCount = 2;
    this.channelCountMode = 'max';
    this.channelInterpretation = 'speakers';
    this.busy = false;
  }
  connect(to, o = 0, i = 0) {
    if (this.outs.some((l) => l.to === to && l.i === i && l.o === o)) return to instanceof AudioParam ? undefined : to;
    const l = { n: this, to, o, i };
    this.outs.push(l);
    if (this.live) to.attach(l);
    return to instanceof AudioParam ? undefined : to;
  }
  disconnect(to) {
    for (const l of [...this.outs])
      if (to === undefined || l.to === to) {
        this.outs.splice(this.outs.indexOf(l), 1);
        if (this.live) l.to.detach(l);
      }
  }
  attach(l) {
    this.ins.push(l);
    this.wake();
  }
  wake() {
    if (this.live) return;
    this.live = true;
    for (const l of this.outs) l.to.attach(l);
  }
  detach(l) {
    const i = this.ins.indexOf(l);
    if (i >= 0) this.ins.splice(i, 1);
    if (!this.ins.length && !this.tail) this.rest();
  }
  rest() {
    if (!this.live) return;
    this.live = false;
    this.loud = false;
    for (const l of [...this.outs]) l.to.detach(l);
  }
  /** renders this quantum once. True if there is anything to hear */
  pull(q) {
    if (this._n === q || this.busy) return this.loud;
    this.busy = true;
    this.loud = this.work(q);
    this._n = q;
    this.busy = false;
    if (this.tail && !this.ins.length && !this.loud) this.c._rest.push(this);
    return this.loud;
  }
  stereo() {
    this.ch = 2;
    this.R ??= new Float32Array(Q);
  }
  /** adds up what comes in: into iL, iR, ich */
  mix(q, only) {
    let n = 0,
      one = null,
      ch = 1;
    const L = this.ins;
    for (let i = 0; i < L.length; i++) {
      const s = L[i].n;
      if (only !== undefined && L[i].i !== only) continue;
      if (!s.pull(q)) continue;
      n++;
      one = s;
      if (s.ch === 2) ch = 2;
    }
    if (!n) return false;
    if (this.channelCountMode === 'explicit') ch = this.channelCount;
    else if (this.channelCountMode === 'clamped-max') ch = Math.min(ch, this.channelCount);
    this.ich = ch;
    if (n === 1 && one.ch === ch) {
      this.iL = one.L;
      this.iR = one.R;
      return true;
    }
    const a = (this.mL ??= new Float32Array(Q));
    a.fill(0);
    let b = null;
    if (ch === 2) {
      b = this.mR ??= new Float32Array(Q);
      b.fill(0);
    }
    for (let i = 0; i < L.length; i++) {
      const s = L[i].n;
      if ((only !== undefined && L[i].i !== only) || !s.loud) continue;
      const x = s.L,
        y = s.ch === 2 ? s.R : null;
      if (ch === 2) {
        const z = y ?? x;
        for (let k = 0; k < Q; k++) {
          a[k] += x[k];
          b[k] += z[k];
        }
      } else if (y) for (let k = 0; k < Q; k++) a[k] += (x[k] + y[k]) * 0.5;
      else for (let k = 0; k < Q; k++) a[k] += x[k];
    }
    this.iL = a;
    this.iR = b;
    return true;
  }
  addEventListener(n, f) {
    ((this._ev ??= {})[n] ??= []).push(f);
  }
  fire(n) {
    const e = { type: n, target: this };
    queueMicrotask(() => {
      this['on' + n]?.(e);
      for (const f of this._ev?.[n] ?? []) f(e);
    });
  }
}
class GainNode extends AudioNode {
  constructor(c) {
    super(c);
    this.gain = new AudioParam(c, 1);
  }
  work(q) {
    if (!this.mix(q)) return false;
    const flat = this.gain.fill(this.c._t),
      g = this.gain.cur,
      b = this.gain.buf,
      L = this.L,
      iL = this.iL;
    if (flat && g === 0) return false;
    if (this.ich === 2) this.stereo();
    else this.ch = 1;
    if (flat) for (let k = 0; k < Q; k++) L[k] = iL[k] * g;
    else for (let k = 0; k < Q; k++) L[k] = iL[k] * b[k];
    if (this.ch === 2) {
      const R = this.R,
        iR = this.iR;
      if (flat) for (let k = 0; k < Q; k++) R[k] = iR[k] * g;
      else for (let k = 0; k < Q; k++) R[k] = iR[k] * b[k];
    }
    return true;
  }
}
class Source extends AudioNode {
  constructor(c) {
    super(c);
    this.a = Infinity;
    this.z = Infinity;
    this.onended = null;
  }
  start(t = 0) {
    if (this.a !== Infinity) throw new Error('started twice');
    if (!Number.isFinite(t) || t < 0) throw new RangeError('start ' + t);
    this.a = Math.max(this.c._f, Math.round(t * this.c.sampleRate));
    this.c._begin(this, this.a);
  }
  stop(t = 0) {
    if (this.a === Infinity) throw new Error('InvalidStateError: stop without start');
    if (!Number.isFinite(t) || t < 0) throw new RangeError('stop ' + t);
    this.z = Math.max(this.c._f, Math.round(t * this.c.sampleRate));
  }
  over() {
    if (this.gone) return;
    this.gone = true;
    this.c._rest.push(this);
    this.fire('ended');
  }
  rest() {
    super.rest();
  }
}
const waves = new Map();
class PeriodicWave {
  constructor(re, im, raw = false) {
    /* the constant and everything beyond the table is left out */
    this.re = Float64Array.from(re);
    this.im = Float64Array.from(im);
    this.re[0] = this.im[0] = 0;
    this.n = Math.min(re.length - 1, 2047);
    this.t = new Map();
    const a = this.make(this.n);
    let m = 0;
    for (const x of a) m = Math.max(m, Math.abs(x));
    this.k = raw ? 1 : m > 0 ? 1 / m : 1;
    this.t.clear();
  }
  /** one turn, 4096 long, with n partials */
  make(n) {
    const N = 4096,
      a = new Float64Array(N),
      b = new Float64Array(N);
    /* x(t) = sum re cos + im sin: as a transform, X[k] = re - i im, and the real part of it */
    for (let k = 1; k <= n; k++) {
      a[k] = this.re[k];
      b[k] = -this.im[k];
    }
    fft(a, b, 1);
    return a;
  }
  /** the table for a frequency */
  table(f, sr) {
    const top = Math.max(1, Math.min(this.n, Math.floor(sr / 2 / Math.max(1e-3, Math.abs(f))))),
      /* in steps of a third of an octave */
      s = top >= this.n ? this.n : Math.max(1, Math.floor(2 ** (Math.floor(Math.log2(top) * 3) / 3)));
    let t = this.t.get(s);
    if (!t) {
      const a = this.make(s);
      t = new Float32Array(4097);
      for (let i = 0; i < 4096; i++) t[i] = a[i] * this.k;
      t[4096] = t[0];
      this.t.set(s, t);
    }
    return t;
  }
}
/** in place, dir 1: e^+, not divided */
function fft(re, im, dir) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) {
      let x = re[i];
      re[i] = re[j];
      re[j] = x;
      x = im[i];
      im[i] = im[j];
      im[j] = x;
    }
  }
  for (let l = 2; l <= n; l <<= 1) {
    const h = l >> 1,
      T = tw(l);
    for (let i = 0; i < n; i += l)
      for (let k = 0; k < h; k++) {
        const c = T[2 * k],
          s = T[2 * k + 1] * dir,
          a = i + k,
          b = a + h,
          x = re[b] * c - im[b] * s,
          y = re[b] * s + im[b] * c;
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
  }
}
const TW = new Map();
const tw = (l) => {
  let t = TW.get(l);
  if (!t) {
    t = new Float64Array(l);
    for (let k = 0; k < l / 2; k++) {
      t[2 * k] = Math.cos((2 * Math.PI * k) / l);
      t[2 * k + 1] = Math.sin((2 * Math.PI * k) / l);
    }
    TW.set(l, t);
  }
  return t;
};
const basic = (ty) => {
  let w = waves.get(ty);
  if (!w) {
    const n = ty === 'sine' ? 2 : 2048,
      re = new Float64Array(n),
      im = new Float64Array(n);
    for (let k = 1; k < n; k++) {
      const p = 2 / (k * Math.PI);
      im[k] =
        ty === 'sine'
          ? 1
          : ty === 'sawtooth'
            ? p * (k & 1 ? 1 : -1)
            : ty === 'square'
              ? k & 1
                ? 2 * p
                : 0
              : k & 1
                ? 2 * p * p * (((k - 1) >> 1) & 1 ? -1 : 1)
                : 0;
    }
    waves.set(ty, (w = new PeriodicWave(re, im)));
  }
  return w;
};
class OscillatorNode extends Source {
  constructor(c) {
    super(c);
    this.frequency = new AudioParam(c, 440);
    this.detune = new AudioParam(c, 0);
    this.type = 'sine';
    this.p = 0;
  }
  setPeriodicWave(w) {
    this.w = w;
    this.type = 'custom';
  }
  work() {
    const c = this.c,
      f0 = c._f,
      a = Math.max(0, this.a - f0),
      z = Math.min(Q, this.z - f0),
      L = this.L,
      sr = c.sampleRate;
    if (this.z <= f0 + Q) this.over();
    if (a >= z) return false;
    const ff = this.frequency.fill(c._t),
      fd = this.detune.fill(c._t),
      w = this.w ?? basic(this.type),
      N = 4096;
    let p = this.p;
    if (a > 0) L.fill(0, 0, a);
    if (z < Q) L.fill(0, z);
    if (ff && fd) {
      const f = this.frequency.cur * 2 ** (this.detune.cur / 1200),
        T = w.table(f, sr),
        d = (f / sr) * N;
      if (Math.abs(f) >= sr / 2) return false;
      for (let k = a; k < z; k++) {
        const i = p | 0,
          x = T[i];
        L[k] = x + (T[i + 1] - x) * (p - i);
        p += d;
        while (p >= N) p -= N;
        while (p < 0) p += N;
      }
    } else {
      const F = this.frequency.buf,
        D = this.detune.buf,
        f1 = this.frequency.cur,
        d1 = fd ? 2 ** (this.detune.cur / 1200) : 1;
      let hi = 0;
      for (let k = a; k < z; k += 16) hi = Math.max(hi, Math.abs((ff ? f1 : F[k]) * (fd ? d1 : 2 ** (D[k] / 1200))));
      const T = w.table(hi, sr);
      for (let k = a; k < z; k++) {
        const i = p | 0,
          x = T[i],
          f = (ff ? f1 : F[k]) * (fd ? d1 : 2 ** (D[k] / 1200));
        L[k] = Math.abs(f) < sr / 2 ? x + (T[i + 1] - x) * (p - i) : 0;
        p += (f / sr) * N;
        while (p >= N) p -= N;
        while (p < 0) p += N;
      }
    }
    this.p = p;
    return true;
  }
}
class AudioBufferSourceNode extends Source {
  constructor(c) {
    super(c);
    this.playbackRate = new AudioParam(c, 1, true);
    this.detune = new AudioParam(c, 0, true);
    this.buffer = null;
    this.loop = false;
    this.loopStart = this.loopEnd = 0;
    this.p = 0;
    this.left = Infinity;
  }
  start(t = 0, off = 0, dur) {
    super.start(t);
    this.off = Math.max(0, off);
    if (dur !== undefined) this.dur = dur;
    this.first = true;
  }
  work() {
    const c = this.c,
      f0 = c._f,
      a = Math.max(0, this.a - f0),
      z = Math.min(Q, this.z - f0),
      b = this.buffer;
    if (this.z <= f0 + Q) this.over();
    if (a >= z || !b) return false;
    this.playbackRate.fill(c._t);
    this.detune.fill(c._t);
    if (this.first) {
      this.first = false;
      this.p = this.off * b.sampleRate;
      if (this.dur !== undefined) this.left = this.dur * b.sampleRate;
    }
    const r = (this.playbackRate.cur * 2 ** (this.detune.cur / 1200) * b.sampleRate) / c.sampleRate,
      n = b.length,
      X = b.d[0],
      Y = b.numberOfChannels > 1 ? b.d[1] : null,
      L = this.L;
    if (Y) this.stereo();
    const R = Y ? this.R : null;
    let ls = 0,
      le = n;
    if (this.loop && this.loopEnd > this.loopStart) {
      ls = this.loopStart * b.sampleRate;
      le = Math.min(n, this.loopEnd * b.sampleRate);
    }
    if (a > 0) {
      L.fill(0, 0, a);
      R?.fill(0, 0, a);
    }
    let p = this.p,
      k = a;
    for (; k < z; k++) {
      if (this.loop) {
        while (p >= le) p -= le - ls;
        while (p < 0) p += le - ls;
      } else if (p >= n || p < 0 || this.left <= 0) {
        this.over();
        break;
      }
      const i = p | 0,
        q = p - i;
      let j = i + 1;
      if (j >= le) j = this.loop ? ls | 0 : -1;
      const x = X[i],
        x1 = j < 0 ? (q ? 0 : x) : X[j];
      L[k] = q ? x + (x1 - x) * q : x;
      if (R) {
        const y = Y[i],
          y1 = j < 0 ? 0 : Y[j];
        R[k] = q ? y + (y1 - y) * q : y;
      }
      p += r;
      this.left -= Math.abs(r);
    }
    if (k < Q) {
      L.fill(0, k);
      R?.fill(0, k);
    }
    this.p = p;
    return true;
  }
}
class BiquadFilterNode extends AudioNode {
  constructor(c) {
    super(c);
    this.type = 'lowpass';
    this.frequency = new AudioParam(c, 350);
    this.detune = new AudioParam(c, 0);
    this.Q = new AudioParam(c, 1);
    this.gain = new AudioParam(c, 0);
    this.tail = true;
    this.z = new Float64Array(8);
    this.key = NaN;
  }
  /** the usual recipes. The Q of a low or a high pass is in decibels */
  coef(f, q, db) {
    const key = f * 7919.13 + q * 104.729 + db * 13.0001,
      ty = this.type;
    if (key === this.key && this.ty === ty) return;
    this.key = key;
    this.ty = ty;
    const x = f / (this.c.sampleRate / 2),
      A = 10 ** (db / 40);
    if (x <= 0 || x >= 1) {
      /* off the scale: open, shut, or as loud as the whole shelf */
      this.b0 = { lowpass: +(x >= 1), highpass: +(x <= 0), bandpass: 0, peaking: 1, lowshelf: x >= 1 ? A * A : 1, highshelf: x <= 0 ? A * A : 1 }[ty];
      this.b1 = this.b2 = this.a1 = this.a2 = 0;
      return;
    }
    const w = Math.PI * x,
      c = Math.cos(w),
      s = Math.sin(w),
      al = s / (2 * (ty === 'lowpass' || ty === 'highpass' ? 10 ** (q / 20) : q)),
      p = A + 1,
      m = A - 1,
      k = Math.sqrt(2 * A) * s,
      [b0, b1, b2, a0, a1, a2] = {
        lowpass: [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al],
        highpass: [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al],
        bandpass: [al, 0, -al, 1 + al, -2 * c, 1 - al],
        peaking: [1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A],
        lowshelf: [A * (p - m * c + k), 2 * A * (m - p * c), A * (p - m * c - k), p + m * c + k, -2 * (m + p * c), p + m * c - k],
        highshelf: [A * (p + m * c + k), -2 * A * (m + p * c), A * (p + m * c - k), p - m * c + k, 2 * (m - p * c), p - m * c - k],
      }[ty];
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = a1 / a0;
    this.a2 = a2 / a0;
  }
  work(q) {
    const has = this.mix(q),
      z = this.z,
      t = this.c._t;
    if (!has) {
      if (Math.abs(z[2]) + Math.abs(z[3]) + Math.abs(z[6]) + Math.abs(z[7]) < 1e-7) {
        z.fill(0);
        return false;
      }
      this.iL = this.iR = ZERO;
      this.ich = this.ch;
    }
    const p = this.frequency,
      f1 = p.fill(t),
      f2 = this.detune.fill(t),
      f3 = this.Q.fill(t),
      f4 = this.gain.fill(t);
    if (this.ich === 2) this.stereo();
    else this.ch = 1;
    const step = f1 && f2 && f3 && f4 ? Q : 8;
    for (let k = 0; k < Q; k += step) {
      const f = f1 ? p.cur : p.buf[k],
        d = f2 ? this.detune.cur : this.detune.buf[k];
      this.coef(d ? f * 2 ** (d / 1200) : f, f3 ? this.Q.cur : this.Q.buf[k], f4 ? this.gain.cur : this.gain.buf[k]);
      this.run(this.iL, this.L, 0, k, k + step);
      if (this.ch === 2) this.run(this.iR, this.R, 4, k, k + step);
    }
    return true;
  }
  run(x, y, o, a, e) {
    const z = this.z,
      { b0, b1, b2, a1, a2 } = this;
    let x1 = z[o],
      x2 = z[o + 1],
      y1 = z[o + 2],
      y2 = z[o + 3];
    for (let k = a; k < e; k++) {
      const v = x[k],
        r = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = v;
      y2 = y1;
      y1 = r;
      y[k] = r;
    }
    if (Math.abs(y1) < 1e-20) y1 = 0;
    if (Math.abs(y2) < 1e-20) y2 = 0;
    z[o] = x1;
    z[o + 1] = x2;
    z[o + 2] = y1;
    z[o + 3] = y2;
  }
}
const ZERO = new Float32Array(Q);
class WaveShaperNode extends AudioNode {
  constructor(c) {
    super(c);
    this.curve = null;
    this.oversample = 'none';
  }
  work(q) {
    if (!this.mix(q)) return false;
    if (this.ich === 2) this.stereo();
    else this.ch = 1;
    const c = this.curve;
    for (let s = 0; s < this.ch; s++) {
      const x = s ? this.iR : this.iL,
        y = s ? this.R : this.L;
      if (!c) y.set(x);
      else {
        const n = c.length,
          h = (n - 1) / 2;
        for (let k = 0; k < Q; k++) {
          const v = h * (x[k] + 1);
          if (!(v > 0)) y[k] = c[0];
          else if (v >= n - 1) y[k] = c[n - 1];
          else {
            const i = v | 0,
              f = v - i;
            y[k] = c[i] + (c[i + 1] - c[i]) * f;
          }
        }
      }
    }
    return true;
  }
}
class DelayNode extends AudioNode {
  constructor(c, max = 1) {
    super(c);
    this.delayTime = new AudioParam(c, 0);
    this.tail = true;
    this.max = max;
    this.N = Math.ceil(max * c.sampleRate) + Q + 2;
    this.b = [new Float32Array(this.N), null];
    this.w = 0;
    this.empty = 0;
  }
  work(q) {
    const has = this.mix(q),
      N = this.N,
      sr = this.c.sampleRate;
    if (has) this.empty = 0;
    else if ((this.empty += Q) > N) return false;
    if (has && this.ich === 2 && !this.b[1]) {
      this.b[1] = Float32Array.from(this.b[0]);
    }
    const flat = this.delayTime.fill(this.c._t);
    if (this.b[1]) this.stereo();
    for (let s = 0; s < (this.b[1] ? 2 : 1); s++) {
      const b = this.b[s],
        x = has ? (s && this.ich === 2 ? this.iR : this.iL) : ZERO,
        y = s ? this.R : this.L;
      let w = this.w;
      for (let k = 0; k < Q; k++) {
        b[w] = x[k];
        const d = Math.max(0, Math.min(this.max, flat ? this.delayTime.cur : this.delayTime.buf[k])) * sr;
        let p = w - d;
        if (p < 0) p += N;
        const i = Math.floor(p),
          f = p - i,
          u = b[i % N];
        y[k] = f ? u + (b[(i + 1) % N] - u) * f : u;
        if (++w === N) w = 0;
      }
      if (s === (this.b[1] ? 1 : 0)) this.w = w;
    }
    return true;
  }
}
class ChannelMergerNode extends AudioNode {
  constructor(c, n = 6) {
    super(c);
    this.nin = n;
  }
  work(q) {
    this.stereo();
    this.channelCountMode = 'explicit';
    this.channelCount = 1;
    let any = false;
    for (let s = 0; s < 2; s++) {
      const y = s ? this.R : this.L;
      if (this.mix(q, s)) {
        y.set(this.iL);
        any = true;
      } else y.fill(0);
    }
    return any;
  }
}
class StereoPannerNode extends AudioNode {
  constructor(c) {
    super(c);
    this.pan = new AudioParam(c, 0);
    this.channelCountMode = 'clamped-max';
  }
  work(q) {
    if (!this.mix(q)) return false;
    const flat = this.pan.fill(this.c._t);
    this.stereo();
    const L = this.L,
      R = this.R,
      iL = this.iL,
      iR = this.iR;
    for (let k = 0; k < Q; k++) {
      const p = Math.max(-1, Math.min(1, flat ? this.pan.cur : this.pan.buf[k]));
      if (this.ich === 1) {
        const x = ((p + 1) / 2) * (Math.PI / 2);
        L[k] = iL[k] * Math.cos(x);
        R[k] = iL[k] * Math.sin(x);
      } else {
        const x = (p <= 0 ? p + 1 : p) * (Math.PI / 2),
          gl = Math.cos(x),
          gr = Math.sin(x);
        if (p <= 0) {
          L[k] = iL[k] + iR[k] * gl;
          R[k] = iR[k] * gr;
        } else {
          L[k] = iL[k] * gl;
          R[k] = iR[k] + iL[k] * gr;
        }
      }
    }
    return true;
  }
}
/** 'equalpower' and 'inverse', which is all the game uses */
class PannerNode extends AudioNode {
  constructor(c) {
    super(c);
    for (const n of ['positionX', 'positionY', 'positionZ']) this[n] = new AudioParam(c, 0);
    this.panningModel = 'equalpower';
    this.distanceModel = 'inverse';
    this.refDistance = 1;
    this.rolloffFactor = 1;
    this.channelCountMode = 'clamped-max';
  }
  work(q) {
    if (!this.mix(q)) return false;
    const t = this.c._t,
      l = this.c.listener,
      V = (p) => (p.fill(t), p.cur),
      s = [V(this.positionX) - V(l.positionX), V(this.positionY) - V(l.positionY), V(this.positionZ) - V(l.positionZ)],
      d = Math.hypot(...s),
      r = this.refDistance;
    let az = 0,
      el = 0;
    if (d > 1e-9) {
      const n = s.map((x) => x / d),
        F = [V(l.forwardX), V(l.forwardY), V(l.forwardZ)],
        U = [V(l.upX), V(l.upY), V(l.upZ)],
        cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
        no = (a) => {
          const m = Math.hypot(...a) || 1;
          return a.map((x) => x / m);
        },
        right = no(cr(F, U)),
        fn = no(F),
        up = cr(right, fn),
        u = dot(n, up),
        pr = no([n[0] - u * up[0], n[1] - u * up[1], n[2] - u * up[2]]);
      az = (180 / Math.PI) * Math.acos(Math.max(-1, Math.min(1, dot(pr, right))));
      if (dot(pr, fn) < 0) az = 360 - az;
      az = az >= 0 && az <= 270 ? 90 - az : 450 - az;
      el = 90 - (180 / Math.PI) * Math.acos(Math.max(-1, Math.min(1, dot(n, up))));
      if (Math.hypot(n[0] - u * up[0], n[1] - u * up[1], n[2] - u * up[2]) < 1e-6) az = 0;
    }
    const g = r / (r + this.rolloffFactor * (Math.max(d, r) - r));
    az = Math.max(-180, Math.min(180, az));
    if (az < -90) az = -180 - az;
    else if (az > 90) az = 180 - az;
    this.stereo();
    const L = this.L,
      R = this.R,
      iL = this.iL,
      iR = this.iR;
    const x = (this.ich === 1 ? (az + 90) / 180 : az <= 0 ? (az + 90) / 90 : az / 90) * (Math.PI / 2),
      gl = Math.cos(x) * g,
      gr = Math.sin(x) * g;
    if (this.ich === 1)
      for (let k = 0; k < Q; k++) {
        L[k] = iL[k] * gl;
        R[k] = iL[k] * gr;
      }
    else if (az <= 0)
      for (let k = 0; k < Q; k++) {
        L[k] = iL[k] * g + iR[k] * gl;
        R[k] = iR[k] * gr;
      }
    else
      for (let k = 0; k < Q; k++) {
        L[k] = iL[k] * gl;
        R[k] = iR[k] * g + iL[k] * gr;
      }
    return true;
  }
}
/** the echo, in blocks of 2048: the first 43 ms of the room are left out, and with them the delay of the blocks */
class ConvolverNode extends AudioNode {
  constructor(c) {
    super(c);
    this.normalize = true;
    this.channelCountMode = 'clamped-max';
    this.tail = true;
    this._b = null;
    this.B = 2048;
  }
  get buffer() {
    return this._b;
  }
  set buffer(b) {
    this._b = b;
    this.H = null;
    this.quiet = 1e9;
    if (!b) return;
    const B = this.B,
      N = 2 * B;
    let k = 1;
    if (this.normalize) {
      let p = 0;
      for (const d of b.d) for (const x of d) p += x * x;
      p = Math.sqrt(p / (b.numberOfChannels * b.length));
      k = (0.00125 / Math.max(p, 0.000125)) * (44100 / b.sampleRate);
    }
    this.H = b.d.map((d) => {
      const o = [];
      for (let at = B; at < d.length; at += B) {
        const re = new Float64Array(N),
          im = new Float64Array(N);
        for (let i = 0; i < B && at + i < d.length; i++) re[i] = d[at + i] * k;
        fft(re, im, -1);
        o.push([Float32Array.from(re.subarray(0, B + 1)), Float32Array.from(im.subarray(0, B + 1))]);
      }
      return o;
    });
    const P = this.H[0].length;
    this.X = [0, 1].map(() => Array.from({ length: P }, () => null));
    this.xi = 0;
    this.pos = 0;
    this.inb = [new Float32Array(B), new Float32Array(B)];
    this.prev = [new Float32Array(B), new Float32Array(B)];
    this.out = [new Float32Array(B), new Float32Array(B)];
  }
  work(q) {
    const has = this.mix(q);
    if (!this.H) return false;
    if (has) this.quiet = 0;
    else if ((this.quiet += Q) > this._b.length + 3 * this.B) return false;
    this.stereo();
    const L = has ? this.iL : ZERO,
      R = has ? (this.ich === 2 ? this.iR : this.iL) : ZERO;
    this.L.set(this.out[0].subarray(this.pos, this.pos + Q));
    this.R.set(this.out[1].subarray(this.pos, this.pos + Q));
    this.inb[0].set(L, this.pos);
    this.inb[1].set(R, this.pos);
    this.pos += Q;
    if (this.pos === this.B) {
      this.pos = 0;
      this.block();
    }
    return true;
  }
  block() {
    const B = this.B,
      N = 2 * B,
      P = this.H[0].length;
    for (let s = 0; s < 2; s++) {
      const re = new Float64Array(N),
        im = new Float64Array(N);
      re.set(this.prev[s]);
      re.set(this.inb[s], B);
      this.prev[s].set(this.inb[s]);
      let any = false;
      for (let i = 0; i < N; i++)
        if (re[i] !== 0) {
          any = true;
          break;
        }
      if (any) {
        fft(re, im, -1);
        this.X[s][this.xi] = [Float32Array.from(re.subarray(0, B + 1)), Float32Array.from(im.subarray(0, B + 1))];
      } else this.X[s][this.xi] = null;
      const ar = new Float64Array(N),
        ai = new Float64Array(N),
        H = this.H[Math.min(s, this.H.length - 1)];
      for (let p = 0; p < P; p++) {
        const X = this.X[s][(this.xi - p + P) % P];
        if (!X) continue;
        const [a, b] = X,
          [c, d] = H[p];
        for (let i = 0; i <= B; i++) {
          ar[i] += a[i] * c[i] - b[i] * d[i];
          ai[i] += a[i] * d[i] + b[i] * c[i];
        }
      }
      for (let i = 1; i < B; i++) {
        ar[N - i] = ar[i];
        ai[N - i] = -ai[i];
      }
      fft(ar, ai, 1);
      const o = this.out[s];
      for (let i = 0; i < B; i++) o[i] = ar[B + i] / N;
    }
    this.xi = (this.xi + 1) % P;
  }
}
/** Chromium's, with its look-ahead of 6 ms and the gain it adds by itself */
class DynamicsCompressorNode extends AudioNode {
  constructor(c) {
    super(c);
    this.threshold = new AudioParam(c, -24, true);
    this.knee = new AudioParam(c, 30, true);
    this.ratio = new AudioParam(c, 12, true);
    this.attack = new AudioParam(c, 0.003, true);
    this.release = new AudioParam(c, 0.25, true);
    this.reduction = 0;
    this.channelCountMode = 'clamped-max';
    this.tail = true;
    this.D = Math.min(1023, Math.floor(0.006 * c.sampleRate));
    this.pre = [new Float32Array(1024), new Float32Array(1024)];
    this.r = 0;
    this.det = 0;
    this.g = 1;
    this.max = -1;
    this.quiet = 0;
  }
  curve(th, kn, ra) {
    if (this.th === th && this.kn === kn && this.ra === ra) return;
    this.th = th;
    this.kn = kn;
    this.ra = ra;
    const lt = lin(th),
      sl = 1 / ra,
      kc = (x, k) => (x < lt ? x : lt + (1 - Math.exp(-k * (x - lt))) / k),
      slope = (x, k) => {
        if (x < lt) return 1;
        const y = x * 1.001;
        return (dbOf(kc(y, k)) - dbOf(kc(x, k))) / (dbOf(y) - dbOf(x));
      };
    let lo = 0.1,
      hi = 10000,
      k = 5;
    const x = lin(th + kn);
    for (let i = 0; i < 15; i++) {
      if (slope(x, k) < sl) hi = k;
      else lo = k;
      k = Math.sqrt(lo * hi);
    }
    const kt = lin(th + kn),
      yk = dbOf(kc(kt, k));
    this.sat = (v) => (v < kt ? kc(v, k) : lin(yk + sl * (dbOf(v) - th - kn)));
    this.makeup = (1 / this.sat(1)) ** 0.6;
  }
  work(q) {
    const has = this.mix(q),
      t = this.c._t,
      sr = this.c.sampleRate;
    if (has) this.quiet = 0;
    else if ((this.quiet += Q) > 2048 + sr) return false;
    for (const p of ['threshold', 'knee', 'ratio', 'attack', 'release']) this[p].fill(t);
    this.curve(this.threshold.cur, this.knee.cur, this.ratio.cur);
    const st = has ? this.ich === 2 : this.ch === 2;
    if (st) this.stereo();
    else this.ch = 1;
    const at = Math.max(0.001, this.attack.cur) * sr,
      rel = sr * this.release.cur,
      sf = 0.0025 * sr,
      y1 = rel * 0.09,
      y2 = rel * 0.16,
      y3 = rel * 0.42,
      y4 = rel * 0.98,
      kA = 0.9999999999999998 * y1 + 1.8432219684323923e-16 * y2 - 1.9373394351676423e-16 * y3 + 8.824516011816245e-18 * y4,
      kB = -1.5788320352845888 * y1 + 2.3305837032074286 * y2 - 0.9141194204840429 * y3 + 0.1623677525612032 * y4,
      kC = 0.5334142869106424 * y1 - 1.272736789213631 * y2 + 0.9258856042207512 * y3 - 0.18656310191776226 * y4,
      kD = 0.08783463138207234 * y1 - 0.1694162967925622 * y2 + 0.08588057951595272 * y3 - 0.00429891410546283 * y4,
      kE = -0.042416883008123074 * y1 + 0.1115693827987602 * y2 - 0.09764676325265872 * y3 + 0.028494263462021576 * y4,
      iL = has ? this.iL : ZERO,
      iR = has ? (this.ich === 2 ? this.iR : this.iL) : ZERO,
      L = this.L,
      R = this.R,
      [pa, pb] = this.pre;
    let r = this.r,
      det = this.det,
      g = this.g,
      total = 1;
    for (let b = 0; b < Q; b += 32) {
      if (!Number.isFinite(det)) det = 1;
      const want = Math.asin(det) / (Math.PI / 2);
      let rate;
      const rels = want > g;
      let diff = dbOf(g / want);
      if (rels) {
        this.max = -1;
        if (!Number.isFinite(diff)) diff = -1;
        let x = Math.min(0, Math.max(-12, diff));
        x = 0.25 * (x + 12);
        const fr = kA + kB * x + kC * x * x + kD * x * x * x + kE * x * x * x * x;
        rate = lin(5 / fr);
      } else {
        if (!Number.isFinite(diff)) diff = 1;
        if (this.max === -1 || this.max < diff) this.max = diff;
        rate = 1 - (0.25 / Math.max(0.5, this.max)) ** (1 / at);
      }
      for (let k = b; k < b + 32; k++) {
        const x = iL[k],
          y = iR[k],
          a = Math.max(Math.abs(x), st ? Math.abs(y) : 0);
        pa[r] = x;
        pb[r] = y;
        const d = (r - this.D + 1024) & 1023;
        r = (r + 1) & 1023;
        const att = a <= 0.0001 ? 1 : this.sat(a) / a,
          sr8 = lin(Math.max(2, -dbOf(att)) / sf) - 1;
        det += (att - det) * (att > det ? sr8 : 1);
        if (det > 1) det = 1;
        if (rate < 1) g += (want - g) * rate;
        else {
          g *= rate;
          if (g > 1) g = 1;
        }
        total = this.makeup * Math.sin((Math.PI / 2) * g);
        L[k] = pa[d] * total;
        if (st) R[k] = pb[d] * total;
      }
    }
    this.reduction = dbOf(total / this.makeup || 1e-9);
    this.r = r;
    this.det = det;
    this.g = g;
    return true;
  }
}
class Destination extends AudioNode {
  constructor(c, n) {
    super(c);
    this.channelCount = n;
    this.channelCountMode = 'explicit';
    this.live = true;
    this.maxChannelCount = n;
  }
  rest() {}
  work(q) {
    if (!this.mix(q)) return false;
    return true;
  }
}
// ---- recordings and contexts
export class AudioBuffer {
  constructor(a, len, sr) {
    const o = typeof a === 'object' ? a : { numberOfChannels: a, length: len, sampleRate: sr };
    this.numberOfChannels = o.numberOfChannels ?? 1;
    this.length = o.length;
    this.sampleRate = o.sampleRate;
    if (!(o.length > 0) || !(o.sampleRate >= 3000)) throw new Error(`AudioBuffer: ${o.length} frames at ${o.sampleRate}`);
    this.duration = o.length / o.sampleRate;
    this.d = Array.from({ length: this.numberOfChannels }, () => new Float32Array(o.length));
  }
  getChannelData(k) {
    return this.d[k];
  }
  copyToChannel(s, k, at = 0) {
    this.d[k].set(s.subarray(0, Math.max(0, this.length - at)), at);
  }
  copyFromChannel(s, k, at = 0) {
    s.set(this.d[k].subarray(at, at + s.length));
  }
}
export class BaseAudioContext {
  constructor(ch, len, sr) {
    this._f = 0; // frame
    this._q = 0; // quantum
    this._t = 0; // seconds
    this._rest = [];
    this._starts = new Map();
    this.sampleRate = sr;
    this.length = len;
    this.destination = new Destination(this, ch);
    const l = (this.listener = {});
    for (const [n, v] of Object.entries({ positionX: 0, positionY: 0, positionZ: 0, forwardX: 0, forwardY: 0, forwardZ: -1, upX: 0, upY: 1, upZ: 0 }))
      l[n] = new AudioParam(this, v);
    this._state = 'suspended';
  }
  get state() {
    return this._state;
  }
  get currentTime() {
    return this._t;
  }
  _begin(s, f) {
    const q = Math.floor(f / Q);
    if (q <= this._q && this._run) return s.wake();
    const l = this._starts.get(q);
    if (l) l.push(s);
    else this._starts.set(q, [s]);
  }
  _quantum() {
    this._run = true;
    const s = this._starts.get(this._q);
    if (s) {
      this._starts.delete(this._q);
      for (const x of s) x.wake();
    }
    const d = this.destination,
      ok = d.pull(this._q);
    if (this._rest.length) {
      const l = this._rest;
      this._rest = [];
      for (const n of l) if (n instanceof Source ? n.gone : !n.ins.length && !n.loud) n.rest();
    }
    return ok;
  }
  _next() {
    this._q++;
    this._f += Q;
    this._t = this._f / this.sampleRate;
  }
  addEventListener() {}
  createGain() {
    return new GainNode(this);
  }
  createOscillator() {
    return new OscillatorNode(this);
  }
  createBufferSource() {
    return new AudioBufferSourceNode(this);
  }
  createBiquadFilter() {
    return new BiquadFilterNode(this);
  }
  createWaveShaper() {
    return new WaveShaperNode(this);
  }
  createDelay(m) {
    return new DelayNode(this, m);
  }
  createStereoPanner() {
    return new StereoPannerNode(this);
  }
  createPanner() {
    return new PannerNode(this);
  }
  createConvolver() {
    return new ConvolverNode(this);
  }
  createDynamicsCompressor() {
    return new DynamicsCompressorNode(this);
  }
  createChannelMerger(n) {
    return new ChannelMergerNode(this, n);
  }
  createPeriodicWave(re, im, o) {
    if (re.length !== im.length || re.length < 2) throw new Error('PeriodicWave');
    return new PeriodicWave(re, im, !!o?.disableNormalization);
  }
  createBuffer(ch, len, sr) {
    return new AudioBuffer(ch, len, sr);
  }
}
export class OfflineAudioContext extends BaseAudioContext {
  constructor(a, len, sr) {
    if (typeof a === 'object') super(a.numberOfChannels ?? 1, a.length, a.sampleRate);
    else super(a, len, sr);
    this._stops = new Map();
    this.nodes = 0;
  }
  suspend(t) {
    const q = Math.ceil((t * this.sampleRate) / Q);
    return new Promise((r) => {
      if (this._stops.has(q)) throw new Error('two stops in one quantum');
      this._stops.set(q, r);
    });
  }
  async resume() {
    this._state = 'running';
    this._go?.();
  }
  async startRendering() {
    const n = this.destination.channelCount,
      out = new AudioBuffer(n, this.length, this.sampleRate);
    this._state = 'running';
    let yielded = Date.now();
    for (; this._f < this.length; this._next()) {
      const s = this._stops.get(this._q);
      if (s) {
        this._stops.delete(this._q);
        this._state = 'suspended';
        const p = new Promise((r) => (this._go = r));
        s();
        await p;
        this._go = null;
      } else if ((this._q & 63) === 0) {
        await null;
        if (Date.now() - yielded > 200) {
          await new Promise((r) => setTimeout(r));
          yielded = Date.now();
        }
      }
      if (this._quantum()) {
        const d = this.destination,
          m = Math.min(Q, this.length - this._f);
        if (m === Q) {
          out.d[0].set(d.iL, this._f);
          if (n > 1) out.d[1].set(d.ich === 2 ? d.iR : d.iL, this._f);
        } else {
          out.d[0].set(d.iL.subarray(0, m), this._f);
          if (n > 1) out.d[1].set((d.ich === 2 ? d.iR : d.iL).subarray(0, m), this._f);
        }
      }
    }
    this._state = 'closed';
    return out;
  }
}
export function install(g = globalThis) {
  Object.assign(g, {
    AudioBuffer,
    AudioNode,
    AudioParam,
    BaseAudioContext,
    OfflineAudioContext,
    GainNode,
    BiquadFilterNode,
    AudioBufferSourceNode,
    OscillatorNode,
    /* nobody listens: there is no such thing as a real one */
    AudioContext: class {
      constructor() {
        throw new Error('no sound card');
      }
    },
  });
}
