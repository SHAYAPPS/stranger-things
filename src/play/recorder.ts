// June's recorder out in the world: headphones on, the microphone in her hand. What she points at comes near, the needle jumps with it, and after three
// seconds with the key held it is on tape, with its name on the label in her words. Nearly everything that makes a noise can be recorded: whatever a level or a
// scene has given a label with `w.sound(...)`. The one thing that leaves the tape empty is a street lamp without moths.
// What is heard through the headphones is src/core/sound/ears.ts, playing tapes to other people is src/play/deck.ts.
import * as THREE from 'three';
import type { Dir } from '../story/director';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { Rec } from '../story/mini';
import { ui } from '../ui/ui';
import { flag, setFlag } from './state';
/** a finished take: a name and its settings, never the sound itself. The same thing as in src/core/sound/ears.ts */
export interface Take {
  id: string;
  /** what June writes on the tape. Nothing: there is nothing on it */
  label: string;
  loop?: string;
  name?: string;
  every?: [number, number];
  pitch?: number;
  /** 0 to 1: how well she pointed, and how still she held it */
  clear: number;
  sec: number;
  /** the scene it was made in */
  at?: string;
}
type Noise = Omit<Take, 'clear' | 'sec' | 'at'> & { p: THREE.Vector3 };
interface Ears {
  aim: Noise | null;
  focus: number;
  needle: number;
}
/** everything she has recorded, the newest first */
export const takes = () => (flag('takes') as Take[]) || [];
/** the newest one of this thing, if there is one */
export const took = (id: string) => takes().find((t) => t.id === id);
/** play one, out of the deck at `p`, or in the headphones. `null` if there is nothing to hear it with */
export const playback = (t: Take, o: { p?: THREE.Vector3; v?: number; again?: boolean } = {}) => (A as any).playback?.(t, o) ?? null;
/** it can be heard, and it can not be recorded */
const EMPTY = (n: Noise) => n.id === 'wronglamp' || n.loop === 'lamp';
/** the same sounds on the strip of the deck, by the effect they are made of */
const CLIP: Record<string, string> = { bark: 'bark', loon: 'loon', screendoor: 'door', flagrope: 'pole' };
/** what she says when something is on tape for the first time. She does not say it every time */
const WORDS: Record<string, string> = {
  moth: 'You can hear them *land*.',
  streetlamp: 'They all hum the same note. Nearly.',
  fridge: "That's what our kitchen says when it thinks we're out.",
  clock: 'Everybody forgets there is a *tock*.',
  soda: 'It rattles when it wants a quarter.',
  flagrope: 'One rope, one pole. It never gets the rhythm right.',
  pier: 'It complains more than Dad does.',
  tv: "That's nothing. I've got forty hours of *nothing*.",
  awning: 'It sounds like somebody turning over in bed.',
  tube: 'My teeth can hear that.',
};
const FAR = new THREE.Vector3(0, -900, 0);
/** two noises in one place, a lamp and its moths: whoever has the one gets the other */
const next = (n: Noise | null): Noise | null =>
  (n &&
    took(n.id) &&
    ((E.world as any)?.sounds as (Noise & { on?: () => boolean })[])?.find(
      (x) => x.id !== n.id && !took(x.id) && x.p.distanceTo(n.p) < 0.5 && (!x.on || x.on()),
    )) ||
  n;
