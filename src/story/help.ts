// Help. Whoever asks gets an answer, always: a word from a friend, a thought, a moth that flies ahead and waits.
// Whoever does not ask gets left alone, until they have been going nowhere for a while.
//   talk (T)  a word first. Asked again: plain directions, and the moth
//   alt  (Q)  the moth at once, and a word
//   nobody asks: after 45 seconds without getting any nearer somebody says something, after 75 the moth comes
//   somebody who stands or sits still and only has to look: after 20 seconds of silence the head turns to it
import * as THREE from 'three';
import type { Dir } from './director';
import type { Channel } from '../play/walkie';
import { Road } from '../play/bike';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { halo } from '../gfx/fx';
import { VOICE } from '../actors/cast';
import { clamp, damp, dampA, V, wrapA } from '../core/util';
/** who says it ('me' is a thought, somebody who stands near says it out loud, everybody else uses the radio), then up to three lines: a nudge, the place, the hand */
export type Hints = [who: string, ...lines: string[]];
/** what people tell themselves when nobody has thought of a hint for them */
const THINK: Record<string, string[]> = {
  june: ['Stop. *Listen* first.', "Standing here isn't helping anybody, June."],
  dez: ['Rule out the wrong way. What is left is the way.', 'Statistically, I have already walked past it.'],
  toby: ['One. Do not be lost. Two. Look where the moth goes.', "I'm not lost. I'm looking at everything first."],
  wren: ['Moths are never lost. I expect they are right.', 'Keep up, Wren.'],
  vic: ["That's dead air, Vic. Move.", 'And we are back. Somewhere. Nearly.'],
  ray: ['Come on, Ray.', "It won't come to you."],
  ada: ['You drew every map of this place. *Look* at it.', 'Count it out. So many steps, then turn.'],
  adakid: ['Count the doors. Then try them.', 'If I were the grown-ups, I would have put it somewhere *stupid*.'],
};
const LOST = 45,
  MOTH = 75,
  AGAIN = 60,
  PANEL = 90,
  LOOK = 20;
