// June's tape deck as a tool: play something she has recorded where you stand, or put the deck down and be somewhere else when it starts. docs/handbook/danger.md
import * as THREE from 'three';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { clamp, V } from '../core/util';
import type { Dir, P3 } from '../story/director';
import { prop } from '../actors/actor';
import { flag, setFlag } from './state';
import { COL, noise, ring, tool, type Kind } from './noise';
import './danger.css';
export interface Clip {
  id: string;
  /** on the label, in June's words: "Moose, being told no" */
  name: string;
  /** the effect it plays (A.sfx) */
  sfx: string;
  /** who it works on: 'men' go and look, 'lamp' is hurt by it (it is a bell), 'both' come to it (it is a voice), 'nobody' cares */
  on: 'men' | 'lamp' | 'both' | 'nobody';
  /** pitch (1), seconds between two times (1.15), loudness (1) */
  r?: number;
  every?: number;
  v?: number;
  /** something said on it: [who, words] */
  say?: [string, string];
}
/** everything that can be on a label. Add yours: CLIPS.kettle = { ... } */
export const CLIPS: Record<string, Clip> = {
  bark: { id: 'bark', name: 'Moose, being told no', sfx: 'bark', on: 'men', every: 0.8 },
  bell: { id: 'bell', name: 'Bell. Under the LAKE??', sfx: 'bell', on: 'lamp', r: 1, every: 1.9 },
  loon: { id: 'loon', name: 'Loon, one, showing off', sfx: 'loon', on: 'men', every: 2.4 },
  door: { id: 'door', name: 'Screen door, ours', sfx: 'screendoor', on: 'men', every: 1.6 },
  pole: { id: 'pole', name: 'Flagpole (a good one)', sfx: 'chain', on: 'men', every: 0.7 },
  toby: { id: 'toby', name: 'Toby NOT being quiet', sfx: '', on: 'both', every: 2.6, say: ['toby', 'Is it on? June. *June*. Is it on?'] },
};
const KIND: Record<Clip['on'], Kind> = { men: 'thing', lamp: 'bell', both: 'voice', nobody: 'thing' };
/** remember that somebody recorded this, so that it can be on the strip in a later scene */
export const taped = (id: string) => setFlag('tape.' + id);
/** what has been recorded so far, the latest things first, at most `max` */
export const tapes = (max = 4) =>
  Object.keys(CLIPS)
    .filter((id) => flag('tape.' + id))
    .reverse()
    .slice(0, max);
export interface DeckO {
  /** which one is in at the start */
  at?: string;
  /** how far it carries, in metres */
  reach?: number;
  /** false: no words about how it works */
  hint?: boolean;
  /** told what happens: played in the hand, put down, starts by itself, taken back */
  on?: (what: 'play' | 'down' | 'run' | 'take', clip: Clip, p: THREE.Vector3) => void;
}
const COUNT = 3,
  RUN = 5,
  LIE = 15;