class Field extends Rec {
  lookOnly = false;
  private rest = 0;
  private best = 0;
  private on: Noise | null = null;
  declare protected ears: Ears;
  constructor(private done: (n: Noise, clear: number) => void) {
    super({ p: FAR, name: '', need: 3 });
    this.help =
      E.input.dev === 'touch'
        ? [['Drag', 'Point the mic. Keep a finger on the recorder to record']]
        : [
            ['use', 'Hold to record'],
            ['act', 'Headphones off'],
          ];
  }
  protected aim() {
    return this.ears.focus;
  }
  protected needle() {
    return 0.05 + 0.95 * this.ears.needle;
  }
  step(dt: number) {
    const q = this.ears.aim,
      n = this.rolling && this.on && q && q.p.distanceTo(this.on.p) < 0.5 ? this.on : next(q);
    if (this.rest > 0) {
      /* the label is written, and the key has to come up before the next one */
      this.rest = Math.max(this.rest - dt, E.input.down.has('use') || this.held ? 0.05 : 0);
      this.lvl *= Math.exp(-6 * dt);
      this.rolling = false;
      if (this.rest <= 0) this.k = this.best = 0;
      return;
    }
    if (n && n !== this.on && this.near > 0.3) {
      this.on = n;
      this.k = this.best = 0;
      this.o.dead = EMPTY(n);
      this.o.name = this.o.dead ? '' : n.label;
    }
    super.step(dt);
    if (this.rolling) this.best = Math.max(this.best, this.near);
  }
  /** it is on tape, and the headphones stay on */
  protected win() {
    this.rest = 1.7;
    if (this.on) this.done(this.on, this.best);
  }
}
export interface RecorderO {
  /** a take is finished. An empty one has no label */
  on?: (t: Take) => void;
  /** false: no words about how it works */
  hint?: boolean;
}
/**
 * June has her recorder with her for the rest of the scene: `const off = recorder(s)`. The tool key (R) puts the headphones on and takes them off; while they are
 * on she walks slowly and nothing else is offered. For free afternoons, and for anywhere with something to listen to
 */
export function recorder(s: Dir, o: RecorderO = {}): () => void {
  /* no headphones, no recorder */
  if (!(A as any).headphones) return () => {};
  const P = E.player,
    b = (ui as any).touchEls?.act as HTMLElement | undefined;
  let m: Field | null = null,
    was = { L: '', R: '', carry: '' as any };
  const got = (n: Noise, clear: number) => {
    const dead = EMPTY(n),
      t: Take = {
        id: n.id,
        label: dead ? '' : n.label,
        loop: dead ? undefined : n.loop,
        name: dead || n.loop ? undefined : (n.name ?? n.id),
        every: n.every,
        pitch: n.pitch,
        clear: +clear.toFixed(2),
        sec: 6,
        at: s.id,
      },
      first = !took(n.id);
    setFlag('takes', [t, ...takes().filter((x) => x.id !== t.id)].slice(0, 24));
    /* what the deck can play to somebody (CLIPS in src/play/deck.ts) is on its strip from now on */
    const c = CLIP[n.name ?? n.id];
    if (c) setFlag('tape.' + c);
    const w = dead ? "There's nothing on it. I *heard* it." : WORDS[n.id];
    if (first && w && P.a?.id === 'june') s.bark('june', w, { pri: 1 });
    o.on?.(t);
  };
  const open = () => {
    const a = P.a!;
    was = { L: a.held.L?.name || '', R: a.held.R?.name || '', carry: a.an.carry };
    m = new Field(got);
    void m.run();
    if (a.held.L?.name !== 'deck') a.hold('deck', 'L', 'deck');
    a.hold('micro', 'R');
    a.path = [];
    P.aiming = 1;
    P.canRun = false;
    s.prompts.off = true;
  };
  const close = () => {
    if (!m) return;
    m.stop();
    m = null;
    s.prompts.off = false;
    P.aiming = 0;
    P.canRun = true;
    const a = P.a;
    if (!a) return;
    a.an.aim = 0;
    for (const h of ['L', 'R'] as const)
      if (was[h]) a.hold(was[h], h);
      else a.drop(h);
    a.an.carry = was.carry;
  };
  const off = s.hook(() => {
    const no = E.cine || s.modal > 0 || P.mode !== 'foot' || !P.a || !!P.hidden || !!P.rest || !!s.full;
    if (m && no) close();
    /* whoever is listening is not lost */
    if (m?.rolling) s.help.pause(6);
    ui.hasBell = !no || ui.hasBell;
    if (b && !no) b.textContent = m ? 'Off' : 'Listen';
    if (!no && !P.frozen && E.input.hit.has('act')) m ? close() : open();
  });
  if (o.hint !== false) ui.hint([['act', 'Put the headphones on']], 9);
  const end = () => {
    off();
    close();
    s.offs.delete(end);
    ui.hasBell = false;
    if (b) b.textContent = 'Bell';
  };
  s.offs.add(end);
  return end;
}
