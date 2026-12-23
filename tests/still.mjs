// A loudspeaker that makes no sound and does no sums: it only keeps the clock, what is connected to what, and when things end. With it the whole sound
// system runs inside nodraw.mjs, through a whole episode and without a browser, and can be asked what is alive. Used by `node tests/sound.mjs season`.
//   const g = await game('bot=1&only=1&ep=3', { window: SILENT });
//   g.win.dispatchEvent({ type: 'pointerdown' });      // the press that allows sound
//   const c = Still.last;                              // c.go(dt) before every step of the game; c.alive() is how many nodes are at work
// It is as strict as a browser: a number that is none, a source that is started twice or stopped before it began, all of that throws.
const SR = 48000,
  num = (what, ...a) => {
    for (const v of a) if (!Number.isFinite(v)) throw new TypeError(`${what}: the number ${v} is none`);
  };
class Param {
  constructor(c, v, lo = -3.4e38, hi = 3.4e38) {
    Object.assign(this, { c, base: v, defaultValue: v, lo, hi, ev: [], ins: new Set(), automationRate: 'a-rate' });
  }
  /** what an event makes of the time t, once it has begun */
  at(e, t) {
    return e.k === 'near' ? e.v + ((e.from ?? this.base) - e.v) * Math.exp(-(t - e.t) / e.tc) : e.v;
  }
  get value() {
    const t = this.c.currentTime,
      L = this.ev;
    while (L.length > 1 && L[1].t <= t) {
      const a = L.shift();
      if (L[0].k === 'near') L[0].from ??= this.at(a, L[0].t);
    }
    const e = L[0]?.t <= t ? L[0] : null,
      n = e ? L[1] : L[0];
    let v = e ? this.at(e, t) : this.base;
    if (n && (n.k === 'line' || n.k === 'curve')) {
      const a = e ? this.at(e, e.t) : this.base,
        u = Math.min(1, Math.max(0, (t - (e?.t ?? 0)) / (n.t - (e?.t ?? 0) || 1)));
      v = n.k === 'line' ? a + (n.v - a) * u : a * Math.pow(n.v / a, u);
    }
    return Math.min(this.hi, Math.max(this.lo, v));
  }
  set value(v) {
    num('value', v);
    if (this.ev.length) this.setValueAtTime(v, this.c.currentTime);
    else this.base = v;
  }
  put(e) {
    num('a change over time', e.v, e.t, e.tc ?? 0);
    if (e.t < 0) throw new RangeError('a time before the beginning');
    if (e.k === 'curve' && e.v === 0) throw new RangeError('an exponential ramp cannot reach 0');
    let i = this.ev.length;
    while (i && this.ev[i - 1].t > e.t) i--;
    this.ev.splice(i, 0, e);
    return this;
  }
  setValueAtTime(v, t) {
    return this.put({ k: 'set', v, t });
  }
  linearRampToValueAtTime(v, t) {
    return this.put({ k: 'line', v, t });
  }
  exponentialRampToValueAtTime(v, t) {
    return this.put({ k: 'curve', v, t });
  }
  setTargetAtTime(v, t, tc) {
    return this.put({ k: 'near', v, t, tc: Math.max(1e-6, tc) });
  }
  setValueCurveAtTime(a, t, d) {
    a.forEach((v, i) => this.put({ k: i ? 'line' : 'set', v, t: t + (d * i) / (a.length - 1) }));
    return this;
  }
  cancelScheduledValues(t) {
    this.ev = this.ev.filter((e) => e.t < t);
    return this;
  }
  cancelAndHoldAtTime(t) {
    const v = this.value;
    this.ev = [];
    return this.setValueAtTime(v, t);
  }
}
class Knot {
  constructor(c, params = {}, rest = {}) {
    this.context = c;
    this.ins = new Set();
    this.outs = new Set();
    this.channelCount = 2;
    this.params = Object.entries(params).map(([k, v]) => (this[k] = new Param(c, ...[].concat(v))));
    Object.assign(this, rest);
    c.made++;
  }
  connect(to) {
    if (!to?.ins) throw new TypeError('connected to nothing');
    to.ins.add(this);
    this.outs.add(to);
    return to;
  }
  disconnect(to) {
    for (const o of to && typeof to === 'object' ? [to] : [...this.outs]) {
      o.ins.delete(this);
      this.outs.delete(o);
    }
  }
  addEventListener(n, f) {
    if (n === 'ended') (this.heard ??= []).push(f);
  }
}
class Source extends Knot {
  start(t = 0, from = 0, dur) {
    num('start', t, from);
    if (this.t0 !== undefined) throw new Error('a source can only be started once');
    this.t0 = Math.max(t, this.context.currentTime);
    this.from = from;
    this.t1 = dur === undefined ? Infinity : this.t0 + dur;
    this.context.live.add(this);
    this.context.started++;
  }
  stop(t = 0) {
    num('stop', t);
    if (this.t0 === undefined) throw new Error('a source has to be started before it can be stopped');
    this.t1 = Math.max(t, this.context.currentTime);
  }
  get end() {
    const b = this.buffer;
    return b && !this.loop ? Math.min(this.t1, this.t0 + (b.duration - this.from) / Math.max(1e-3, this.playbackRate.value)) : this.t1;
  }
}
/** a buffer that has room for its samples only when somebody looks at them */
export class Thin {
  constructor(o) {
    Object.assign(this, { numberOfChannels: 1, sampleRate: SR, ...o, ch: [] });
    this.length = Math.round(this.length);
    this.duration = this.length / this.sampleRate;
  }
  getChannelData(i) {
    return (this.ch[i] ??= new Float32Array(this.length));
  }
  copyToChannel(a, i, at = 0) {
    this.getChannelData(i).set(a.subarray(0, this.length - at), at);
  }
  copyFromChannel(a, i, at = 0) {
    a.set(this.getChannelData(i).subarray(at, at + a.length));
  }
}
const spot = { positionX: 0, positionY: 0, positionZ: 0 };
export class Still {
  static last = null;
  constructor() {
    Object.assign(this, { currentTime: 0, sampleRate: SR, state: 'running', baseLatency: 0.01, made: 0, started: 0, live: new Set() });
    this.destination = new Knot(this, {}, { maxChannelCount: 2 });
    this.listener = new Knot(this, { ...spot, forwardX: 0, forwardY: 0, forwardZ: -1, upX: 0, upY: 1, upZ: 0 });
    if (this.constructor === Still) Still.last = this;
  }
  createGain = () => new Knot(this, { gain: 1 });
  createBiquadFilter = () => new Knot(this, { frequency: [350, 0, SR / 2], Q: 1, gain: 0, detune: 0 }, { type: 'lowpass' });
  createPanner = () => new Knot(this, { ...spot, orientationX: 1, orientationY: 0, orientationZ: 0 }, { refDistance: 1, rolloffFactor: 1 });
  createStereoPanner = () => new Knot(this, { pan: [0, -1, 1] });
  createDelay = (most = 1) => new Knot(this, { delayTime: [0, 0, most] });
  createDynamicsCompressor = () =>
    new Knot(
      this,
      { threshold: [-24, -100, 0], knee: [30, 0, 40], ratio: [12, 1, 20], attack: [0.003, 0, 1], release: [0.25, 0, 1] },
      { reduction: 0 },
    );
  createWaveShaper = () => new Knot(this, {}, { curve: null, oversample: 'none' });
  createConvolver = () => new Knot(this, {}, { buffer: null, normalize: true });
  createChannelSplitter = () => new Knot(this);
  createChannelMerger = () => new Knot(this);
  createAnalyser = () =>
    new Knot(this, {}, { fftSize: 2048, frequencyBinCount: 1024, getFloatTimeDomainData: (a) => a.fill(0), getByteFrequencyData: (a) => a.fill(0) });
  createOscillator = () => new Source(this, { frequency: [440, -SR / 2, SR / 2], detune: 0 }, { type: 'sine', setPeriodicWave() {} });
  createBufferSource = () => new Source(this, { playbackRate: 1, detune: 0 }, { buffer: null, loop: false, loopStart: 0, loopEnd: 0 });
  createConstantSource = () => new Source(this, { offset: 1 });
  createPeriodicWave = () => ({});
  createBuffer = (numberOfChannels, length, sampleRate) => new Thin({ numberOfChannels, length, sampleRate });
  async resume() {}
  async suspend() {}
  async close() {}
  /** so many seconds later: whatever is over says so */
  go(dt) {
    this.currentTime += dt;
    for (const s of [...this.live])
      if (this.currentTime >= s.end) {
        this.live.delete(s);
        s.onended?.({ target: s });
        for (const f of s.heard ?? []) f({ target: s });
      }
  }
  /** everything the loudspeaker is connected to now, whether anything comes out of it or not */
  get all() {
    const seen = new Set(),
      go = (n) => {
        if (seen.has(n)) return;
        seen.add(n);
        n.ins.forEach(go);
        for (const p of n.params) p.ins.forEach(go);
      };
    go(this.destination);
    return seen;
  }
  /** how many nodes have something to do: all on the way from what sounds to the loudspeaker (or to these), and `always` */
  alive(always = new Set(), to = [this.destination]) {
    const works = new Map(),
      up = (n) => {
        if (works.has(n)) return works.get(n);
        works.set(n, false);
        let a = this.live.has(n);
        for (const x of n.ins) if (up(x)) a = true;
        if (a) for (const p of n.params) p.ins.forEach(up);
        works.set(n, a);
        return a;
      };
    to.forEach(up);
    let k = 0;
    for (const [n, a] of works) if (a || always.has(n)) k++;
    return k;
  }
}
/** for what is worked out beside the picture: it is ready at once, and there is nothing on it */
class Quick extends Still {
  constructor(...a) {
    super();
    const [numberOfChannels, length, sampleRate] = typeof a[0] === 'object' ? [a[0].numberOfChannels, a[0].length, a[0].sampleRate] : a;
    Object.assign(this, { numberOfChannels, length, sampleRate });
  }
  async startRendering() {
    return new Thin(this);
  }
}
/** what a window needs to have */
export const SILENT = { AudioContext: Still, OfflineAudioContext: Quick, AudioBuffer: Thin };
