// An ear for people who test without one. It builds a second sound system on a clock that runs as fast as it can, plays something, and says how loud,
// how bright, how long and how wide it was. Used by tests/sound.mjs; useful by itself:
//   const e = await ear(page);
//   await e.hear(4, `X.sfx('bell')`)                       X is the sound system
//   await e.hear(9, `X.amb('town'); at(3, () => X.sfx('door'))`, { from: 2, wav: 'town.wav' })
import { writeFileSync } from 'fs';

/** runs in the page */
function install() {
  const G = window.__g,
    Real = window.AudioContext,
    SR = 48000;
  const biq = (b, a, x) => {
    const y = new Float32Array(x.length);
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const v = x[i],
        o = b[0] * v + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2;
      x2 = x1;
      x1 = v;
      y2 = y1;
      y1 = o;
      y[i] = o;
    }
    return y;
  };
  /* ITU-R BS.1770: what LUFS meters do before they add anything up */
  const kw = (x) => {
    let f0 = 1681.974450955533,
      Q = 0.7071752369554196,
      k = Math.tan((Math.PI * f0) / SR);
    const Vh = 10 ** (3.999843853973347 / 20),
      Vb = Vh ** 0.4996667741545416;
    let a0 = 1 + k / Q + k * k;
    const y = biq(
      [(Vh + (Vb * k) / Q + k * k) / a0, (2 * (k * k - Vh)) / a0, (Vh - (Vb * k) / Q + k * k) / a0],
      [1, (2 * (k * k - 1)) / a0, (1 - k / Q + k * k) / a0],
      x,
    );
    f0 = 38.13547087602444;
    Q = 0.5003270373238773;
    k = Math.tan((Math.PI * f0) / SR);
    a0 = 1 + k / Q + k * k;
    return biq([1, -2, 1], [1, (2 * (k * k - 1)) / a0, (1 - k / Q + k * k) / a0], y);
  };
  /* what a small loudspeaker leaves over: nothing below 250 Hz */
  const small = (x) => {
    for (const q of [0.5412, 1.3066]) {
      const w = (2 * Math.PI * 250) / SR,
        s = Math.sin(w) / (2 * q),
        c = Math.cos(w),
        a0 = 1 + s;
      x = biq([(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0], [1, (-2 * c) / a0, (1 - s) / a0], x);
    }
    return x;
  };
  const ms = (x, a, b) => {
      let s = 0;
      for (let i = a; i < b; i++) s += x[i] * x[i];
      return s / Math.max(1, b - a);
    },
    dB = (x) => +(10 * Math.log10(Math.max(1e-12, x))).toFixed(1),
    lu = (x) => +(dB(x) - 0.7).toFixed(1);
  /** loudness in steps of 0.1 s, each over the last 0.4 s */
  const curve = (L, R, from, to) => {
    const kl = kw(L),
      kr = kw(R),
      W = (SR * 0.4) | 0,
      out = [];
    if (to - from <= W) return [((ms(kl, from, to) + ms(kr, from, to)) * (to - from)) / W];
    for (let i = from; i + W <= to; i += (W / 4) | 0) out.push(ms(kl, i, i + W) + ms(kr, i, i + W));
    return out;
  };
  const centroid = (x, from, to) => {
    /* the balance point of the spectrum, from zero crossings of nothing fancier than a short transform */
    const N = 2048,
      re = new Float32Array(N / 2);
    let n = 0;
    for (let i = from; i + N < to && n < 60; i += Math.max(N, ((to - from) / 60) | 0), n++) {
      const a = new Float32Array(N),
        b = new Float32Array(N);
      for (let j = 0; j < N; j++) a[j] = x[i + j] * (0.5 - 0.5 * Math.cos((2 * Math.PI * j) / N));
      fft(a, b);
      for (let j = 1; j < N / 2; j++) re[j] += a[j] * a[j] + b[j] * b[j];
    }
    let s = 0,
      m = 0;
    for (let j = 1; j < N / 2; j++) {
      s += re[j];
      m += re[j] * Math.log2((j * SR) / N);
    }
    return s > 0 ? Math.round(2 ** (m / s)) : 0;
  };
  const fft = (re, im) => {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let b = n >> 1;
      for (; j & b; b >>= 1) j ^= b;
      j ^= b;
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]];
      }
    }
    for (let l = 2; l <= n; l <<= 1) {
      const w = (-2 * Math.PI) / l;
      for (let i = 0; i < n; i += l)
        for (let k = 0; k < l / 2; k++) {
          const c = Math.cos(w * k),
            s = Math.sin(w * k),
            a = i + k,
            b = a + l / 2,
            x = re[b] * c - im[b] * s,
            y = re[b] * s + im[b] * c;
          re[b] = re[a] - x;
          im[b] = im[a] - y;
          re[a] += x;
          im[a] += y;
        }
    }
  };
  /** a compressor in a browser needs this long after it was made before it lets anything through as it should */
  const PRE = 0.7;
  /** plays `body` on a fresh sound system and listens to it for `sec` seconds */
  window.__hear = async (sec, body, o = {}) => {
    const c = new OfflineAudioContext(2, Math.round(SR * (sec + PRE)), SR),
      made = {};
    Object.defineProperty(c, 'state', { value: 'running', configurable: true });
    c.resume2 = c.resume.bind(c);
    let live = 0,
      most = 0;
    for (const k of ['Oscillator', 'BufferSource']) {
      const f = c['create' + k].bind(c);
      c['create' + k] = () => {
        const s = f(),
          st = s.start.bind(s);
        made[k] = (made[k] || 0) + 1;
        s.start = (...a) => {
          live++;
          most = Math.max(most, live);
          s.addEventListener('ended', () => live--);
          st(...a);
        };
        return s;
      };
    }
    for (const k of ['BiquadFilter', 'Gain', 'Panner', 'StereoPanner', 'Convolver', 'WaveShaper', 'Delay', 'DynamicsCompressor']) {
      const f = c['create' + k].bind(c);
      c['create' + k] = (...a) => {
        made[k] = (made[k] || 0) + 1;
        return f(...a);
      };
    }
    window.AudioContext = function () {
      return c;
    };
    const X = new G.A.constructor();
    /* what has been worked out once is kept for the next listening */
    X.oven.m = window.__cakes ??= X.oven.m;
    c.resume = async () => {};
    const as = { ...G.settings };
    if (o.set) Object.assign(G.settings, o.set);
    X.unlock();
    window.AudioContext = Real;
    const base = { ...made },
      cam = { position: new G.THREE.Vector3(0, 1.6, 0), matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] } },
      todo = [],
      V = (x = 0, y = 0, z = 0) => new G.THREE.Vector3(x, y, z),
      at = (t, f) => todo.push([t + PRE, f]);
    let err = null,
      work = 0,
      worst = 0;
    const say = [];
    const run = new Function('X', 'at', 'V', 'cam', 'G', 'say', `return (async () => {${body}})()`);
    if (o.load) await Promise.all(o.load.map((x) => X.load(x)));
    await X.ready?.();
    const step = (t, dt) => {
      try {
        const a = performance.now();
        for (const x of todo) if (x[0] <= t && !x[2]) ((x[2] = 1), x[1](t));
        X.frame(dt, cam, !!o.deep);
        const w = performance.now() - a;
        work += w;
        worst = Math.max(worst, w);
      } catch (e) {
        err ??= String(e.stack || e);
      }
    };
    const dt = 1 / (o.fps || 30),
      n = Math.floor((sec + PRE) / dt),
      first = Math.ceil(PRE / dt);
    step(0, dt);
    for (let i = 1; i < n; i++)
      c.suspend(i * dt).then(async () => {
        if (i === first) await run(X, at, V, cam, G, say).catch((e) => (err ??= String(e.stack || e)));
        step(i * dt, dt);
        /* a loop that has to be worked out first is there at once on this clock */
        await X.ready?.();
        c.resume2();
      });
    const t0 = performance.now(),
      buf = await c.startRendering(),
      cpu = performance.now() - t0,
      cut = Math.floor(PRE * SR),
      L = buf.getChannelData(0).subarray(cut),
      R = buf.getChannelData(1).subarray(cut),
      from = Math.floor((o.from || 0) * SR),
      to = Math.min(L.length, Math.floor((o.to || sec) * SR));
    Object.assign(G.settings, as);
    if (err) throw new Error(err);
    let pk = 0,
      hot = 0,
      last = from,
      lr = 0,
      ll = 0,
      rr = 0;
    for (let i = from; i < to; i++) {
      const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
      if (a > pk) pk = a;
      if (a >= 0.999) hot++;
      lr += L[i] * R[i];
      ll += L[i] * L[i];
      rr += R[i] * R[i];
    }
    for (let i = from; i < to; i++) if (Math.max(Math.abs(L[i]), Math.abs(R[i])) > Math.max(0.0006, pk * 0.02)) last = i;
    const cu = curve(L, R, from, to),
      best = Math.max(...cu),
      hi = curve(small(L), small(R), from, to),
      gate = cu.filter((x) => x > 1e-7 && x > best * 0.05),
      out = {
        /** the loudest 0.4 s, LUFS */ mom: lu(best),
        /** the average of everything that is not silence, LUFS */ avg: lu(gate.reduce((a, x) => a + x, 0) / Math.max(1, gate.length)),
        /** the quietest 0.4 s */ low: lu(Math.min(...cu)),
        /** the loudest 0.4 s on a small loudspeaker */ small: lu(Math.max(...hi)),
        peak: +pk.toFixed(3),
        hot,
        /** when it was over, seconds */ len: +((last - from) / SR).toFixed(2),
        /** the middle of its spectrum, hertz */ mid: centroid(L, from, Math.max(last, from + 4096)),
        /** 1 is the same in both ears, 0 nothing in common */ lr: +(lr / Math.sqrt(ll * rr) || 0).toFixed(2),
        side: +(10 * Math.log10((rr + 1e-12) / (ll + 1e-12))).toFixed(1),
        nodes: Object.keys(made).reduce((a, k) => a + made[k] - (base[k] || 0), 0),
        sources: most,
        cpu: Math.round(cpu),
        /** script: all of it, and the worst frame, milliseconds */ work: +work.toFixed(1),
        worst: +worst.toFixed(2),
        say,
      };
    if (o.curve) out.curve = cu.map(lu);
    if (o.wav) {
      const a = new Int16Array(L.length * 2);
      for (let i = 0; i < L.length; i++) {
        a[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767;
        a[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767;
      }
      let s = '';
      const u = new Uint8Array(a.buffer);
      for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
      out.wav = btoa(s);
    }
    return out;
  };
}
export async function ear(p) {
  await p.evaluate(install);
  return {
    async hear(sec, body, o = {}) {
      const r = await p.evaluate(([s, b, q]) => window.__hear(s, b, q), [sec, body, { ...o, wav: !!o.wav }]);
      if (r.wav) {
        const d = Buffer.from(r.wav, 'base64'),
          h = Buffer.alloc(44);
        h.write('RIFF', 0);
        h.writeUInt32LE(36 + d.length, 4);
        h.write('WAVEfmt ', 8);
        h.writeUInt32LE(16, 16);
        h.writeUInt16LE(1, 20);
        h.writeUInt16LE(2, 22);
        h.writeUInt32LE(48000, 24);
        h.writeUInt32LE(192000, 28);
        h.writeUInt16LE(4, 32);
        h.writeUInt16LE(16, 34);
        h.write('data', 36);
        h.writeUInt32LE(d.length, 40);
        writeFileSync(o.wav, Buffer.concat([h, d]));
        delete r.wav;
      }
      return r;
    },
  };
}
