// Listens to the music the only way a machine can: plays it into a recording, much faster than real time, and measures it.
// Is every cue there, also on a phone? Does it leave room for speech? Does danger grow? Do the titles hit when the pictures do? Is it silent when the slider is at zero?
//   node tests/music.mjs [cues,danger,titles,songs,porches,rules] [folder for a .wav of everything]       ONLY=sad,town,koski
// It needs no browser and no turn (tests/nobrowser.mjs). BROWSER=1 listens to the real thing instead, PAR=2 on two pages at once.
import { writeFileSync } from 'fs';
const { each, finish, open } = await import(process.env.BROWSER ? './lib.mjs' : './nobrowser.mjs');
const what = (process.argv[2] || 'cues,danger,titles,songs,porches,rules').split(','),
  out = process.argv[3],
  only = process.env.ONLY?.split(','),
  /* these may be loud: nobody talks over them */
  PROUD = ['title', 'final', 'chase', 'opening', 'short', 'skip', 'next'];
let bad = 0;
const DESK = -30.4;
const flag = (ok, t) => (ok ? '' : (bad++, ` <<${t}>>`));
async function page() {
  const p = await open('bot=1&q=low&try=silence', { view: { viewport: { width: 256, height: 144 } } });
  await p.waitForFunction(() => window.__g?.A, null, { timeout: 90000 });
  await p.evaluate(() => {
    const G = window.__g,
      Real = window.AudioContext;
    G.E.ff = 0;
    G.E.draw = false;
    G.E.paused = true;
    /** a sound system of its own on an offline recording. `before(X)` happens while there is no sound yet */
    window.make = (sec, rate = 32000, before = () => {}) => {
      const c = new OfflineAudioContext(2, Math.round(rate * sec), rate),
        on = c.resume.bind(c);
      Object.defineProperty(c, 'state', { value: 'running', configurable: true });
      c.resume = async () => {};
      window.AudioContext = function () {
        return c;
      };
      const X = new G.A.constructor();
      before(X);
      X.unlock();
      window.AudioContext = Real;
      return { c, X, on };
    };
    /** loudness as people hear it (LUFS); `small`: through a speaker without any bass, like a phone or a laptop */
    window.loud = async (b, small = false, from = 0) => {
      const c = new OfflineAudioContext(2, b.length, b.sampleRate),
        s = c.createBufferSource(),
        f = (type, hz, q, g = 0) => {
          const x = c.createBiquadFilter();
          x.type = type;
          x.frequency.value = hz;
          x.Q.value = q;
          x.gain.value = g;
          return x;
        };
      let o = s;
      for (const x of [f('highshelf', 1682, 0, 4), f('highpass', 38, -3), ...(small ? [f('highpass', 200, -5.3), f('highpass', 200, 2.3)] : [])])
        o = o.connect(x);
      o.connect(c.destination);
      s.buffer = b;
      s.start();
      const r = await c.startRendering(),
        L = r.getChannelData(0),
        R = r.getChannelData(1),
        W = Math.round(b.sampleRate * 0.4),
        e = [];
      for (let i = Math.round(from * b.sampleRate); i + W <= L.length; i += W >> 1) {
        let x = 0;
        for (let k = 0; k < W; k++) x += L[i + k] ** 2 + R[i + k] ** 2;
        e.push(x / W);
      }
      const a = e.filter((x) => x > 1e-7);
      if (!a.length) return -99;
      const m = a.reduce((x, y) => x + y, 0) / a.length,
        g = a.filter((x) => x > m / 10);
      return +(-0.691 + 10 * Math.log10(g.reduce((x, y) => x + y, 0) / g.length)).toFixed(1);
    };
    window.peak = (b) => {
      let p = 0;
      for (let k = 0; k < b.numberOfChannels; k++) for (const x of b.getChannelData(k)) p = Math.max(p, Math.abs(x));
      return +p.toFixed(3);
    };
    /** when does something begin? Seconds at which the sound suddenly grows */
    window.onsets = (b, hz = 100) => {
      const L = b.getChannelData(0),
        R = b.getChannelData(1),
        W = Math.round(b.sampleRate / hz),
        e = [];
      for (let i = 1; i + W <= L.length; i += W) {
        let x = 0;
        /* differences: the beginning of a note is brighter than its middle */
        for (let k = 0; k < W; k++) x += (L[i + k] + R[i + k] - L[i + k - 1] - R[i + k - 1]) ** 2;
        e.push(10 * Math.log10(x / W + 1e-11));
      }
      const o = [],
        top = Math.max(...e);
      for (let i = 4; i < e.length - 2; i++) {
        const was = Math.max(e[i - 2], e[i - 3], e[i - 4]);
        if (e[i] - was > 2.5 && e[i] > e[i - 1] && e[i] > top - 45 && !(o.length && i / hz - o.at(-1) < 0.06)) o.push(i / hz);
      }
      return o;
    };
    /** a piece of a recording */
    window.piece = (b, from, to) => {
      const a = Math.round(from * b.sampleRate),
        q = new AudioBuffer({ length: Math.round((to - from) * b.sampleRate), numberOfChannels: 2, sampleRate: b.sampleRate });
      for (const k of [0, 1]) q.copyToChannel(b.getChannelData(k).subarray(a, a + q.length), k);
      return q;
    };
    window.wav = (b) => {
      const L = b.getChannelData(0),
        R = b.getChannelData(1),
        a = new Int16Array(L.length * 2);
      for (let i = 0; i < L.length; i++) {
        a[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767;
        a[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767;
      }
      const u = new Uint8Array(a.buffer);
      let s = '';
      for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
      return { rate: b.sampleRate, data: btoa(s) };
    };
    /** let `f(X, c)` start something, listen for `sec` seconds, and give back the recording. Twenty times a second it stops, and the music goes on writing, as it does in the game */
    window.play = async (sec, f, each = () => {}, o = {}) => {
      const keep = G.settings.music;
      if (o.music !== undefined) G.settings.music = o.music;
      const { c, X, on } = window.make(sec, undefined, o.before),
        r = f(X, c);
      let ms = 0,
        err;
      const step = (t) => {
        try {
          each(X, t, r);
          const a = performance.now();
          X.seq();
          ms += performance.now() - a;
        } catch (e) {
          err ??= e;
        }
      };
      step(0);
      for (let i = 1; i * 0.05 < sec - 0.01; i++)
        c.suspend(i * 0.05).then(() => {
          step(i * 0.05);
          on();
        });
      const b = await c.startRendering();
      G.settings.music = keep;
      if (err) throw err;
      return { b, r, ms: +(ms / sec).toFixed(2) };
    };
    /** a quiet tone through the fader of the music: how loud does it arrive? */
    window.desk = async () => {
      const { b } = await window.play(2, (X, c) => {
        const o = c.createOscillator(),
          g = c.createGain();
        o.frequency.value = 1000;
        g.gain.value = 0.05;
        o.connect(g);
        g.connect(X.bus.music);
        o.start();
      });
      return window.loud(b, false, 0.5);
    };
  });
  return p;
}
const save = (n, w) => {
  if (!out || !w) return;
  const d = Buffer.from(w.data, 'base64'),
    h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + d.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(2, 22);
  h.writeUInt32LE(w.rate, 24);
  h.writeUInt32LE(w.rate * 4, 28);
  h.writeUInt16LE(4, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(d.length, 40);
  writeFileSync(`${out}/${n}.wav`, Buffer.concat([h, d]));
};
const p0 = await page(),
  /* all limits below were written for a desk where that tone arrives at DESK. Another one may be louder or quieter: everything moves with it */
  up = +((await p0.evaluate(() => window.desk())) - DESK).toFixed(1),
  names = await p0.evaluate(() => ({
    cues: Object.keys(window.__g.A.CUES),
    songs: Object.entries(window.__g.A.SONGS).map(([id, s]) => ({ id, form: s.form })),
    porch: Object.keys(window.__g.A.PORCH),
  })),
  jobs = [];
if (Math.abs(up) > 0.4) console.log(`(this desk is ${up} dB louder than the one the limits were written for: they move with it)`);
const want = (n) => !only || only.includes(n);
if (what.includes('cues'))
  for (const n of names.cues.filter(want))
    jobs.push(async (p) => {
      const r = await p.evaluate(
        async ([n, w]) => {
          await window.__g.A.load(n);
          const { b, ms } = await window.play(26, (X) => X.music(n, { at: 'now', loop: true }));
          return {
            all: await window.loud(b),
            small: await window.loud(b, true),
            pk: window.peak(b),
            first: window.onsets(b)[0] ?? 99,
            ms,
            wav: w && window.wav(b),
          };
        },
        [n, !!out],
      );
      save('cue-' + n, r.wav);
      console.log(
        `cue ${n.padEnd(9)} ${r.all} LUFS, on a phone ${r.small} (${(r.small - r.all).toFixed(1)}), peak ${r.pk}, first note ${r.first.toFixed(2)} s, ${r.ms} ms a second` +
          flag(r.all > -40, 'SILENT') +
          flag(r.all - up < (PROUD.includes(n) ? -13 : -24.5), 'NO ROOM FOR SPEECH') +
          flag(r.small - r.all > -8, 'LOST ON A PHONE') +
          flag(r.pk < 0.9, 'TOO LOUD') +
          flag(r.first < 1.2, 'STARTS LATE'),
      );
    });
if (what.includes('danger'))
  for (const n of ['dread', 'deep', 'drowned', 'sneak', 'chase'].filter(want))
    jobs.push(async (p) => {
      const r = await p.evaluate(
        async ([n, w]) => {
          await window.__g.A.load(n);
          const o = [];
          for (const h of [0, 0.33, 0.66, 1]) {
            const { b } = await window.play(
              20,
              (X) => X.music(n, { at: 'now', loop: true }),
              (X) => (X.tension = h),
            );
            o.push([await window.loud(b, false, 3), await window.loud(b, true, 3), w && window.wav(b)]);
          }
          return o;
        },
        [n, !!out],
      );
      r.forEach((x, i) => save(`danger-${n}-${[0, 33, 66, 100][i]}`, x[2]));
      const l = r.map((x) => x[0]);
      console.log(
        `danger ${n.padEnd(8)} ${l.join(' > ')} LUFS, on a phone ${r.map((x) => x[1]).join(' > ')}` +
          (n === 'chase'
            ? flag(l[3] >= l[0], 'DOES NOT GROW')
            : flag(l[3] - l[0] >= 5, 'DOES NOT GROW') +
              flag(
                l.every((x, i) => !i || n === 'sneak' || x >= l[i - 1] - 0.3),
                'SAGS',
              )) +
          flag(r[3][1] - r[3][0] > -8, 'LOST ON A PHONE'),
      );
    });
if (what.includes('titles'))
  for (const short of [false, true])
    jobs.push(async (p) => {
      const r = await p.evaluate(
        async ([short, w]) => {
          await window.__g.A.load('opening');
          const { b, r } = await window.play(short ? 17 : 41, (X) => X.opening(short));
          const step = [];
          for (let t = 0; t < b.duration - 3; t += 3) step.push(await window.loud(window.piece(b, t, t + 3)));
          return {
            hits: r.hits,
            on: window.onsets(b),
            step,
            small: await window.loud(b, true),
            all: await window.loud(b),
            pk: window.peak(b),
            wav: w && window.wav(b),
          };
        },
        [short, !!out],
      );
      save(short ? 'opening-12' : 'opening-36', r.wav);
      /* the first bell is 0.1 s after the call. What comes in slowly cannot be measured by its beginning */
      const off = r.hits
        .filter((h) => !['pedal', 'end', 'roll'].includes(h.what))
        .map((h) => [h.what + (h.n ?? ''), h.t, Math.min(...r.on.map((x) => Math.abs(x - h.t - 0.1)))]);
      const worst = off.reduce((a, x) => (x[2] > a[2] ? x : a));
      console.log(
        `titles ${short ? 'short' : 'long '} ${r.all} LUFS, on a phone ${r.small}, peak ${r.pk}, every 3 s: ${r.step.join(' ')}; ${off.length} hits, the worst (${worst[0]} at ${worst[1]} s) is ${Math.round(worst[2] * 1000)} ms off` +
          flag(worst[2] < 0.05, 'MISSES A HIT: ' + off.filter((x) => x[2] >= 0.05).map((x) => x[0])),
      );
    });
if (what.includes('songs'))
  for (const s of names.songs.filter((s) => want(s.id)))
    jobs.push(async (p) => {
      const r = await p.evaluate(
        async ([id, form, w]) => {
          const F = form.split(' '),
            from = F[Math.min(1, F.length - 1)];
          await window.__g.A.load(id);
          const lines = new Set(),
            { b } = await window.play(
              16,
              (X) => X.song(id, { from }),
              (_, _t, r) => lines.add(r.line()),
            );
          return {
            all: await window.loud(b),
            small: await window.loud(b, true),
            pk: window.peak(b),
            lines: [...lines].filter(Boolean).length,
            wav: w && window.wav(b),
          };
        },
        [s.id, s.form, !!out],
      );
      save('song-' + s.id, r.wav);
      console.log(
        `song ${s.id.padEnd(10)} ${r.all} LUFS, on a phone ${r.small} (${(r.small - r.all).toFixed(1)}), peak ${r.pk}, ${r.lines} lines sung` +
          flag(Math.abs(r.all - up + 22) < 3.5, `LEVEL: about ${up - 22}`) +
          flag(r.small - r.all > -8, 'LOST ON A PHONE') +
          flag(r.pk < 0.95, 'TOO LOUD'),
      );
    });
// what everybody in town plays on their porch, alone; then all of them, one after the other
if (what.includes('porches')) {
  for (const who of names.porch.filter(want))
    jobs.push(async (p) => {
      const r = await p.evaluate(
        async ([who, w]) => {
          const A = window.__g.A,
            V = A.ear.constructor;
          await A.load('porches', who);
          const { b } = await window.play(16, (X) => X.porches(who).add(who, new V(0, 0, -3)));
          return { all: await window.loud(b), small: await window.loud(b, true), pk: window.peak(b), wav: w && window.wav(b) };
        },
        [who, !!out],
      );
      save('porch-' + who, r.wav);
      console.log(
        `porch ${who.padEnd(9)} ${r.all} LUFS, on a phone ${r.small} (${(r.small - r.all).toFixed(1)}), peak ${r.pk}` +
          flag(Math.abs(r.all - up + 26) < 3.5, `LEVEL: about ${up - 26}`) +
          flag(r.small - r.all > -8, 'LOST ON A PHONE'),
      );
    });
  if (!only || only.includes('everybody'))
    jobs.push(async (p) => {
      const r = await p.evaluate(async (w) => {
        const A = window.__g.A,
          V = A.ear.constructor,
          l = Object.keys(A.PORCH);
        await A.load('porches');
        const steps = [1, 4, 12, l.length],
          at = [0, 8, 18, 30],
          o = [];
        let n = 0;
        const { b, ms } = await window.play(
          48,
          (X) => X.porches('posy'),
          (X, t, q) => {
            for (let k = 0; k < 4; k++)
              if (t >= at[k] && t < at[k] + 0.04) while (n < steps[k]) q.add(l[n++], new V(((n * 7) % 24) - 12, 0, -3 - (n % 5) * 3));
            if (t >= 40 && t < 40.04) q.record([new V(0, 0, -4), new V(20, 0, -40)], new V(0, 0, 0));
          },
        );
        for (const [a, e] of [
          [2, 8],
          [12.5, 18],
          [25, 30],
          [36, 40],
          [43, 48],
        ])
          o.push(await window.loud(window.piece(b, a, e)));
        return { o, ms, pk: window.peak(b), wav: w && window.wav(b) };
      }, !!out);
      save('porches', r.wav);
      console.log(
        `porches  1, 4, 12, everybody, the record: ${r.o.join(' ')} LUFS, peak ${r.pk}, ${r.ms} ms a second` +
          flag(Math.abs(r.o[3] - r.o[1]) < 4 && Math.abs(r.o[2] - r.o[1]) < 4, 'THE STREET SHOUTS') +
          flag(r.pk < 0.9, 'TOO LOUD'),
      );
    });
}
if (what.includes('rules'))
  jobs.push(async (p) => {
    const r = await p.evaluate(async () => {
      const A = window.__g.A,
        o = [],
        V = A.ear.constructor,
        say = (t, ok, x = '') => o.push([t, !!ok, x]),
        level = (b, from, to) => window.loud(window.piece(b, from, to));
      await Promise.all(['sad', 'invest', 'dread', 'hope', 'opening', 'linnea', 'smelt'].map((n) => A.load(n)));
      for (const by of ['glock', 'accordion']) await A.load('linnea', by, 'C');
      // the slider
      for (const [n, f] of Object.entries({
        'a cue': (X) => X.music('sad', { at: 'now' }),
        'a hit': (X) => (X.hit('fright'), X.hit('wrong')),
        'a song': (X) => X.song('linnea', { from: 'C' }),
        'five bells': (X) => X.five([true, false, true, true, true]),
        'the opening': (X) => X.opening(true),
      })) {
        const { b } = await window.play(8, f, () => {}, { music: 0 });
        say(`slider at zero: ${n} is silent`, window.peak(b) < 1e-4, window.peak(b));
      }
      // a change waits for the bar line
      for (const t0 of [5.1, 6.3, 7.9]) {
        let bar = 0,
          at = 0,
          was = 0;
        await window.play(
          12,
          (X) => X.music('invest', { at: 'now' }),
          (X, t) => {
            if (!was && t >= t0) {
              bar = t + X.beat();
              X.music('sad');
              was = 1;
              at = X.on.o.at;
            }
          },
        );
        say(`asked at ${t0} s, "sad" starts on the bar line`, Math.abs(bar - at) < 0.02, `${bar.toFixed(2)} and ${at.toFixed(2)}`);
      }
      // danger does not
      {
        let gap = 9;
        await window.play(
          6,
          (X) => X.music('invest', { at: 'now' }),
          (X, t) => {
            if (t > 3 && gap === 9) (X.music('dread', { at: 'now' }), (gap = X.on.o.at - t));
          },
        );
        say('at: "now" does not wait', gap < 0.1, gap.toFixed(3));
      }
      // an ending is an ending
      {
        let left = 0;
        const { b } = await window.play(
          24,
          (X) => X.music('sad', { at: 'now' }),
          (X, t) => {
            if (t >= 8 && !left) left = X.finish();
          },
        );
        const a = await window.loud(b, false, 20.5);
        say(`finish() from 8 s: last chord after ${left.toFixed(1)} s, then silence`, left > 2 && left < 12 && a < -55, a);
      }
      // the score steps back for a song that is near, and comes back
      {
        const lv = [];
        await window.play(
          14,
          (X) => X.music('hope', { at: 'now', loop: true }),
          (X, t) => {
            if (t > 4 && t < 4.06) X.__s = X.song('linnea', { from: 'C', v: 0.8 });
            if (t > 9 && t < 9.06) X.__s.stop(0.3);
            if (Math.abs(t - 3) < 0.03 || Math.abs(t - 8) < 0.03 || Math.abs(t - 13) < 0.03) lv.push(X.side.now);
          },
        );
        say(
          'the score steps back for a song that is near, and comes back',
          lv[0] === 1 && lv[1] < 0.35 && lv[2] === 1,
          lv.map((x) => x.toFixed(2)).join(' > '),
        );
      }
      // hits speak in the key of the cue
      {
        const wait = [];
        await window.play(
          10,
          (X) => X.music('invest', { at: 'now' }),
          (X, t) => {
            if (t > 4 && t < 4.06) wait.push(X.hit('found'), X.hit('fright'));
          },
        );
        say(
          '"found" waits for the beat, "fright" for nobody',
          wait[0] > 0 && wait[0] < 0.6 && wait[1] < 0.05,
          wait.map((x) => x.toFixed(2)).join(', '),
        );
      }
      // five bells
      {
        const { b, r } = await window.play(8, (X) => X.five([true, false, true, false, false])),
          on = window.onsets(b);
        say(
          'five bells, 0.6 s apart',
          [0, 1, 2, 3, 4].every((i) => on.some((x) => Math.abs(x - 0.12 - i * 0.6) < 0.04)) && Math.abs(r - 2.52) < 0.05,
          on
            .slice(0, 6)
            .map((x) => x.toFixed(2))
            .join(' '),
        );
      }
      // a word of a song can be waited for
      {
        let at = 0,
          line = '';
        await window.play(
          13,
          (X) => X.song('linnea', { form: 'I C' }),
          (X, t, r) => {
            if (t > 1 && !at) at = t + r.until('it’s late', -1);
            if (at && Math.abs(t - at - 0.1) < 0.026) line = r.line();
          },
        );
        say('until() finds the last word of a line', Math.abs(at - 11.3) < 0.3 && line.includes('late'), `${at.toFixed(2)} s, "${line}"`);
      }
      // without sound, in tests and before the first key, music keeps time
      {
        const X = new A.constructor(),
          cam = window.__g.E.cam,
          run = (sec, each = () => {}) => {
            for (let i = 0; i < sec * 20; i++) (X.frame(0.05, cam, false), each());
          },
          lines = new Set();
        let over = 0;
        const t = X.song('linnea', { form: 'C', end: () => over++ }),
          r = X.radio([new V(2, 0, 0)], { list: 'thursday' }),
          o = X.opening(true),
          wait = t.until('it’s late', -1);
        run(12, () => lines.add(t.line()));
        const mid = [t.pos(), o.t()];
        run(24, () => lines.add(t.line()));
        say(
          'without sound a song has its words and its end, the radio its programme, the opening its pictures',
          over === 1 &&
            !t.on &&
            lines.size > 4 &&
            Math.abs(wait - 4) < 0.5 &&
            Math.abs(mid[0] - 12) < 0.2 &&
            Math.abs(mid[1] - 12) < 0.2 &&
            o.done &&
            r.pos() > 35 &&
            r.now().who + r.now().song,
          `${lines.size} lines, "late" after ${wait.toFixed(1)} s, at 12 s: ${mid.map((x) => x.toFixed(2)).join(' and ')}; on the air: ${JSON.stringify(r.now())}`,
        );
      }
      {
        let r;
        const cam = window.__g.E.cam,
          at = [],
          early = await window.play(
            8,
            () => r,
            (_, t, r) => Math.abs(t - 4) < 0.02 && at.push(r.pos()),
            { before: (X) => ((r = X.song('smelt')), Array.from({ length: 100 }, () => X.frame(0.05, cam, false))) },
          ),
          with_ = await window.play(8, (X) => X.song('smelt', { sync: 4 - at[0] })),
          a = window.onsets(early.b).filter((x) => x > 1),
          b = window.onsets(with_.b),
          same = a.filter((x) => b.some((y) => Math.abs(x - y) < 0.021)).length / Math.max(1, a.length);
        say(
          'what was put on before the first key comes on at the place it has got to',
          a.length > 8 && same > 0.8 && Math.abs(at[0] - 8.92) < 0.1,
          `${a.length} notes, ${Math.round(same * 100)} % in their place, at 4 s: ${at[0]?.toFixed(2)}`,
        );
      }
      {
        const m = window.make(1),
          o = m.X.opening();
        for (let i = 0; i < 100; i++) m.X.frame(0.05, window.__g.E.cam, false);
        say('a sound device that never starts does not hold up the titles', o.t() > 3 && o.t() < 3.6, o.t().toFixed(2));
      }
      // the machines in the arcade
      {
        let fell = 0,
          m0 = 0,
          m1 = 0;
        const { b } = await window.play(
          11,
          (X) => X.song('mothrun'),
          (X, t, m) => {
            if (t > 1 && !m0) ((m0 = t + m.bar()), m.speed(1.5));
            if (t > 2 && !m1) m1 = m.bar();
            if (t > 4 && !fell) ((fell = t), m.lose(1.2));
          },
        );
        const l = [await level(b, 1, 4), await level(b, 6.1, 6.8), await level(b, 8, 11)];
        say('a machine stumbles, is quiet, and begins again', l[0] > -32 && l[1] < l[0] - 15 && l[2] > -32, l.join(' > '));
      }
      // eight of them, and the punch line
      {
        const at = Array.from({ length: 8 }, (_, i) => new V(i - 3.5, 0, -3));
        let when = 0,
          first = 0;
        const { b, r } = await window.play(
            16,
            (X) => X.eight(at),
            (X, t, e) => {
              if (e.n < 8 && t > e.n * 0.8) e.wake();
              if (t > 9 && !when) ((when = t + e.punch()), (first = when - 1.6));
            },
          ),
          on = window.onsets(b).filter((x) => x > first - 0.7),
          hole = await level(b, first - 0.72, first - 0.05),
          l = await level(b, first - 4, first - 1);
        say(
          'eight machines stop dead and ring the five bells together',
          r.n === 8 && [0, 1, 2, 3, 4].every((i) => on.some((x) => Math.abs(x - first - i * 0.4) < 0.03)) && hole < l - 12,
          `${l} LUFS, then ${hole}, bells at ${on
            .slice(0, 5)
            .map((x) => (x - first).toFixed(2))
            .join(' ')}`,
        );
      }
      // whoever comes out late is with the others at once
      {
        let t1 = 0;
        const all = [];
        for (const late of [0, 4.2])
          all.push(
            window
              .onsets(
                (
                  await window.play(
                    14,
                    (X) => X.porches('posy'),
                    (X, t, p) => {
                      if (t >= late && !p.n) t1 = t + p.add('posy', new V(0, 0, -3));
                    },
                  )
                ).b,
              )
              .filter((x) => x > t1 + 0.1),
          );
        const off = all[1].map((x) => Math.min(...all[0].map((y) => Math.abs(x - y))));
        say(
          'a porch that joins in late is on the beat with the others',
          all[1].length > 5 && Math.max(...off) < 0.015,
          `${all[1].length} notes, ${(Math.max(...off) * 1000).toFixed(0)} ms at worst`,
        );
      }
      // one broadcast, five radios, somebody walks past them
      {
        const at = [0, 30, 60, 90, 120].map((x) => new V(x, 0, -3)),
          heard = [],
          said = [];
        const { r } = await window.play(
          15,
          (X) => X.radio(at, { list: 'day', from: 0, onTalk: (who, text) => said.push(who) }),
          (X, t, r) => {
            X.c.listener.positionX.value = t * 8;
            if (Math.abs((t % 5) - 2.5) < 0.026)
              heard.push(
                r.slots
                  .map((s) => s.at)
                  .sort()
                  .join(''),
              );
          },
        );
        say(
          'the radio: Vic, then a record, from the three nearest radios',
          said.join() === 'vic' && r.now().song === 'smelt' && heard.join() === '012,123,234',
          `${said} ${r.now().song} ${heard}`,
        );
      }
      // previously
      {
        const { b, r } = await window.play(
          9,
          (X) => (X.music('invest', { at: 'now' }), X),
          (X, t) => {
            if (t > 2 && t < 2.06) X.previously('sad');
          },
        );
        await A.load('sad');
        const l = await level(b, 4.5, 9);
        say('previously: the piano alone remembers', r.playing === 'previously' && l > -42 && l < -24, l);
      }
      // the phrase in two halves
      {
        const { b } = await window.play(
            14,
            (X) => X.hit('ask'),
            (X, t) => {
              if (t > 9 && t < 9.06) X.hit('answer');
            },
          ),
          l = [await level(b, 0, 4), await level(b, 6.5, 8.9), await level(b, 9.1, 12)];
        say('"ask" waits, "answer" is the note that was missing', l[0] > -34 && l[1] > -50 && l[2] > l[1] + 6, l.join(' > '));
      }
      // nothing left hanging
      {
        const { r } = await window.play(
          20,
          (X) => (X.music('invest', { at: 'now' }), X),
          (X, t) => {
            if (t > 3 && t < 3.06) X.music('sad', 0.4);
            if (t > 5 && t < 5.06) X.music(null, 0.5);
          },
        );
        say('old cues are taken down', r.old.length === 0 && !r.on, r.old.length);
      }
      return o;
    });
    for (const [t, ok, x] of r) console.log(`rule ${t}: ${ok ? 'yes' : 'NO'} (${x})` + flag(ok, 'BROKEN'));
  });
const pages = [p0];
await each([...Array(Math.min(+(process.env.PAR || 2), jobs.length)).keys()], 9, async (i) => {
  const p = i ? await page() : p0;
  if (i) pages.push(p);
  for (let j; (j = jobs.shift());) await j(p).catch((e) => (bad++, console.log('ERROR', String(e).slice(0, 600))));
  await p.close();
});
const errs = [...new Set(pages.flatMap((p) => p.errs))];
for (const e of errs) console.log('ERROR', e);
console.log(bad || errs.length ? `${bad + errs.length} problems` : 'all well');
await finish(bad || errs.length ? 1 : 0);
