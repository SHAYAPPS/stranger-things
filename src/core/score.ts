import { clamp } from './util';
import * as THREE from 'three';
import { BELLS, Sound, hz, type Loop, type Node_ } from './sound';
import { SONGS, type Song } from './songs';
/* The score: instruments, cues and the clock that plays them. Built from Wren's five bells. */
const CUE: Record<string, number> = {
  chase: 1,
  credits: 0.76,
  deep: 0.82,
  dread: 0.64,
  drive: 0.85,
  final: 0.62,
  hope: 1.08,
  invest: 1.35,
  sad: 0.82,
  title: 0.64,
  town: 0.76,
  waltz: 0.78,
  wonder: 0.66,
};
export class Score extends Sound {
  celesta(g: Node_, t: number, m: number, v: number, d = 2.2) {
    const f = hz(m);
    this.osc(g, t, f, d, v * 0.5, { a: 0.003 });
    this.osc(g, t, f * 2, d * 0.6, v * 0.22);
    this.osc(g, t, f * 4.01, d * 0.22, v * 0.12);
    this.osc(g, t, f * 1.002, d, v * 0.3);
    this.nz(g, t, 0.02, v * 0.1, { f: 3500, q: 1 });
  }
  felt(g: Node_, t: number, m: number, v: number, d = 2.6) {
    const f = hz(m);
    for (const [k, a, e] of [
      [1, 1, 1],
      [2, 0.42, 0.7],
      [3, 0.16, 0.45],
      [4, 0.09, 0.3],
      [5.02, 0.04, 0.2],
    ])
      this.osc(g, t, f * k * (1 + 0.0003 * k * k), d * e, v * a * 0.4, { a: 0.012 });
    this.nz(g, t, 0.05, v * 0.12, { k: 'pink', ty: 'lowpass', f: 700 });
  }
  reed(g: Node_, t: number, m: number, v: number, d: number) {
    const c = this.c!,
      f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = Math.min(2600, hz(m) * 4);
    f.Q.value = 0.4;
    f.connect(g);
    for (const k of [-5, 5]) this.osc(f, t, hz(m), d, v * 0.12, { w: 'sawtooth', a: Math.min(0.5, d * 0.25), hold: true, det: k, vib: 4, vf: 4.6 });
    this.osc(f, t, hz(m), d, v * 0.12, { w: 'square', a: Math.min(0.5, d * 0.25), hold: true });
  }
  choir(g: Node_, t: number, m: number, v: number, d: number) {
    const c = this.c!,
      mix = c.createGain();
    mix.gain.value = 1;
    for (const [f, q, a] of [
      [620, 5, 1],
      [1080, 7, 0.55],
      [2600, 9, 0.14],
    ]) {
      const b = c.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = f;
      b.Q.value = q;
      const bg = c.createGain();
      bg.gain.value = a;
      mix.connect(b);
      b.connect(bg);
      bg.connect(g);
    }
    for (const k of [-9, 0, 8]) this.osc(mix, t, hz(m), d, v * 0.3, { w: 'sawtooth', a: d * 0.32, hold: true, det: k, vib: 14, vf: 4.8 + k * 0.03 });
  }
  bow(g: Node_, t: number, m: number, v: number, d: number, to?: number) {
    const c = this.c!,
      f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    f.connect(g);
    for (const k of [-6, 6]) this.osc(f, t, hz(m), d, v * 0.2, { w: 'sawtooth', a: d * 0.3, hold: true, det: k, to: to ? hz(to) : undefined });
  }
  bassN(g: Node_, t: number, m: number, v: number, d: number) {
    this.osc(g, t, hz(m), d, v * 0.7, { a: 0.02 });
    this.osc(g, t, hz(m) * 2, d * 0.5, v * 0.14, { w: 'triangle' });
  }
  drum(g: Node_, t: number, f: number, v: number) {
    this.osc(g, t, f, 0.34, v, { to: f * 0.45 });
    this.nz(g, t, 0.05, v * 0.35, { f: f * 7, q: 0.6 });
  }
  protected CUES: Record<string, { b: number; v?: number; rev?: number; f: (i: number, t: number, g: GainNode, b: number) => void }> = {
    // i counts beats; b = seconds per beat
    title: {
      b: 0.78,
      f: (i, t, g, b) => {
        const bar = Math.floor(i / 3) % 8,
          q = i % 3,
          ch = [
            [45, 57, 60, 64],
            [41, 57, 60, 65],
            [48, 55, 60, 64],
            [40, 56, 59, 62],
            [45, 57, 60, 64],
            [38, 57, 62, 65],
            [40, 56, 59, 64],
            [45, 57, 60, 64],
          ][bar];
        if (!q) {
          this.bassN(g, t, ch[0], 0.32, b * 3);
          ch.slice(1).forEach((m) => this.reed(g, t, m, 0.3, b * 3.1));
        } else if (bar % 2 || q === 2) this.felt(g, t, ch[q] + 12, 0.1, 1.8);
        const M: Record<number, [number, number]> = {
          0: [0, 69],
          2: [1, 76],
          3: [2, 74],
          5: [3, 71],
          6: [4, 72],
          12: [0, 69],
          14: [1, 76],
          15: [2, 77],
          17: [3, 74],
          18: [4, 76],
          21: [4, 72],
        };
        const n = M[i % 24];
        if (n) this.celesta(g, t, n[1] + 12, 0.3, 3);
      },
    },
    town: {
      b: 0.5,
      f: (i, t, g, b) => {
        const bar = Math.floor(i / 3) % 8,
          q = i % 3,
          ch = [
            [48, 64, 67],
            [45, 60, 64],
            [41, 60, 65],
            [43, 59, 62],
            [48, 64, 67],
            [40, 59, 64],
            [41, 60, 69],
            [43, 59, 65],
          ][bar];
        if (!q) this.bassN(g, t, ch[0], 0.4, b * 2.4);
        else {
          this.felt(g, t, ch[1], 0.14, 0.9);
          this.felt(g, t, ch[2], 0.12, 0.9);
        }
        const M = [72, 0, 79, 77, 0, 74, 76, 0, 0, 0, 72, 74, 76, 0, 71, 72, 0, 69, 67, 0, 0, 0, 0, 0];
        const n = M[i % 24];
        if (n && Math.floor(i / 24) % 2 === 0) this.celesta(g, t, n, 0.2, 1.4);
        else if (n && i % 24 < 12) this.reed(g, t, n - 12, 0.22, b * 1.6);
      },
    },
    wonder: {
      b: 0.95,
      rev: 0.7,
      f: (i, t, g, b) => {
        const ch = [
          [45, 60, 64, 71],
          [41, 60, 64, 69],
          [50, 57, 65, 69],
          [40, 59, 64, 68],
        ][Math.floor(i / 4) % 4];
        if (i % 4 === 0) {
          ch.slice(1).forEach((m) => this.choir(g, t, m, 0.16, b * 4.6));
          this.bassN(g, t, ch[0], 0.24, b * 4);
        }
        if (i % 16 < 5 || (i % 16 > 7 && i % 16 < 13)) this.celesta(g, t + (i % 2) * b * 0.33, BELLS[(i % 8) % 5] + (i % 16 > 7 ? 12 : 0), 0.2, 3.4);
      },
    },
    sad: {
      b: 0.92,
      rev: 0.4,
      f: (i, t, g, b) => {
        const bar = Math.floor(i / 3) % 8,
          q = i % 3,
          ch = [
            [45, 57, 64],
            [41, 57, 60],
            [38, 57, 65],
            [40, 56, 59],
            [45, 57, 64],
            [43, 59, 62],
            [41, 57, 60],
            [40, 56, 64],
          ][bar];
        this.felt(g, t, ch[q] + (q ? 0 : 0), q ? 0.16 : 0.26, 3);
        const M: any = { 0: 69, 2: 76, 3: 74, 5: 71, 6: 72, 12: 69, 14: 77, 15: 76, 17: 74, 18: 71, 21: 68 };
        const n = M[i % 24];
        if (n) this.felt(g, t + 0.012, n, 0.3, 3.4);
        if (i % 24 === 9) this.reed(g, t, 60, 0.2, b * 5);
      },
    },
    hope: {
      b: 0.66,
      rev: 0.4,
      f: (i, t, g, b) => {
        const bar = Math.floor(i / 3) % 8,
          q = i % 3,
          lv = clamp(i / 48, 0.35, 1),
          ch = [
            [45, 57, 61, 64],
            [38, 57, 62, 66],
            [42, 57, 61, 66],
            [40, 56, 59, 64],
            [45, 57, 64, 69],
            [38, 57, 62, 69],
            [40, 59, 64, 68],
            [45, 57, 61, 64],
          ][bar];
        if (!q) {
          this.bassN(g, t, ch[0], 0.42 * lv, b * 3);
          ch.slice(1).forEach((m) => this.reed(g, t, m, 0.34 * lv, b * 3.1));
          if (i > 23) this.choir(g, t, ch[3], 0.14 * lv, b * 3.4);
        } else this.felt(g, t, ch[q + 1] + 12, 0.13, 1.4);
        const M: any = { 0: 69, 2: 76, 3: 74, 5: 71, 6: 73, 12: 69, 14: 76, 15: 78, 17: 76, 18: 73, 20: 71, 21: 69 };
        const n = M[i % 24];
        if (n) {
          this.celesta(g, t, n + 12, 0.3 * lv, 2.6);
          if (i > 47) this.bow(g, t, n, 0.3, b * 2.4);
        }
      },
    },
    final: {
      b: 0.6,
      rev: 0.6,
      f: (i, t, g, b) => {
        const bar = Math.floor(i / 3) % 8,
          q = i % 3,
          ch = [
            [33, 57, 61, 64],
            [38, 57, 62, 66],
            [30, 57, 61, 66],
            [40, 56, 59, 64],
            [33, 61, 64, 69],
            [38, 62, 66, 69],
            [40, 59, 64, 68],
            [33, 57, 61, 69],
          ][bar];
        if (!q) {
          this.bassN(g, t, ch[0] + 12, 0.5, b * 3);
          ch.slice(1).forEach((m) => {
            this.reed(g, t, m, 0.36, b * 3.1);
            this.choir(g, t, m + 12, 0.08, b * 3.5);
          });
          this.drum(g, t, 62, 0.34);
        } else this.drum(g, t, 90, 0.12);
        this.felt(g, t, ch[q + 1] + 12, 0.16, 1.4);
        const M: any = { 0: 69, 2: 76, 3: 74, 5: 71, 6: 73, 12: 69, 14: 76, 15: 78, 17: 76, 18: 73, 20: 71, 21: 69 };
        const n = M[i % 24];
        if (n) {
          this.bellAt(g, t, hz(n), 0.16, 4);
          this.bow(g, t, n, 0.42, b * 2.6);
        }
      },
    },
    invest: {
      b: 0.46,
      f: (i, t, g) => {
        const s = i % 24;
        if (s % 6 === 0) this.bassN(g, t, [40, 40, 43, 38][Math.floor(i / 24) % 4], 0.36, 1);
        if ([3, 4, 9, 15, 16, 21].includes(s)) this.felt(g, t, [64, 67, 71, 62, 66, 69][[3, 4, 9, 15, 16, 21].indexOf(s)], 0.12, 0.6);
        this.nz(g, t, 0.02, s % 3 ? 0.03 : 0.07, { f: s % 2 ? 2500 : 1900, q: 5 });
        if (s === 0 && Math.floor(i / 24) % 2) this.reed(g, t, 59, 0.24, 4);
        if (s === 12 && Math.floor(i / 24) % 4 === 3) this.celesta(g, t, 83, 0.14, 2);
      },
    },
    dread: {
      b: 1.1,
      rev: 0.7,
      f: (i, t, g, b) => {
        if (i % 4 === 0) {
          this.osc(g, t, hz(33), b * 4.6, 0.36, { a: 1, hold: true });
          this.bow(g, t, 45, 0.22, b * 4.4, i % 8 ? 46 : 45);
        }
        if (i % 8 === 2) this.bow(g, t, 63, 0.14, b * 5, 64);
        if (i % 8 === 5) this.felt(g, t, [33, 34][Math.floor(i / 8) % 2], 0.4, 4);
        if (i % 12 === 7) this.choir(g, t, 58, 0.1, b * 4);
        if (i % 16 === 11) this.celesta(g, t, 84, 0.1, 4);
        if (this.tension > 0.3 && i % 2 === 0) this.drum(g, t, 46, 0.4 * this.tension);
        if (this.tension > 0.6) this.drum(g, t + b / 2, 46, 0.3 * this.tension);
      },
    },
    deep: {
      b: 1.25,
      rev: 1,
      f: (i, t, g, b) => {
        if (i % 4 === 0) {
          const r = [45, 41, 43, 40][Math.floor(i / 4) % 4];
          this.osc(g, t, hz(r - 12), b * 4.8, 0.32, { a: 1.2, hold: true });
          this.choir(g, t, r + 12, 0.13, b * 5);
          this.choir(g, t + 0.3, r + 19, 0.1, b * 4.8);
        }
        const s = i % 20;
        if (s < 5) this.celesta(g, t + 0.1 * Math.sin(i * 7), BELLS[s] - (Math.floor(i / 20) % 2) * 12, 0.14, 5);
        if (this.tension > 0.3) {
          this.drum(g, t, 44, 0.45 * this.tension);
          if (this.tension > 0.6) this.drum(g, t + b / 2, 44, 0.35 * this.tension);
        }
      },
    },
    chase: {
      b: 0.19,
      f: (i, t, g, b) => {
        const s = i % 12,
          bar = Math.floor(i / 12),
          rt = [33, 33, 34, 31][Math.floor(bar / 2) % 4];
        if ([0, 3, 6, 8, 10].includes(s)) this.drum(g, t, s === 0 ? 58 : 82, s === 0 ? 0.75 : 0.4);
        if (s % 2 === 0) this.bow(g, t, rt + 12 + (s === 10 ? 1 : 0), 0.5, b * 1.7);
        if (s === 0) {
          this.bassN(g, t, rt, 0.6, b * 6);
          if (bar % 2) for (const m of [57, 58, 63]) this.bow(g, t, m, 0.3, b * 10, m + 1);
        }
        this.nz(g, t, 0.03, s % 3 ? 0.05 : 0.12, { ty: 'highpass', f: 5200 });
        if (bar % 4 === 3 && s === 6) for (const m of [70, 71, 76]) this.choir(g, t, m, 0.14, b * 6);
        if (s === 6 && bar % 2) this.felt(g, t, rt + 24, 0.3, 0.8);
      },
    },
    drive: {
      b: 0.85,
      rev: 0.6,
      f: (i, t, g, b) => {
        if (i % 8 === 0) {
          this.osc(g, t, hz(i % 16 ? 34 : 33), b * 8, 0.34, { a: 1, hold: true });
          this.reed(g, t, 57, 0.14, b * 7);
        }
        const M: any = { 0: 57, 3: 64, 4: 62, 7: 59, 8: 60 };
        const n = M[i % 16];
        if (n) for (let k = 0; k < 5; k++) this.osc(g, t + k * 0.09, hz(n), 1.6, 0.075 * (1 - k * 0.15), { w: 'triangle' });
      },
    },
    waltz: {
      b: 0.4,
      f: (i, t, g, b) => {
        const bar = Math.floor(i / 3) % 8,
          q = i % 3,
          ch = [
            [45, 60, 64],
            [45, 60, 64],
            [38, 62, 65],
            [40, 59, 62],
            [45, 60, 64],
            [41, 60, 65],
            [40, 56, 62],
            [45, 60, 64],
          ][bar];
        if (!q) this.bassN(g, t, ch[0], 0.3, b * 1.5);
        else for (const m of ch.slice(1)) this.reed(g, t, m, 0.26, b * 0.6);
        const M = [69, 0, 76, 74, 0, 71, 72, 0, 0, 72, 71, 69, 69, 0, 77, 76, 0, 74, 71, 0, 68, 69, 0, 0];
        const n = M[i % 24];
        if (n) this.reed(g, t, n, 0.5, b * 1.6);
      },
    },
    credits: { b: 0.7, rev: 0.4, f: (i, t, g, b) => this.CUES.hope.f(i + 24, t, g, b) },
  };
  override music(n: string | null, fade = 1.6) {
    if (!this.c) {
      this.want.music = n || undefined;
      return;
    }
    if (this.cue?.n === n) return;
    const c = this.c,
      t = c.currentTime;
    if (this.cue) {
      const g = this.cue.g;
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0, t, fade * 0.35);
      setTimeout(() => g.disconnect(), fade * 2600);
      this.cue = null;
    }
    const q = n && this.CUES[n];
    if (!q) return;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(CUE[n!] ?? 0.85, t, fade * 0.3);
    const dl = c.createDelay(0.1),
      l = c.createOscillator(),
      lg = c.createGain();
    dl.delayTime.value = 0.012;
    l.frequency.value = 0.55;
    lg.gain.value = 0.0011;
    l.connect(lg);
    lg.connect(dl.delayTime);
    l.start();
    g.connect(dl);
    dl.connect(this.bus.music);
    const s = c.createGain();
    s.gain.value = q.rev ?? 0.28;
    dl.connect(s);
    s.connect(this.bus.musicRev);
    this.cue = { n: n!, g, next: t + 0.15, i: 0, f: q.f, b: q.b };
  }
  private playing: { s: Song; g: GainNode; next: number; i: number; again: boolean; end?: () => void }[] = [];
  /**
   * Play a song that people in the story can hear too. `p`: it comes from there (a jukebox, a car); without it, it is in your ears.
   * `small`: through a little speaker. `from`: start at that beat. `again`: round and round. Several can play at once
   */
  song(id: string, o: { p?: THREE.Vector3; v?: number; small?: boolean; from?: number; again?: boolean; ref?: number; end?: () => void } = {}): Loop {
    const c = this.c,
      s = SONGS[id];
    if (!s) throw new Error('no song ' + id);
    if (!c) return this.loop('');
    const d = this.node({ p: o.p, v: o.v ?? 0.8, bus: 'music', ref: o.ref }) as GainNode,
      g = c.createGain();
    if (o.small) {
      const hp = c.createBiquadFilter(),
        lp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 320;
      lp.type = 'lowpass';
      lp.frequency.value = 3400;
      g.connect(hp);
      hp.connect(lp);
      lp.connect(d);
    } else g.connect(d);
    const it = { s, g, next: c.currentTime + 0.1, i: o.from ?? 0, again: !!o.again, end: o.end };
    this.playing.push(it);
    const L: Loop = {
      g: d,
      vol: (v, k = 0.25) => {
        d.gain.setTargetAtTime(v, c.currentTime, k);
        return L;
      },
      rate: () => L,
      at: () => L,
      stop: (k = 0.4) => {
        this.playing = this.playing.filter((x) => x !== it);
        d.gain.setTargetAtTime(0, c.currentTime, k);
        setTimeout(() => d.disconnect(), k * 7000);
      },
    };
    return L;
  }
  protected override seq() {
    const c = this.c!,
      q = this.cue;
    if (c.state !== 'running') return;
    for (const p of [...this.playing]) {
      if (p.next < c.currentTime - 0.5) p.next = c.currentTime + 0.05;
      while (p.next < c.currentTime + 0.22) {
        if (p.i >= p.s.beats) {
          if (!p.again) {
            this.playing = this.playing.filter((x) => x !== p);
            p.end?.();
            break;
          }
          p.i = 0;
        }
        p.s.f(this, p.i, p.next, p.g, p.s.b);
        p.i++;
        p.next += p.s.b;
      }
    }
    if (!q) return;
    if (q.next < c.currentTime - 0.5) q.next = c.currentTime + 0.05;
    while (q.next < c.currentTime + 0.22) {
      q.f(q.i, q.next, q.g, q.b);
      q.i++;
      q.next += q.b;
    }
  }
}
