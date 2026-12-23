// Renders every sound offline (much faster than real time) and measures it: silent, distorted or out of balance?
// node tests/sound.mjs [outdir for a wav of each score cue]   (BASE = a running server)
import { createRequire } from 'module';
import { readFileSync, readdirSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require('playwright');
} catch {
  pw = require('/opt/node22/lib/node_modules/playwright');
}
const B = process.env.BASE || 'http://127.0.0.1:5173/',
  out = process.argv[2];
const src =
    ['story', 'levels', 'actors', 'core', 'ui']
      .flatMap((d) =>
        readdirSync(`src/${d}`)
          .filter((f) => f.endsWith('.ts'))
          .map((f) => readFileSync(`src/${d}/${f}`, 'utf8')),
      )
      .join('\n') + readFileSync('src/main.ts', 'utf8'),
  au = readFileSync('src/core/audio.ts', 'utf8');
/** the loudness each sound is really played at in the game: the middle one of all its uses */
const vol = (re) => {
  const m = {};
  for (const x of src.matchAll(re)) (m[x[1]] ||= []).push(+(x[2] || '').match(/\bv: ([\d.]+)/)?.[1] || 1);
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.sort((a, b) => a - b)[v.length >> 1]]));
};
const sfx = vol(/(?:A|this)\.sfx\('(\w+)'(, \{[^}]*\})?/g),
  loops = { ...vol(/(?:A|s|this)\.loop\('(\w+)'(, \{[^}]*\})?/g), engine: 0.21, freewheel: 0.75 },
  beds = [...new Set([...au.slice(au.indexOf('  amb(n: string)'), au.indexOf('// ---- score')).matchAll(/case '(\w+)':/g)].map((x) => x[1]))],
  cues = [...au.slice(au.indexOf('private CUES')).matchAll(/^    (\w+): \{ b:/gm)].map((x) => x[1]),
  floors = [...au.slice(au.indexOf('  step(surface'), au.indexOf('// ---- loops')).matchAll(/case '(\w+)'/g)].map((x) => x[1]).concat('concrete');
const br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [],
  PAGES = +(process.env.PAR || 4);
const open = async () => {
  const p = await br.newPage({ viewport: { width: 320, height: 180 } });
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${B}?bot=1&q=low&only=1&ep=1&sc=3`);
  await p.waitForFunction(() => window.__g?.A && window.__g?.E.world, null, { timeout: 40000 });
  await p.evaluate(() => {
    window.__g.E.ff = 0;
    window.__g.E.draw = false;
    const Real = window.AudioContext;
    /** play `f(sound system, set the clock)` into an offline recording `sec` long and measure what comes out */
    window.__rec = async (sec, f, wav) => {
      const c = new OfflineAudioContext(2, 44100 * sec, 44100);
      let now = 0;
      Object.defineProperty(c, 'state', { value: 'running', configurable: true });
      Object.defineProperty(c, 'currentTime', { get: () => now, configurable: true });
      window.AudioContext = function () {
        return c;
      };
      const X = new window.__g.A.constructor();
      X.unlock();
      window.AudioContext = Real;
      f(X, (t) => (now = t));
      delete c.currentTime;
      const b = await c.startRendering(),
        L = b.getChannelData(0),
        R = b.getChannelData(1);
      let pk = 0,
        hot = 0,
        bad = 0,
        dc = 0,
        last = 0;
      /* what small speakers let you hear: no deep bass, a little more presence */ const ear = (x) => {
          const y = new Float32Array(x.length),
            bq = (b0, b1, b2, a1, a2, src) => {
              let x1 = 0,
                x2 = 0,
                y1 = 0,
                y2 = 0;
              for (let i = 0; i < src.length; i++) {
                const v = src[i],
                  o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
                x2 = x1;
                x1 = v;
                y2 = y1;
                y1 = o;
                y[i] = o;
              }
            };
          const w = (2 * Math.PI * 110) / 44100,
            q = Math.sin(w) / 1.414,
            c0 = Math.cos(w),
            a0 = 1 + q;
          bq((1 + c0) / 2 / a0, -(1 + c0) / a0, (1 + c0) / 2 / a0, (-2 * c0) / a0, (1 - q) / a0, x);
          bq(1.5351, -2.6917, 1.1984, -1.6907, 0.7325, y);
          return y;
        },
        EL = ear(L),
        ER = ear(R);
      const W = 44100 * 0.4,
        N = Math.floor(L.length / (W / 2)) - 1;
      for (let i = 0; i < L.length; i++) {
        const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
        if (!(a >= 0)) bad++;
        if (a > pk) pk = a;
        if (a > 0.985) hot++;
        dc += L[i];
        if (a > 0.0015) last = i;
      }
      let best = 0,
        sum = 0;
      for (let w = 0; w < N; w++) {
        let q = 0;
        for (let i = (w * W) / 2, e = i + W; i < e; i += 3) q += EL[i] * EL[i] + ER[i] * ER[i];
        q /= (W / 3) * 2;
        best = Math.max(best, q);
        sum += q;
      }
      const dB = (x) => +(10 * Math.log10(Math.max(1e-10, x))).toFixed(1);
      const o = {
        pk: +pk.toFixed(3),
        loud: dB(best),
        avg: dB(sum / Math.max(1, N)),
        hot,
        bad,
        dc: +(dc / L.length).toFixed(4),
        len: +(last / 44100).toFixed(2),
      };
      if (wav) {
        const n = Math.min(L.length, 44100 * sec),
          a = new Int16Array(n * 2);
        for (let i = 0; i < n; i++) {
          a[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767;
          a[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767;
        }
        let s = '';
        const u = new Uint8Array(a.buffer);
        for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
        o.wav = btoa(s);
      }
      return o;
    };
  });
  return p;
};
const run = (p, kind, n, v, sec, wav) =>
  p.evaluate(
    ([kind, n, v, sec, wav]) =>
      window.__rec(
        sec,
        (X, at) => {
          if (kind === 'sfx') X.sfx(n, { v });
          else if (kind === 'step')
            for (let i = 0; i < 4; i++) {
              at(i * 0.45);
              X.step(n, 0);
            }
          else if (kind === 'loop') X.loop(n, { v });
          else if (kind === 'say') X.say(1.1, 'I can hear you on the radio. I can hear everybody.', 3);
          else {
            if (kind === 'amb') X.amb(n);
            else X.music(n, 0.1);
            for (let t = 0; t < sec; t += 0.1) {
              at(t);
              X.seq();
              X.bed?.tick?.(t);
            }
          }
        },
        wav,
      ),
    [kind, n, v, sec, wav],
  );
const rows = [],
  jobs = [
    ...Object.entries(sfx).map(([n, v]) => ['sfx', n, v, 4]),
    ...floors.map((n) => ['step', n, 1, 2.4]),
    ...Object.entries(loops).map(([n, v]) => ['loop', n, v || 0.3, 4]),
    ...beds.map((n) => ['amb', n, 1, 8]),
    ...cues.map((n) => ['music', n, 1, +(process.env.SEC || 16), !!out]),
    ['say', 'voice', 1, 4],
  ];
/* the long ones first, shared out over the pages */ const queue = [...jobs].sort((a, b) => b[3] - a[3]);
await Promise.all(
  Array.from({ length: PAGES }, async () => {
    const p = await open();
    for (let j; (j = queue.shift());) {
      const [k, n, v, s, w] = j,
        r = await run(p, k, n, v, s, w);
      if (r.wav) {
        const d = Buffer.from(r.wav, 'base64'),
          h = Buffer.alloc(44);
        h.write('RIFF', 0);
        h.writeUInt32LE(36 + d.length, 4);
        h.write('WAVEfmt ', 8);
        h.writeUInt32LE(16, 16);
        h.writeUInt16LE(1, 20);
        h.writeUInt16LE(2, 22);
        h.writeUInt32LE(44100, 24);
        h.writeUInt32LE(176400, 28);
        h.writeUInt16LE(4, 32);
        h.writeUInt16LE(16, 34);
        h.write('data', 36);
        h.writeUInt32LE(d.length, 40);
        writeFileSync(`${out}/${n}.wav`, Buffer.concat([h, d]));
        delete r.wav;
      }
      rows.push({ k, n, v, ...r });
    }
    await p.close();
  }),
);
rows.sort((a, b) => (a.n < b.n ? -1 : 1));
const say = rows.find((r) => r.k === 'say').avg;
const flags = (r) =>
  [
    r.bad && 'BROKEN',
    r.pk < 0.003 && 'SILENT',
    r.hot > 20 && 'DISTORTED',
    Math.abs(r.dc) > 0.01 && 'OFFSET',
    /* both dip by 6 dB while somebody talks */ r.k === 'music' && r.avg - 6 > say - 2 && 'DROWNS SPEECH',
    r.k === 'amb' && r.avg - 6 > say - 8 && 'DROWNS SPEECH',
  ].filter(Boolean);
for (const k of ['sfx', 'step', 'loop', 'amb', 'music', 'say']) {
  console.log(
    `${k}: ` +
      rows
        .filter((r) => r.k === k)
        .map(
          (r) =>
            `${r.n} ${r.loud}${k === 'music' || k === 'amb' || k === 'say' ? '/' + r.avg : ' p' + r.pk}${flags(r).length ? ' <<' + flags(r) + '>>' : ''}`,
        )
        .join(' | '),
  );
}
const bad = rows.filter((r) => flags(r).length);
console.log(`${rows.length} sounds, ${bad.length} with a problem`, errs.length ? 'ERRORS ' + errs.slice(0, 3) : '');
await br.close();
process.exit(bad.length || errs.length ? 1 : 0);
