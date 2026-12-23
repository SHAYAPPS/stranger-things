// Everything on the glass that somebody says: subtitles, answers, the radio, words that hang in the air, words for sounds, and what has been said.
// The scenes never call this file. They use `s.say`, `pick`, `channel` and `ui.heard`, and those lead here.
import * as THREE from 'three';
import './talk.css';
import { E, settings } from '../core/engine';
import { A } from '../core/audio';
import type { Act } from '../core/input';
import { clamp, isTouch } from '../core/util';
import { h, fmt, plain } from './dom';
import type { Menu, ui as UI } from './ui';
/** a small loudspeaker: this voice comes out of a radio */
const SPEAKER =
    '<svg class="spk" viewBox="0 0 20 16" aria-hidden="true"><path d="M2 5.5h3.4L10 1.6v12.8L5.4 10.5H2z"/><path d="M13 5c1.3 1.7 1.3 4.3 0 6M15.8 2.8c2.6 3 2.6 7.4 0 10.4"/></svg>',
  AERIAL =
    '<svg class="set" viewBox="0 0 18 30" aria-hidden="true"><path d="M5 11V1.5"/><rect x="2" y="11" width="13" height="17.5" rx="2.5"/><path d="M5.5 15.5h6M5.5 18.5h6M5.5 21.5h6"/></svg>';