export class Deck {
  /** in the bag, playing in the hand, on the ground counting, on the ground playing, on the ground and quiet */
  state: 'bag' | 'here' | 'count' | 'runs' | 'lies' = 'bag';
  i = 0;
  /** seconds in this state */
  t = 0;
  p = V();
  obj: THREE.Object3D | null = null;
  clips: Clip[];
  private el: HTMLElement;
  private next = 0;
  private idle = 0;
  private offs: (() => void)[] = [];
  private asks = new Set<(c: Clip, p: THREE.Vector3) => void>();
  constructor(
    private s: Dir,
    ids: string[],
    private o: DeckO = {},
  ) {
    this.clips = ids.map((id) => CLIPS[id]).filter(Boolean);
    this.i = Math.max(0, ids.indexOf(o.at || ''));
    const el = (t: string, text = '') => {
      const x = document.createElement(t);
      x.textContent = text;
      return x;
    };
    this.el = el('div');
    this.el.className = 'deck';
    this.clips.forEach((c, i) => {
      const b = el('button') as HTMLButtonElement;
      b.type = 'button';
      b.className = 'lb';
      b.append(el('i', String(i + 1)), el('span', c.name), el('b'));
      b.onpointerdown = (e) => {
        e.stopPropagation();
        this.pick(i);
      };
      this.el.append(b);
    });
    ui.root.append(this.el);
    this.offs.push(
      tool(s, { label: 'Tape', tap: () => (this.state === 'here' ? this.bag() : this.play()), hold: () => this.put() }),
      s.hook((dt) => this.tick(dt)),
    );
    if (o.hint !== false)
      ui.hint(
        [
          ['act', 'Play it here'],
          ['act', 'Hold: put it down and walk away'],
          ...((this.clips.length > 1 ? [[E.input.dev === 'touch' ? 'Tap' : E.input.dev === 'pad' ? '◀ ▶' : '1 2', 'Another tape']] : []) as [
            string,
            string,
          ][]),
        ],
        12,
      );
    /* nobody tells a tool that its scene is over */
    const end = () => {
      if (!s.dead) return;
      E.hooks = E.hooks.filter((h) => h !== end);
      this.off();
    };
    E.hooks.push(end);
    this.offs.push(() => (E.hooks = E.hooks.filter((h) => h !== end)));
    this.show();
  }
  get clip() {
    return this.clips[this.i];
  }
  /** choose a tape */
  pick(i: number) {
    if (i < 0 || i >= this.clips.length || i === this.i || this.state === 'count' || this.state === 'runs') return;
    this.bag();
    this.i = i;
    this.idle = 0;
    A.sfx('tape', { v: 0.3 });
    this.show();
  }
  /** play it here, in the hand */
  play() {
    if (this.state !== 'bag') return;
    const a = E.player.a;
    if (a && !a.held.L) a.hold('deck', 'L', 'deck');
    this.set('here');
    A.sfx('play', { v: 0.35 });
    this.o.on?.('play', this.clip, E.player.pos);
  }
  /** put it down in front of you; after three seconds it starts by itself */
  put() {
    if (this.state !== 'bag') return;
    const P = E.player,
      w = this.s.w,
      y = P.a?.yaw ?? P.yaw,
      q = V(P.pos.x + Math.sin(y) * 0.5, P.pos.y, P.pos.z + Math.cos(y) * 0.5);
    w.phys.resolve(q, 0.2, 0.5);
    q.y = w.phys.ground(q.x, q.z, P.pos.y + 0.3);
    P.a?.do('low');
    this.p.copy(q);
    this.obj = prop('deck');
    this.obj.position.set(q.x, q.y + 0.19, q.z);
    this.obj.rotation.y = y + 0.4;
    w.scene.add(this.obj);
    w.use('deck', V(q.x, q.y + 0.3, q.z), 'Take the deck', () => this.take(), { r: 1.35 });
    this.set('count');
    A.sfx('bagdown', { p: q, v: 0.4 });
    this.o.on?.('down', this.clip, q);
  }
  /** pick it up again */
  take() {
    if (!this.obj) return;
    E.player.a?.do('low');
    this.o.on?.('take', this.clip, this.p);
    this.bag();
  }
  /**
   * Wait until one of these tapes has been played, here or by itself. `near`: only within `r` metres of a place. `wrong` hears about the
   * other ones. The automated player does it by itself
   */
  played(ids: string | string[], o: { near?: P3; r?: number; goal?: string; wrong?: (c: Clip) => void } = {}): Promise<Clip> {
    const s = this.s,
      ok = [ids].flat(),
      q = o.near ? s.pt(o.near).clone() : null,
      r = o.r ?? 4;
    if (o.goal) s.goal(o.goal);
    return s.p<Clip>((res) => {
      const f = (c: Clip, p: THREE.Vector3) => {
        if (q && Math.hypot(q.x - p.x, q.z - p.z) > r) return;
        if (ok.includes(c.id)) res(c);
        else o.wrong?.(c);
      };
      this.asks.add(f);
      const w: any = {
        k: 'go',
        p: () => q || E.player.pos,
        r: r * 0.8,
        auto: () => {
          if (this.state === 'bag' && (!q || Math.hypot(q.x - E.player.pos.x, q.z - E.player.pos.z) < r * 0.8)) {
            this.i = Math.max(
              0,
              this.clips.findIndex((c) => ok.includes(c.id)),
            );
            this.play();
          }
        },
      };
      s.want = w;
      return () => {
        this.asks.delete(f);
        if (s.want === w) s.want = null;
      };
    });
  }
  off() {
    this.bag();
    for (const f of this.offs) f();
    this.offs = [];
    this.el.remove();
  }
  private set(st: Deck['state']) {
    this.state = st;
    this.t = this.next = this.idle = 0;
    this.show();
  }
  /** back in the bag */
  private bag() {
    if (this.state === 'bag') return;
    if (this.state === 'here') {
      A.sfx('stop', { v: 0.3 });
      const a = E.player.a;
      if (a?.held.L && a.an.carry === 'deck') {
        a.drop('L');
        a.an.carry = '';
      }
    }
    this.obj?.removeFromParent();
    this.obj = null;
    if (this.s.w && !this.s.dead) this.s.w.unuse('deck');
    this.set('bag');
  }
  /** once round the tape */
  private sound(p: THREE.Vector3) {
    const c = this.clip,
      s = this.s;
    if (c.sfx) A.sfx(c.sfx, { p: V(p.x, p.y + 0.4, p.z), v: 0.75 * (c.v ?? 1), r: c.r, tape: true } as any);
    if (c.say) s.bark(c.say[0], c.say[1], { radio: true, name: 'The tape', pri: 1 });
    if (c.on !== 'nobody') noise(s, p, this.o.reach ?? 12, KIND[c.on], { by: E.player.a || undefined, col: this.next ? '' : undefined, stun: 6 });
    if (this.next) ring(s.w, p, 1.1, COL[KIND[c.on]], { d: 0.35, op: 0.5 });
    for (const f of [...this.asks]) f(c, p);
  }
  private tick(dt: number) {
    const i = E.input;
    /* a failed try has cleared the level away under it */
    if (this.obj && !this.obj.parent) {
      this.obj = null;
      this.state = 'bag';
      this.show();
    }
    this.t += dt;
    this.idle += dt;
    this.el.classList.toggle('dim', this.idle > 9 && this.state === 'bag');
    if (!E.cine && !this.s.modal) {
      (['n1', 'n2', 'n3', 'n4'] as const).forEach((k, n) => i.hit.has(k) && this.pick(n));
      if (i.dev === 'pad') {
        const n = this.clips.length,
          d = (i.hit.has('right') ? 1 : 0) - (i.hit.has('left') ? 1 : 0);
        if (d) this.pick((this.i + d + n) % n);
      }
    }
    const bar = this.el.children[this.i]?.lastElementChild as HTMLElement | null,
      L = this.state === 'count' ? COUNT : RUN;
    if (bar && this.state !== 'bag') bar.style.width = (this.state === 'lies' ? 100 : clamp(this.t / L) * 100).toFixed(1) + '%';
    if (this.state === 'count') {
      if (Math.floor(this.t) !== Math.floor(this.t - dt)) A.sfx('tick', { p: this.p, v: 0.4 });
      if (this.t > COUNT) {
        this.set('runs');
        this.o.on?.('run', this.clip, this.p);
        A.sfx('play', { p: this.p, v: 0.4 });
      }
    }
    if (this.state === 'here' || this.state === 'runs') {
      const p = this.state === 'here' ? E.player.pos : this.p;
      if (this.t >= this.next) {
        this.sound(p);
        this.next += this.clip.every ?? 1.15;
      }
      if (this.state !== ('bag' as string) && this.t > RUN) {
        if (this.state === 'here') this.bag();
        else {
          A.sfx('stop', { p, v: 0.3 });
          this.set('lies');
        }
      }
    }
    if (this.state === 'lies' && this.t > LIE) this.bag();
  }
  private show() {
    [...this.el.children].forEach((b, n) => {
      b.classList.toggle('on', n === this.i);
      b.classList.toggle('count', n === this.i && this.state === 'count');
      b.classList.toggle('run', n === this.i && (this.state === 'here' || this.state === 'runs'));
      b.classList.toggle('out', n === this.i && !!this.obj);
      if (this.state === 'bag') (b.lastElementChild as HTMLElement).style.width = '0';
    });
  }
}
/**
 * Give the player the deck for the rest of the scene, with these tapes in the bag: `deck(s, ['bark', 'bell'])`.
 * The tool key plays the chosen one here for five seconds; held for a moment it puts the deck down, which counts to three, plays, and is
 * back in the bag by itself later on
 */
export function deck(s: Dir, clips: string[], o: DeckO = {}) {
  return new Deck(s, clips, o);
}