export class Help {
  /** nobody helps unless they are asked: being lost is the point here */
  off = false;
  /** a free afternoon: whoever looks around is not lost, so the clock runs four times slower */
  easy = false;
  /** the walkie-talkie (see `channel` in src/play/walkie.ts) */
  chan: Channel | null = null;
  /** seconds without getting any nearer to where the story goes on */
  lost = 0;
  /** how often somebody had to help although nobody had asked */
  came = 0;
  private words: Hints | null = null;
  private key = '';
  private n = 0;
  private best = 1e9;
  private next = LOST;
  private rest = 0;
  private busy = false;
  private chat = 0;
  private think = 0;
  private panel = 0;
  private stare = 0;
  /** a panel that does not come right: somebody has offered to do it */
  offered = false;
  private solve = false;
  private fly: (() => void) | null = null;
  /** the dead channel whose strange voice has been heard already */
  private odd: Channel | null = null;
  constructor(private s: Dir) {}
  /** hints for the goal that is on the screen now; the next goal starts without any */
  set(h: Hints | null) {
    this.key = this.s.goalText;
    this.words = h;
    this.n = 0;
    this.near();
  }
  /** somebody is doing something of their own: leave them alone for a while */
  pause(sec = 10) {
    this.rest = Math.max(this.rest, sec);
  }
  private place() {
    const w = this.s.want;
    return (w?.p ? (typeof w.p === 'function' ? w.p() : w.p) : null) as THREE.Vector3 | null;
  }
  step(dt: number) {
    const s = this.s,
      P = E.player,
      i = E.input,
      key = s.goalText;
    if (key !== this.key) {
      this.key = key;
      this.words = null;
      this.n = 0;
      this.near();
    }
    if (s.modal) return this.overPanel(dt);
    if (this.offered) ui.walkie(this.chan ? VOICE[this.chan.who]?.n || 'Radio' : null);
    this.panel = 0;
    this.offered = this.solve = false;
    if (E.cine || P.mode === 'none' || ui.docOpen || ui.holding) return;
    if (i.hit.has('alt')) this.ask(true);
    else if (i.hit.has('talk')) this.ask(false);
    // nobody has asked
    const p = this.place(),
      d = p ? Math.hypot(p.x - P.pos.x, p.z - P.pos.z) : 0;
    this.rest -= dt;
    if (d < this.best - 2) {
      this.best = d;
      this.lost = 0;
      this.next = LOST;
    }
    if (P.frozen && P.lookOnly && p && !s.fast) this.turn(dt, p);
    else this.stare = 0;
    if (this.off || !p || s.fast || s.stealth || P.hidden || P.frozen || this.rest > 0 || ui.speaking || s.chats.size || this.busy) return;
    this.lost += dt * (this.easy ? 0.25 : 1);
    if (this.lost < this.next) return;
    this.came++;
    if (this.next === LOST) {
      this.next = MOTH;
      this.word(this.n++);
    } else {
      this.next = this.lost + AGAIN;
      this.moth(true);
      if (this.next > MOTH + AGAIN) this.word(this.n++);
    }
  }
  /** the feet stay, the eyes are free, and what there is to do is not in sight */
  private turn(dt: number, p: THREE.Vector3) {
    const P = E.player,
      l = Math.hypot(p.x - P.pos.x, p.z - P.pos.z),
      dy = wrapA(Math.atan2(p.x - P.pos.x, p.z - P.pos.z) - P.cy),
      dp = clamp(Math.atan2(P.pos.y + 1.4 - p.y, l), -0.6, 0.7) - P.cp;
    if (ui.speaking || this.s.chats.size || E.input.lookIdle < 0.4) this.stare = Math.min(this.stare, LOOK - 4);
    else this.stare += dt;
    if (this.stare < LOOK) return;
    if (this.stare - dt < LOOK) this.came++;
    P.cy += dy * Math.min(1, 3 * dt);
    P.cp += dp * Math.min(1, 3 * dt);
    if (Math.hypot(dy, dp) < 0.05) this.stare = -LOOK;
  }
  /** they are getting somewhere */
  private near() {
    this.best = 1e9;
    this.lost = 0;
    this.next = LOST;
  }
  private ask(moth: boolean) {
    const n = this.n++;
    this.lost = Math.min(this.lost, LOST - 20);
    /* with something close behind you nobody chats, and a dog does not at all: then the moth is the whole answer */
    if (moth || n > 0 || this.s.stealth || !E.player.a) this.moth(n > 0);
    this.word(n);
  }
  /** the n-th thing somebody has to say about the way */
  private word(n: number) {
    const s = this.s,
      pri = 1,
      a = E.player.a,
      c = this.chan;
    if (this.busy) return;
    if (s.stealth || !a) {
      if (!a) A.sfx('sniff', { v: 0.4 });
      return;
    }
    const other = c && Array.isArray(c.dead) && this.odd !== c ? c.dead : null,
      w = other ? null : this.words,
      list = w ? (w.slice(1) as string[]) : c && !c.dead ? (typeof c.hints === 'function' ? c.hints() : c.hints) : [];
    let who = w ? w[0] : c && !c.dead ? c.who : 'me',
      say: [string, string, any?][] = [];
    if (list.length && (n < list.length || !c?.banter?.length)) say = [[who, list[Math.min(n, list.length - 1)]]];
    else if (other) {
      this.odd = c;
      say = other as any;
    } else if (!c?.dead && c?.banter?.length) say = c.banter[this.chat++ % c.banter.length] as any;
    else {
      const t = THINK[a.id];
      who = 'me';
      if (t) say = [['me', t[this.think++ % t.length]]];
    }
    const there = who !== 'me' && (s.get(who) as any),
      radio = !!other || (who !== 'me' && !(there?.pos && there.vis && there.pos.distanceTo(a.pos) < 14));
    let said = false;
    this.busy = true;
    s.bg(
      (async () => {
        try {
          if (radio || c?.dead) {
            A.sfx('radio', { v: 0.35 });
            await s.wait(0.35);
          }
          if (c?.dead && !w) await s.wait(0.9);
          for (const [id, t, o] of say) {
            const me = id === 'me';
            await s.say(me ? a.id : id, t, { radio: !me && radio, whisper: me && say.length === 1, pri, ...o, start: () => (said = true) });
          }
          if (radio) A.sfx('radio', { v: 0.2 });
        } finally {
          this.busy = false;
          /* the story has been talking all the while: this one is still to come */
          if (!said) this.n = Math.min(this.n, n);
        }
      })(),
    );
  }
  /** a moth that knows the way. `stay`: it keeps three steps ahead for as long as you follow. With nowhere to go it flies once round your head */
  private moth(stay: boolean) {
    if (this.fly) return;
    const s = this.s,
      w = s.w,
      P = E.player,
      to = this.place(),
      m = new THREE.Group(),
      g = new THREE.PlaneGeometry(0.095, 0.125);
    g.translate(0.048, 0, 0);
    const mt = new THREE.MeshBasicMaterial({ color: '#fff0cf', side: THREE.DoubleSide, fog: false, transparent: true }),
      a = new THREE.Mesh(g, mt),
      b = new THREE.Mesh(g, mt),
      glow = halo('#ffcf8a', 0.42, 0.4);
    b.scale.x = -1;
    m.add(a, b, glow);
    w.scene.add(m);
    A.sfx('moth', { v: 0.6 });
    const tall = P.mode === 'dog' ? 0.55 : P.mode === 'truck' ? 1.7 : 1.3,
      pos = P.pos.clone().add(V(Math.sin(P.cy) * 0.6, tall, Math.cos(P.cy) * 0.6)),
      aim = V(),
      t0 = P.pos.clone();
    let road: Road | null = null,
      far = 0,
      t = 0,
      life = to ? (stay ? 22 : 9) : 2.6,
      away = 0,
      yaw = P.cy;
    const plan = () => {
      if (!to) return;
      const q = w.phys.path(P.pos, to, 0.28, 16000) || [P.pos, to];
      road = new Road(q.length > 1 ? q.map((v) => [v.x, v.z]) : [t0.toArray().filter((_, i) => i !== 1), [to.x, to.z]]);
      far = 0;
    };
    plan();
    const end = () => {
      off();
      s.offs.delete(end);
      this.fly = null;
      m.removeFromParent();
      g.dispose();
      mt.dispose();
      (glow.material as THREE.Material).dispose();
    };
    const off = s.hook((dt) => {
      t += dt;
      const v = Math.max(P.bike ? Math.abs(P.bike.v) : 0, P.truck ? Math.abs(P.truck.v) : 0, P.a?.speed || 0),
        goal = this.place();
      /* the scene has gone on, or somewhere else: so has the moth */
      if (!away && (E.cine || t > life || (to && (!goal || goal.distanceTo(to) > 3)))) away = 0.01;
      if (away) {
        away += dt;
        aim.copy(pos).setY(pos.y + 2);
        if (away > 1.1) return end();
      } else if (road) {
        const here = road.on(P.pos),
          q = road.to(here);
        if (Math.hypot(q.x - P.pos.x, q.z - P.pos.z) > 4) plan();
        /* ahead of you, never out of sight, and it waits when you do */
        far = Math.min(road.len, Math.max(far, here + 2.6 + v * 0.7));
        if (far - here > 8 + v) far = here + 3;
        const at = road.to(far),
          last = far >= road.len - 0.6;
        aim.set(at.x, w.phys.ground(at.x, at.z, P.pos.y + 0.6) + tall, at.z);
        if (last) aim.set(to!.x + 0.3 * Math.sin(t * 4), Math.max(to!.y + 0.15, aim.y - 0.3), to!.z + 0.3 * Math.cos(t * 4));
        if (last && here > road.len - 1.5) life = Math.min(life, t + 1.5);
      } else {
        const k = (t / 2.2) * Math.PI * 2;
        aim.set(P.pos.x + Math.sin(P.cy + k) * 0.75, P.pos.y + tall + 0.25, P.pos.z + Math.cos(P.cy + k) * 0.75);
      }
      const L = aim.distanceTo(pos),
        sp = Math.min(L * 3.2, 3.2 + v * 1.6);
      if (L > 0.02) pos.addScaledVector(aim.clone().sub(pos).divideScalar(L), Math.min(L, sp * dt));
      if (L > 0.25) yaw = dampA(yaw, Math.atan2(aim.x - pos.x, aim.z - pos.z), 6, dt);
      m.position.copy(pos).add(V(0.1 * Math.sin(t * 7.3), 0.07 * Math.sin(t * 9.1) + 0.12 * Math.sin(t * 2.3), 0.1 * Math.cos(t * 6.1)));
      m.rotation.set(-0.9, yaw, 0, 'YXZ');
      const f = Math.sin(t * 46) * 1.1;
      a.rotation.y = -f;
      b.rotation.y = f;
      glow.material.opacity = damp(glow.material.opacity, away ? 0 : 0.4, 5, dt);
      mt.opacity = clamp(1.1 - away);
    });
    s.offs.add(end);
    this.fly = end;
  }
  /** a panel that will not come right: after a minute and a half somebody offers to do it */
  private overPanel(dt: number) {
    const s = this.s,
      w = s.want;
    if (w?.k !== 'mini' || !w.auto || s.fast) return;
    this.panel += dt;
    if (this.panel > PANEL && !this.offered) {
      this.offered = true;
      const who = this.words?.[0] || this.chan?.who;
      if (who && who !== 'me' && !this.chan?.dead) s.bark(who, 'Want me to do that one?', { radio: !(s.get(who) as any)?.pos });
      ui.hint([['talk', 'Let it be done for you']], 14);
      /* thumbs need the button for it */
      ui.walkie('Help');
    }
    if (this.offered && E.input.hit.has('talk')) this.solve = true;
    if (this.solve) w.auto();
  }
}