/** what they call each other on channel 14 (docs/SEASON.md) */
const HANDLE: Record<string, string> = { June: 'Needle', Dez: 'Statistics', Toby: 'Frog Nine' };
/** a longer line is shown in two halves, each on at most two lines */
const LONG = 88;
interface Said {
  n: string;
  c: string;
  t: string;
  radio: boolean;
}
export interface SubO {
  /** seconds it will stand there: a long line is turned over in the middle of them */
  dur?: number;
  /** who that is, for somebody who has just met them: "from the diner" */
  who?: string;
  radio?: boolean;
}
/** break a long line where somebody would breathe: at the end of a sentence, or at least at a comma, and in parts of about the same length */
export function halves(t: string): string[] {
  const n = plain(t).length;
  if (n <= LONG) return [t];
  /* every place where it can be cut, and how much of a pity that is. Never in the middle of a stressed part */
  const cuts = [...t.matchAll(/([.!?…]+['"’”)*]?|[,;:]|\s[-–—])?\s+/g)]
      .map((m) => ({ at: m.index + (m[1]?.length || 0), bad: /[.!?…]/.test(m[1] || '') ? 0 : m[1] ? 8 : 26 }))
      .filter((c) => c.at > 0 && !((t.slice(0, c.at).match(/\*/g)?.length || 0) % 2)),
    len = (a: number, b: number) => plain(t.slice(a, b).trim()).length;
  let out = [t],
    score = 1e9;
  const go = (from: number, left: number, all: number, sum: number, at: number[]) => {
    const part = (l: number) => Math.max(0, l - LONG + 4) * 4 + Math.abs(l - n / all) * 0.3;
    if (sum >= score) return;
    if (left === 1) {
      const q = sum + part(len(from, t.length));
      if (q < score) {
        score = q;
        out = [...at, t.length].map((e, i) => t.slice(at[i - 1] || 0, e).trim());
      }
      return;
    }
    for (const c of cuts) if (c.at > from + 8) go(c.at, left - 1, all, sum + c.bad + part(len(from, c.at)), [...at, c.at]);
  };
  for (let k = Math.ceil(n / LONG); k < Math.ceil(n / LONG) + 2; k++) go(0, k, k, k * 6, []);
  return out;
}

export class Talk {
  sub = h('div', { class: 'sub', role: 'status', 'aria-live': 'polite' });
  pick = h('div', { class: 'pick', role: 'group', 'aria-label': 'Your answer' });
  walk = h('div', { class: 'walk' });
  caps = h('div', { class: 'caps' });
  /** the last sixty lines, newest at the end */
  private log: Said[] = [];
  constructor(private ui: typeof UI) {}

  // ---- subtitles
  private pages: [at: number, html: string][] = [];
  private t = 0;
  /** where the words begin on the glass, from the top, or 0: a prompt keeps above it */
  top = 0;
  say(name: string, color: string, text: string, o: SubO = {}) {
    const last = this.log[this.log.length - 1],
      l = halves(text),
      all = plain(text).length;
    if (last?.t !== text || last.n !== name) this.log.push({ n: name, c: color, t: text, radio: !!o.radio });
    if (this.log.length > 60) this.log.shift();
    const who = o.who?.replace(/^[,\s]+/, ''),
      head = name
        ? `<b style="color:${color}">${o.radio ? SPEAKER : ''}${name}</b>${who ? `<small>${who}</small>` : ''}`
        : o.radio
          ? `<b style="color:${color}">${SPEAKER}</b>`
          : '';
    let done = 0;
    this.pages = l.map((p) => {
      const at = (done / all) * (o.dur || 0);
      done += plain(p).length + 1;
      return [at, `<span>${head}${fmt(p)}</span>`];
    });
    this.t = 0;
    this.turn();
    this.sub.classList.add('v');
  }
  private turn() {
    this.sub.innerHTML = this.pages.shift()![1];
    this.top = this.sub.getBoundingClientRect().top;
  }
  off() {
    this.sub.classList.remove('v');
    this.pages = [];
    this.top = 0;
  }
  /** "What did they say?" from the pause menu */
  menu(): Menu {
    const l = h(
      'div',
      { class: 'lines', tabindex: 0, 'data-scroll': 1, 'aria-label': 'What was said, the newest at the bottom' },
      ...(this.log.length
        ? this.log.map((q) =>
            h('p', {}, h('b', { style: `color:${q.c}`, html: (q.radio ? SPEAKER : '') + (q.n || '') }), h('span', { html: fmt(q.t) })),
          )
        : [h('p', { class: 'none' }, 'Nothing yet. It is a quiet town.')]),
    );
    requestAnimationFrame(() => (l.scrollTop = 1e9));
    return {
      el: h(
        'div',
        { class: 'panel' },
        h(
          'div',
          { class: 'set said' },
          h('h2', {}, 'What did they say?'),
          l,
          h(
            'div',
            { class: 'list foot' },
            this.ui.btn('Done', () => this.ui.back(), { 'data-first': true }),
          ),
        ),
      ),
    };
  }
  /** another tape is in the machine: nobody else's lines */
  forget() {
    this.log = [];
  }

  // ---- answers
  /** answers with this number; the test player uses it */
  chosen: ((i: number) => void) | null = null;
  private n = 0;
  private roll = 0;
  /** offer a few answers. Nothing hurries: no answer has a clock. null takes them away */
  choose(opts: string[] | null, ask = ''): Promise<number> {
    const d = this.pick;
    d.innerHTML = '';
    this.chosen = null;
    d.classList.toggle('v', !!opts);
    d.classList.toggle('on', !!opts);
    this.ui.root.classList.toggle('asked', !!opts);
    if (!opts) return Promise.resolve(-1);
    this.n = this.roll = 0;
    d.classList.toggle('many', opts.length > 2);
    if (ask) d.append(h('p', { html: fmt(ask) }));
    return new Promise((res) => {
      this.chosen = (i) => {
        this.choose(null);
        res(i);
      };
      opts.forEach((o, i) =>
        d.append(
          h(
            'button',
            { type: 'button', onclick: () => this.chosen?.(i), onpointerenter: () => this.at(i) },
            h('kbd', {}, String(i + 1)),
            h('span', { html: fmt(o) }),
          ),
        ),
      );
      this.at(0);
      /* the click that was meant for the last line is not an answer to this */
      E.input.hit.clear();
    });
  }
  private at(i: number) {
    const b = [...this.pick.querySelectorAll('button')],
      n = (i + b.length) % b.length;
    if (n !== this.n) this.ui.snd('ui');
    this.n = n;
    b.forEach((x, k) => x.classList.toggle('at', k === n));
  }
  /** true while the answers have the keys */
  private answer(): boolean {
    if (!this.chosen) return false;
    const i = E.input,
      n = this.pick.querySelectorAll('button').length;
    if (i.hit.has('up') || i.hit.has('left')) this.at(this.n - 1);
    if (i.hit.has('down') || i.hit.has('right')) this.at(this.n + 1);
    /* the mouse stays where it belongs: while it is ours, moving it moves the light, sixty pixels a line, and a click takes the answer */
    if (i.locked || i.dev === 'pad') {
      this.roll += i.ly / (0.0023 * (i.sens || 1));
      while (Math.abs(this.roll) > 60) {
        const s = Math.sign(this.roll);
        this.roll -= s * 60;
        this.at(clamp(this.n + s, 0, n - 1));
      }
    }
    i.lx = i.ly = 0;
    let at = i.hit.has('use') ? this.n : -1;
    (['n1', 'n2', 'n3', 'n4'] as Act[]).forEach((a, k) => {
      if (i.hit.has(a) && k < n) at = k;
    });
    if (at >= 0) this.chosen(at);
    if (i.hit.has('pause')) return false;
    i.hit.clear();
    return true;
  }

  // ---- the radio
  /** somebody is on the other end */
  onAir = false;
  private who = '';
  private dev = '';
  private glow = 0;
  private rest = 0;
  /** who is on the walkie-talkie; null when it is off. On a phone the button for it carries the name (touch.ts) */
  walkie(name: string | null) {
    this.onAir = !!name;
    const other = name && name !== this.who;
    this.who = name || '';
    if (other) {
      this.rest = 0;
      this.news();
    }
    this.dev = (E.input as any).refused + E.input.dev + E.input.label('talk');
    const c = name && HANDLE[name];
    this.walk.innerHTML = name ? `${AERIAL}${this.ui.keycap('talk')}<span>${c || name}${c ? `<small>${name}</small>` : ''}</span>` : '';
    this.walk.classList.toggle('v', !!name);
  }
  get handle() {
    return HANDLE[this.who] || this.who;
  }
  /** they have something new to say: the plate lights up for three seconds and crackles, but not every other minute */
  news() {
    if (!this.onAir || this.rest > 0) return;
    this.rest = 40;
    this.glow = 3;
    A.sfx('radio', { v: 0.25 });
  }
  get lit() {
    return this.glow > 0;
  }

  // ---- words that hang in the air where they were said
  private air: { el: HTMLElement; at: THREE.Vector3 | (() => THREE.Vector3); n: number; t: number }[] = [];
  private v = new THREE.Vector3();
  heard(text: string, at: THREE.Vector3 | (() => THREE.Vector3), o: { dur?: number; hand?: boolean } = {}) {
    const a = {
      el: h('div', { class: 'heard' + (o.hand ? ' hand' : ''), html: fmt(text) }),
      at,
      n: 0,
      t: o.dur ?? clamp(0.9 + text.length * 0.05, 1.5, 5) * settings.stay,
    };
    a.el.style.opacity = '0';
    this.ui.root.append(a.el);
    this.air.push(a);
    return () => {
      a.t = Math.min(a.t, a.n + 0.4);
    };
  }
  private hang(dt: number) {
    for (const a of this.air) {
      const p = typeof a.at === 'function' ? a.at() : a.at,
        k = clamp(6 / p.distanceTo(E.cam.position), 0.76, 1.08),
        v = this.v.copy(p).project(E.cam),
        out = v.z > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02;
      a.n += dt;
      a.el.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(3)})`;
      a.el.style.opacity = out ? '0' : clamp(Math.min(a.n / 0.18, (a.t - a.n) / 0.4)).toFixed(2);
      if (a.n >= a.t) a.el.remove();
    }
    if (this.air.length) this.air = this.air.filter((a) => a.n < a.t);
  }

  // ---- words for sounds
  private shown: { el: HTMLElement; k: string; t: number; p?: THREE.Vector3; far?: number }[] = [];
  /**
   * `[a bell, a long way out]`: a sound that matters, for whoever cannot hear it. Only when the player has asked for it (`settings.captions`).
   * `p`: where it comes from. The words say "behind you" and "a long way out" by themselves, and an arrow at the edge shows the way
   */
  caption(text: string, p?: THREE.Vector3 | null) {
    if (!settings.captions || !text) return;
    const c = E.cam.position,
      d = p ? p.distanceTo(c) : 0,
      dir = this.v.set(0, 0, -1).applyQuaternion(E.cam.quaternion),
      back = !!p && !E.cine && d > 1.5 && (p.x - c.x) * dir.x + (p.z - c.z) * dir.z < -0.25 * d,
      words = text + (d > 38 ? ', a long way out' : back ? ', behind you' : ''),
      old = this.shown.find((q) => q.k === text);
    if (old) {
      old.t = 2.4;
      old.p = p?.clone();
      return;
    }
    const el = h('div', {}, h('i', { 'aria-hidden': 'true' }), h('span', {}, `[${words}]`));
    this.caps.append(el);
    this.shown.push({ el, k: text, t: 2.4 * settings.stay, p: p?.clone() });
    if (this.shown.length > 2) this.shown.shift()!.el.remove();
  }
  private arrows(dt: number) {
    for (const q of this.shown) {
      q.t -= dt;
      q.el.style.opacity = clamp(q.t / 0.3).toFixed(2);
      if (q.t <= 0) q.el.remove();
      const i = q.el.firstElementChild as HTMLElement;
      if (!q.p) {
        i.hidden = true;
        continue;
      }
      const v = this.v.copy(q.p).applyMatrix4(E.cam.matrixWorldInverse),
        a = Math.atan2(v.x, -v.z);
      /* in the picture it needs no arrow */
      i.hidden = Math.abs(a) < 0.45;
      i.style.transform = `rotate(${a.toFixed(2)}rad)`;
    }
    if (this.shown.length) this.shown = this.shown.filter((q) => q.t > 0);
  }

  // ---- every frame, while the game is not paused. True: the keys have been used up
  step(dt: number): boolean {
    this.t += dt;
    while (this.pages.length && this.t >= this.pages[0][0]) this.turn();
    this.hang(dt);
    this.arrows(dt);
    this.rest -= dt;
    this.glow -= dt;
    this.walk.classList.toggle('lit', this.glow > 0);
    if (this.onAir && this.dev !== (E.input as any).refused + E.input.dev + E.input.label('talk')) this.walkie(this.who);
    return this.answer();
  }
  clear() {
    this.choose(null);
    this.walkie(null);
    this.off();
    for (const a of this.air) a.el.remove();
    for (const a of this.shown) a.el.remove();
    this.air = [];
    this.shown = [];
  }
}

/** until the sound says for itself which of its noises have words (`A.captions`): those that tell a player something */
const WORDS: Record<string, string> = {
  bell: 'a bell',
  deepbell: 'a deep bell, under the water',
  handbell: 'the handbell',
  strike: 'a clock strikes',
  hum5: 'somebody hums five notes',
  chime: 'a chime',
  knock: 'a knock',
  ring: 'a telephone rings',
  radio: 'the radio crackles',
  bark: 'a bark',
  whine: 'a dog whines',
  growl: 'a dog growls',
  loon: 'a loon',
  thunder: 'thunder',
  horn: 'a horn',
  bikebell: 'a bicycle bell',
  noon: 'the noon siren',
  foghorn: 'a foghorn',
  door: 'a door opens',
  shut: 'a door shuts',
  slam: 'a door slams',
  creak: 'something creaks',
  glass: 'glass breaks',
  pop: 'a bulb dies',
  zap: 'a spark',
  splash: 'a splash',
  crash: 'a crash',
  trip: 'it runs into the cable',
  lampstep: 'a slow, heavy step',
  lampwake: 'the lamp hums louder',
  lamphunt: 'it has seen you',
  lampstun: 'it stands still',
  lamptap: 'something taps, and counts',
  lamplose: 'it has lost you',
  winch: 'a winch',
  whistle: 'somebody whistles five notes',
  shopbell: 'a shop bell',
  toaster: 'the toaster',
  ding: 'a small bell',
  cheer: 'people cheer',
  static: 'static',
};
export function listen(t: Talk) {
  const a = A as any;
  if (a.captions) {
    a.captions = (text: string, p?: THREE.Vector3) => t.caption(text, p);
    return;
  }
  const sfx = a.sfx.bind(a);
  a.sfx = (n: string, o: any = {}) => {
    if (settings.captions && WORDS[n] && (o.v ?? 1) > 0.12 && !E.paused) t.caption(WORDS[n], o.p);
    return sfx(n, o);
  };
}
/** fingers answer at the bottom edge, everybody else between the two who are talking */
export const fingers = () => isTouch() && E.input.dev === 'touch';
