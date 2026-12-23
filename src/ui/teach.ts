// First lessons. They wait until the thing has been done once, each on the kind of device the player has in their hands, and never come back.
// The first ones come by themselves (`watch`); a scene can ask for one with `ui.teach('duck')`, or for one of its own.
import './teach.css';
import { E, store } from '../core/engine';
import type { Act } from '../core/input';
import type { Dir } from '../story/director';
import { clamp } from '../core/util';
import { h, fmt } from './dom';
import type { ui as UI } from './ui';
/** a key or an action as in `ui.hint`, and what it does */
export type Row = [key: string, label: string];
type Test = (dt: number) => boolean;
interface Lesson {
  id: string;
  rows: Row[];
  done: Test;
  /** seconds it waits at most */
  max: number;
  t: number;
  end: (ok: boolean) => void;
  /** an offer, not a lesson: it comes at once, and a finger on it presses this */
  tap?: Act;
}
const I = () => E.input as any,
  P = () => E.player;
let turned = 0,
  walked = 0,
  ran = 0;
/** the usual lessons: what they say, and how to tell that somebody knows it */
const USUAL: Record<string, { rows: Row[]; done: Test }> = {
  look: { rows: [['Mouse', 'Look around']], done: () => turned > 0.7 },
  walk: { rows: [['W A S D', 'Walk']], done: () => walked > 1.5 },
  use: { rows: [['use', 'Use what is in front of you']], done: () => I().hit.has('use') },
  run: { rows: [['run', 'Run']], done: () => ran > 0.8 },
  moth: { rows: [['alt', 'Lost? Send a moth']], done: () => I().hit.has('alt') },
  duck: { rows: [['crouch', 'Keep low']], done: () => I().hit.has('crouch') },
  hide: { rows: [['use', 'Hide']], done: () => !!P().hidden },
  bell: { rows: [['act', 'Ring the bell']], done: () => I().hit.has('act') },
  light: { rows: [['light', 'Flashlight']], done: () => I().hit.has('light') },
  radio: { rows: [['talk', 'Answer the radio']], done: () => I().hit.has('talk') },
};
/** the rows scenes have always written, and the lesson each one is */
const SAME: Record<string, string> = {
  'W A S D Walk': 'walk',
  'Mouse Look': 'look',
  'run Run': 'run',
  'alt Lost? Send a moth': 'moth',
  'crouch Keep low': 'duck',
  'use Hide': 'hide',
  'act Ring the bell': 'bell',
  'light Flashlight': 'light',
};
const LEG = /^[WASD]( [WASD])*$/;
export class Teach {
  el = h('div', { class: 'lesson', role: 'status' });
  private q: Lesson[] = [];
  private cur: Lesson | null = null;
  private bye = 0;
  private hands = '';
  /** by device, then by lesson. Somebody who can do it with keys still has to find it on a pad */
  private known: Record<string, Record<string, 1>> = store.get('learned', { kb: {}, pad: {}, touch: {} } as any);
  constructor(private ui: typeof UI) {
    this.el.onclick = () => {
      const a = !this.bye && this.cur?.tap;
      if (!a) return;
      E.input.press(a);
      E.input.release(a);
    };
  }
  knows = (id: string) => !!this.known[E.input.dev]?.[id];
  private learn(id: string) {
    if (!id || this.knows(id)) return;
    (this.known[E.input.dev] ??= {})[id] = 1;
    store.set('learned', this.known);
  }
  /** forget everything: the lessons come again */
  forget() {
    for (const d in this.known) this.known[d] = {};
    store.set('learned', this.known);
  }
  /**
   * A lesson at the bottom of the picture that stays until `done` says yes. `id`: one of the usual ones, or a name of your own (it is only ever
   * shown once per device), or '' for something that is worth saying every time. True when it was learned, false when the scene went on without it
   */
  teach(id: string, rows: Row[] = USUAL[id]?.rows || [], done: Test = USUAL[id]?.done || (() => false), max = 1e9, tap?: Act): Promise<boolean> {
    if (id && this.knows(id)) return Promise.resolve(true);
    if (id && [this.cur, ...this.q].some((l) => l?.id === id)) return Promise.resolve(false);
    return new Promise((end) => {
      const l = { id, rows: rows.slice(0, 2), done, max, t: 0, end, tap };
      if (tap && !this.bye) {
        /* whatever stands there now can wait its turn */
        if (this.cur) this.q.unshift(this.cur);
        this.show(l);
      } else if (this.cur) this.q[tap ? 'unshift' : 'push'](l);
      else this.show(l);
    });
  }
  /**
   * What `ui.hint` does now. The usual rows become lessons that wait; keys for something of the scene's own ("Pedal", "Sniff")
   * are shown together, until they have been used
   */
  rows(l: Row[], t: number) {
    /* what a scene says about the easier way belongs to one place */
    if (l.some(([k, x]) => k === 'pause' && x.startsWith('Too hard'))) return void this.ui.tooHard();
    /* the first four things anybody has to know come one by one, when they are needed */
    if (l.some((r) => SAME[r.join(' ')] === 'walk')) return;
    const own: Row[] = [],
      legs = l.filter(([k]) => /^[WASD]$/.test(k));
    if (legs.length) {
      const of = (c: string) => legs.find(([k]) => k === c)?.[1].toLowerCase(),
        go = of('W') || 'go',
        s = [go, of('A') || of('D') ? 'steer' : '', of('S')].filter(Boolean).join(', ');
      own.push([legs.length > 1 ? 'W A S D' : 'W', s[0].toUpperCase() + s.slice(1)]);
    }
    for (const r of l) {
      if (legs.includes(r)) continue;
      const id = SAME[r.join(' ')];
      if (id) this.teach(id, undefined, undefined, Math.max(10, t * 2));
      else own.push(r);
    }
    for (let i = 0; i < own.length; i += 2) {
      const two = own.slice(i, i + 2),
        left = new Set(two.map(([k]) => k));
      let m = 0;
      this.teach(
        '',
        two,
        (dt) => {
          const n = I();
          if (Math.hypot(n.mx, n.my) > 0.3) m += dt;
          for (const k of [...left])
            if (LEG.test(k) ? m > 1.2 : k === 'Mouse' ? turned > 0.7 : k.split('+').some((c) => n.hit.has(c))) left.delete(k);
          return !left.size;
        },
        Math.max(8, t * 1.6),
      );
    }
  }
  private show(l: Lesson | null) {
    this.cur = l;
    this.bye = 0;
    this.el.classList.toggle('v', !!l);
    this.el.classList.toggle('tap', !!l?.tap);
    if (!l) return;
    this.hands = this.ui.prompts.hands;
    this.el.classList.remove('ok');
    this.el.innerHTML =
      l.rows
        .map(
          ([k, t]) =>
            `<span class="les"><span class="caps">${k
              .split('+')
              .map((c) => this.draw(c))
              .join('')}</span><b>${fmt(t)}</b></span>`,
        )
        .join('') + '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>';
  }
  /** a key, drawn as what the player really has: the letters as they lie on the keyboard, a stick, a phone with a thumb on it */
  private draw(k: string) {
    const dev = E.input.dev,
      leg = LEG.test(k),
      head = k === 'Mouse';
    if (dev === 'touch' && (leg || head || k === 'use' || k === 'run'))
      return `<svg class="hand ${leg || k === 'run' ? 'sl' : 'sr'} ${k === 'use' ? 'tap' : k === 'run' ? 'push' : ''}" viewBox="0 0 64 36" aria-hidden="true"><rect x="1" y="1" width="62" height="34" rx="6"/><circle class="o" cx="${leg || k === 'run' ? 17 : 45}" cy="19" r="9"/><circle class="t" cx="${leg || k === 'run' ? 17 : 45}" cy="19" r="5"/></svg>`;
    if (dev === 'pad' && (leg || head))
      return `<svg class="stk" data-s="${leg ? 'l' : 'r'}" viewBox="0 0 40 40" aria-hidden="true"><circle class="o" cx="20" cy="20" r="18"/><circle class="t" cx="20" cy="20" r="10"/><text x="20" y="24.4">${leg ? 'L' : 'R'}</text></svg>`;
    if (head)
      return `<svg class="mse" viewBox="0 0 48 40" aria-hidden="true"><rect x="13" y="3" width="22" height="34" rx="11"/><path d="M24 3v13M13 16h22"/><path class="ar" d="M8 15l-5 5 5 5M40 15l5 5-5 5"/></svg>`;
    if (k === 'W A S D') {
      const w = (I().word ? I().word(k) : k).split(' ');
      return `<span class="cross">${['W', 'A', 'S', 'D'].map((c, i) => `<kbd data-k="${c}">${w[i] || c}</kbd>`).join('')}</span>`;
    }
    return this.ui.keycap(k).replace('<kbd', `<kbd data-k="${k}"`);
  }
  /** the caps light up under the player's fingers, so that they see which one it is */
  private light() {
    const n = I();
    this.el.querySelectorAll<HTMLElement>('kbd[data-k]').forEach((e) => {
      const k = e.dataset.k!;
      e.classList.toggle('dn', k === 'W' ? n.my > 0.2 : k === 'S' ? n.my < -0.2 : k === 'A' ? n.mx < -0.2 : k === 'D' ? n.mx > 0.2 : n.down.has(k));
    });
    this.el.querySelectorAll<HTMLElement>('.stk').forEach((e) => {
      const l = e.dataset.s === 'l';
      e.style.setProperty('--x', (l ? n.mx : clamp(n.lx * 14, -1, 1)) * 7 + 'px');
      e.style.setProperty('--y', (l ? -n.my : clamp(n.ly * 14, -1, 1)) * 7 + 'px');
    });
  }
  /** called every frame while the game is in the player's hands: not in a menu, not in a cut */
  step(dt: number) {
    const l = this.cur;
    if (!l) return;
    if (this.bye > 0) {
      if ((this.bye -= dt) <= 0) this.show(this.q.shift() || null);
      return;
    }
    if (this.hands !== this.ui.prompts.hands) this.show(l);
    this.light();
    l.t += dt;
    if (l.t > 0.35 && l.done(dt)) {
      this.learn(l.id);
      this.el.classList.add('ok');
      this.ui.snd('check', { v: 0.35 });
      this.bye = 0.8;
      l.end(true);
    } else if (l.t > l.max) {
      this.bye = 0.01;
      l.end(false);
    }
  }
  private free = 0;
  private slow = 0;
  private near = 1e9;
  private lost = 0;
  private stuck = 0;
  private aim = '';
  private last = { x: 0, z: 0, d: null as Dir | null };
  /**
   * Watches what the player does and brings the first lessons at the right moment: look, walk, run on a long road, the moth when they
   * have not come any nearer for a while. Somebody who does it without being told never sees them
   */
  watch(dt: number, s: Dir | null) {
    const p = P(),
      n = I();
    if (!s?.w || s.fast || E.cine || s.modal || p.mode === 'none' || p.frozen) return void (this.free = 0);
    this.free += dt;
    if (this.last.d !== s) {
      this.last = { x: p.pos.x, z: p.pos.z, d: s };
      this.near = 1e9;
      this.lost = this.slow = this.stuck = turned = walked = ran = 0;
    }
    const step = Math.hypot(p.pos.x - this.last.x, p.pos.z - this.last.z);
    this.last.x = p.pos.x;
    this.last.z = p.pos.z;
    turned += Math.abs(n.lx) + Math.abs(n.ly);
    if (step < 1 && Math.hypot(n.mx, n.my) > 0.2) walked += step;
    if (n.down.has('run') && step > 2.6 * dt) ran += dt;
    /* whoever does it knows it */
    if (turned > 1.2) this.learn('look');
    if (walked > 3) this.learn('walk');
    if (ran > 1) this.learn('run');
    if (n.hit.has('crouch') && p.canCrouch) this.learn('duck');
    if (n.hit.has('alt')) this.learn('moth');
    if (n.hit.has('light') && p.canLight) this.learn('light');
    const w = s.want?.p,
      g = w ? (typeof w === 'function' ? (w as any)() : w) : null,
      d = g ? Math.hypot(g.x - p.pos.x, g.z - p.pos.z) : 0;
    if (this.aim !== s.goalText) {
      this.aim = s.goalText;
      this.near = 1e9;
      this.stuck = 0;
    }
    if (g && d < this.near - 1) {
      this.near = d;
      this.lost = this.stuck = 0;
    } else if (g && d > 4) this.lost += dt;
    /* nothing has happened for a while: the line that says what to do breathes once. The words of a friend and the moth come later (gameplay) */
    if (n.hit.has('use') || this.ui.speaking || this.ui.chosen) this.stuck = 0;
    else if (this.aim && (this.stuck += dt) > 25) {
      this.stuck = -35;
      this.ui.breathe();
    }
    if (this.cur || this.q.length || p.mode !== 'foot') return;
    if (this.free < 1.1) return;
    if (!this.knows('look')) this.teach('look');
    else if (!this.knows('walk')) this.teach('walk');
    else if (!this.knows('run') && !s.stealth && d > 22 && (this.slow += step > 0.4 * dt ? dt : 0) > 3) this.teach('run');
    else if (!this.knows('moth') && this.lost > 20) this.teach('moth');
  }
  /** takes away whatever is only worth saying now. The usual lessons stay */
  off() {
    this.q = this.q.filter((l) => l.id || void l.end(false));
    if (this.cur && !this.cur.id && !this.bye) {
      this.cur.end(false);
      this.show(this.q.shift() || null);
    }
  }
  /** the scene is over */
  clear() {
    for (const l of [this.cur, ...this.q]) l?.end(false);
    this.q = [];
    this.show(null);
  }
}
