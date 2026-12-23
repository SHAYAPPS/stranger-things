// Chases with an act of their own, and the game of standing still. None of them is won by holding Run. docs/handbook/danger.md
import * as THREE from 'three';
import { E, settings } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { clamp, damp, lerp, smooth, V, wrapA, PI } from '../core/util';
import type { Cue, Dir, Said, P3 } from '../story/director';
import type { Actor } from '../actors/actor';
import type { Lamplighter } from '../actors/creatures';
import type { Inter, World } from '../core/world';
import { Builder } from '../gfx/builder';
import { mat } from '../gfx/materials';
import { board, lantern } from '../kit/signs';
import { lampAt, mothsAt } from '../story/kit';
import { runs } from '../story/stealth';
const hyp = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
/** nothing can go wrong for this player */
const calm = (s: Dir) => s.fast || settings.story;
/** a line from a list, in turn, without waiting for it. Never two at once */
function teller(s: Dir) {
  const at = new Map<unknown, number>();
  let busy = 0;
  s.hook((dt) => (busy -= dt));
  return (l: Said[] | undefined, gap = 0) => {
    if (!l?.length || busy > gap || s.failT) return;
    const n = at.get(l) || 0,
      [who, text, o] = l[n % l.length];
    at.set(l, n + 1);
    busy = 1.4 + text.length * 0.05;
    s.bark(who, text, { pri: 1, ...o });
  };
}
/** turns the picture to what matters just now, unless somebody is looking round by themselves. `f` gives the place, or null for nothing */
function regard(s: Dir, f: () => THREE.Vector3 | null) {
  const P = E.player,
    at = V();
  let mine = false;
  const off = s.hook(() => {
    const q = E.cine || s.failT || E.input.lookIdle < 2.5 ? null : f();
    if (q) P.camLock = at.copy(q);
    else if (mine) P.camLock = null;
    mine = !!q;
  });
  return () => {
    off();
    if (mine) P.camLock = null;
    mine = false;
  };
}
/** the ring that shows how long a key has been held, on the glass of either version of `ui.prompt` */
function held(p: THREE.Vector3, label: string, k: number) {
  const u = ui as any;
  if (u.stay) u.prompt(p, label, { hold: k });
  else ui.prompt(p, label);
}

// ---- 1. the cable
export interface CableO {
  L: Lamplighter;
  /** the end on the winch, up on the truck, and the end that has caught on something. They may move */
  a: () => THREE.Vector3;
  b: () => THREE.Vector3;
  /** where he stands to work it, beside the cable */
  lever: P3;
  /** a way round whatever the winch stands on, from the lever back to the lever, away from the cable first: for a cable that was pulled too early */
  round: P3[];
  label?: { out: string; pull: string };
  goal?: { out: string; pull: string; round: string };
  say?: { out?: Said[]; early?: Said[]; late?: Said[] };
  on?: (what: 'out' | 'early' | 'over' | 'trip') => void;
}
/**
 * Let the cable run, and pull it tight as the Lamplighter steps across: down it goes on its hands. Too early, and it has seen the cable and
 * steps over; then you go once round the truck and try again. Comes back when it lies on the ground
 */
export async function tripCable(s: Dir, o: CableO) {
  const w = s.w,
    P = E.player,
    L = o.L,
    at = s.pt(o.lever).clone(),
    ways = o.round.map((q) => s.pt(q).clone()),
    lab = o.label || { out: 'Let the cable run', pull: 'Pull it tight' },
    goal = o.goal || { out: 'Get to the winch', pull: 'Pull it tight as it steps across', round: 'Round the truck, and again' },
    tell = teller(s),
    drawn = line(s, o.a, o.b);
  let out = false,
    /* it has seen the cable jump, and steps over it this time. After that it has forgotten about it */
    wise = false,
    over = false,
    near = true,
    pulled = 0,
    since = 0,
    done = false,
    err = 9,
    leg = -1,
    dir = 1;
  /** metres to the cable: more than 0 on the side away from the lever */
  const far = (q: THREE.Vector3) => {
      const a = o.a(),
        b = o.b(),
        dx = b.x - a.x,
        dz = b.z - a.z,
        l = Math.hypot(dx, dz) || 1,
        f = (p: THREE.Vector3) => ((p.x - a.x) * dz - (p.z - a.z) * dx) / l;
      return -f(q) * Math.sign(f(at) || 1);
    },
    along = (q: THREE.Vector3) => {
      const a = o.a(),
        b = o.b(),
        dx = b.x - a.x,
        dz = b.z - a.z;
      return ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1);
    },
    /** round the truck, away from it, and all the way: the corner to run to next. The last one is the lever */
    corner = () => {
      const n = ways.length;
      if (leg < 0) {
        const i = ways.reduce((b, q, i) => (hyp(q, P.pos) < hyp(ways[b], P.pos) ? i : b), 0);
        dir = hyp(ways[(i + 1) % n], L.pos) > 3.2 ? 1 : -1;
        leg = (i + dir + n) % n;
      } else if (hyp(ways[leg], P.pos) < 0.9 && leg) leg = (leg + dir + n) % n;
      return ways[leg];
    };
  s.goal(goal.out);
  const f0 = L.pace;
  L.follow();
  L.pace = () => {
    const d = far(L.pos);
    /* a high step over something it has seen */
    if (wise && !over && d < 0.8 && along(L.pos) < 1.1) return 1.4;
    /* it takes its time with somebody who stands and waits for it */
    if (near && (P.a?.speed || 0) < 0.6 && L.saw < 1) return 2.5;
    return runs();
  };
  let it: Inter;
  await s.p<void>((res) => {
    const p = at.clone().setY(at.y + 1.05);
    const taut = () => {
      out = false;
      it.label = lab.out;
      it.hold = 0.5;
    };
    const press = () => {
      if (!out) {
        out = true;
        it.label = lab.pull;
        it.hold = undefined;
        A.sfx('chain', { p, v: 0.8 });
        o.on?.('out');
        if (!wise) s.goal(goal.pull);
        tell(o.say?.out);
        return;
      }
      const d = far(L.pos),
        k = along(L.pos),
        wide = s.easy ? 1 : 0;
      /* the easier way: nobody can be too early */
      if (wide && !wise && d >= 2.35) return;
      P.a?.do('pull');
      A.sfx('twang', { p, v: 0.9 });
      E.shake = Math.max(E.shake, 0.25);
      if (calm(s) ? d < 3.6 || s.fast : !wise && k > 0 && k < 1.04 && d < 1.45 + wide * 0.9 && d > -0.55 - wide * 0.3) {
        done = true;
        pulled = 1;
        L.trip(5.5);
        o.on?.('trip');
        res();
        return;
      }
      if (calm(s)) return;
      /* too early, or it is across already */
      pulled = 1;
      taut();
      wise = true;
      since = 0;
      over = d < -0.4;
      s.goal(goal.round);
      if (over) tell(o.say?.late, 1);
      else {
        o.on?.('early');
        tell(o.say?.early, 1);
      }
    };
    it = w.use('cable', p, lab.out, press, { r: 1.6, hold: 0.5 });
    /* whoever stands at the lever sees the cable, and what comes towards it */
    const eyes = V(),
      free = regard(s, () => {
        const d = far(L.pos);
        if (!near || wise || (P.a?.speed || 0) > 1 || d < -0.6) return null;
        const k = clamp(-far(P.pos) / Math.max(0.1, d - far(P.pos)));
        return eyes.copy(P.pos).lerp(L.pos, lerp(k, 1, 0.4));
      });
    const off = s.hook((dt) => {
      const d = far(L.pos);
      near = hyp(P.pos, at) < 1.7;
      drawn.k = out ? Math.min(1, drawn.k + dt * 2.6) : Math.max(0, drawn.k - dt * 9);
      if (pulled > 0) {
        pulled -= dt * 1.6;
        drawn.shiver = Math.max(0, pulled);
      }
      since += dt;
      if (wise) {
        if (d < -0.4 && !over) {
          over = true;
          o.on?.('over');
        }
        /* on the other side again, and behind you */
        if (d > 0.9 && (over || since > 4)) {
          wise = false;
          s.goal(out ? goal.pull : goal.out);
        }
      } else if (out && d < -0.9 && near && !calm(s)) {
        /* it is across, and nothing happened */
        taut();
        wise = over = true;
        since = 0;
        s.goal(goal.round);
        tell(o.say?.late, 1);
      }
      drawn.warm = out && !wise ? smooth(3.2, 1.3, d) * smooth(-0.8, -0.3, d) : 0;
      /* somebody who plays by himself: hold the lever, wait, pull. The hint moth sits on the lever, or flies ahead round the truck */
      const round = (wise || leg > 0) && !near;
      if (!wise && near) leg = -1;
      s.want =
        round || (wise && !out)
          ? { k: 'reach', p: corner(), r: 0.5 }
          : !out || calm(s)
            ? { k: 'use', p: at, r: 1.2, id: 'cable' }
            : { k: 'free', p: at };
    });
    s.cue = {
      busy: false,
      to: null,
      play(how, R) {
        const d = far(L.pos);
        this.busy = false;
        this.to = null;
        if (how === 'runs') {
          if (out && near) E.input.hit.add('use');
          else if (wise) this.to = at;
          return;
        }
        if (wise || !out || !near) return;
        this.busy = true;
        E.input.virt = { x: 0, y: 0 };
        E.input.down.delete('run');
        if (err === 9) err = how === 'cares' ? (R() - 0.5) * 0.5 : R() * 3.2 - 0.8;
        if (d < 0.7 + err && d > -0.6) {
          E.input.hit.add('use');
          err = 9;
        }
      },
    };
    return () => {
      off();
      free();
      w.unuse('cable');
      s.want = null;
      s.cue = null;
      L.pace = f0;
      L.tracks = false;
      if (!done) drawn.off();
    };
  });
  /* and sees it fall */
  let t = 0;
  const free = regard(s, () => ((P.a?.speed || 0) < 1.2 ? L.pos : null)),
    off = s.hook((dt) => {
      if ((t += dt) < 1.9 && (t < 0.6 || (P.a?.speed || 0) < 1.2)) return;
      off();
      free();
    });
  return drawn;
}
/** a steel cable between two points: 0 tight, 1 lying about on the ground */
function line(s: Dir, a: () => THREE.Vector3, b: () => THREE.Vector3) {
  const w = s.w,
    N = 26,
    mt = new THREE.MeshStandardMaterial({ color: '#b9b4a6', roughness: 0.4, metalness: 0.7, emissive: '#ffcf8a', emissiveIntensity: 0.05 }),
    m = new THREE.Mesh(new THREE.BufferGeometry(), mt),
    o = { m, k: 0, shiver: 0, warm: 0, off: () => {} };
  m.castShadow = true;
  m.frustumCulled = false;
  w.scene.add(m);
  let t = 0,
    n = 0;
  const f = (dt: number) => {
    t += dt;
    if ((n -= dt) > 0) return;
    n = 0.03;
    const p = a(),
      q = b(),
      L = p.distanceTo(q),
      dx = (q.x - p.x) / L,
      dz = (q.z - p.z) / L,
      pts: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        x = p.clone().lerp(q, u),
        k = o.k * smooth(0, 0.1, u) * smooth(1, 0.94, u),
        /* slack lies in lazy bends */
        side = k * 0.34 * Math.sin(u * 7.3 + 1) * Math.sin(u * PI) + o.shiver * 0.05 * Math.sin(t * 70 + u * 20) * Math.sin(u * PI);
      x.x += dz * side;
      x.z -= dx * side;
      const g = w.phys.ground(x.x, x.z, Math.max(p.y, q.y)) + 0.03;
      x.y = Math.max(g, lerp(x.y - Math.min(0.25, L * 0.02) * Math.sin(u * PI), g, k));
      pts.push(x);
    }
    m.geometry.dispose();
    m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.017, 5);
    mt.emissiveIntensity = 0.05 + 0.9 * o.warm;
  };
  w.ups.push(f);
  o.off = () => {
    m.removeFromParent();
    m.geometry.dispose();
    w.ups = w.ups.filter((u) => u !== f);
  };
  return o;
}

// ---- 2. somebody small by the hand
export interface HandO {
  /** how fast the small one runs. You are faster than that */
  v?: number;
  /** further apart than this and the hand slips. As far as their two arms reach, unless you say so */
  r?: number;
  /** what the key does: "Take her hand" */
  label?: string;
  /** said by whoever is alone, and while the arm is being pulled, and when the hand has slipped */
  say?: { alone?: Said[]; pull?: Said[]; slip?: Said[]; take?: Said[] };
  /** no key to hold: for a first time that is only about not running too fast */
  easy?: boolean;
}
/** the hand of somebody small: `const h = hand(s, june, wren)`, then `await h.go('Run for the gate', 'gate', 3)` */
export class Hand {
  /** holding right now */
  on = false;
  /** 0: side by side, 1: the hand slips */
  pull = 0;
  slips = 0;
  /** she runs by herself: to the other side of a gap, or because the scene says so */
  own: THREE.Vector3 | null = null;
  /** nobody can take the hand for the moment */
  shut = false;
  /** what is in the way, and how a test player gets past it */
  bars: { play(how: string, R: () => number, cue: Cue): boolean }[] = [];
  private loose = 0;
  private side = 1;
  private it: Inter;
  private offs: (() => void)[] = [];
  private tell: ReturnType<typeof teller>;
  private max = E.player.maxV;
  private tight = 0;
  private wait = 0;
  constructor(
    public s: Dir,
    public me: Actor,
    public who: Actor,
    public o: HandO = {},
  ) {
    const w = s.w,
      up = (dt: number) => this.show(dt);
    this.tell = teller(s);
    this.arms = [me, who].map((a) => a.B.J.upL.distanceTo(a.B.J.loL) + a.B.J.loL.distanceTo(a.B.J.haL) + 0.09);
    who.path = [];
    who.follow = null;
    this.it = w.use('hand', who.pos.clone(), o.label || 'Take her hand', () => this.take(), { r: 1.6 });
    this.offs.push(
      s.hook((dt) => this.step(dt)),
      () => {
        w.ups = w.ups.filter((u) => u !== up);
      },
    );
    w.ups.push(up);
  }
  private get v() {
    return this.o.v ?? 3.4;
  }
  private get r() {
    return this.o.r ?? this.arms[0] + this.arms[1] + 0.26;
  }
  /** as fast as short legs go and no faster: nobody pulls at anybody's arm */
  private get even() {
    return calm(this.s) || this.o.easy || this.s.easy;
  }
  /** how far their hands get from the shoulder */
  private arms: number[];
  /** nobody has to hold a key down: the setting says so, or nothing can go wrong anyway */
  private get free() {
    return this.o.easy || (settings as any).press || calm(this.s);
  }
  take() {
    if (this.on || this.shut) return;
    this.on = true;
    this.pull = this.loose = 0;
    this.own = null;
    this.who.faceT = null;
    this.who.path = [];
    const d = wrapA(Math.atan2(this.who.pos.x - this.me.pos.x, this.who.pos.z - this.me.pos.z) - this.me.yaw);
    this.side = Math.sin(d) >= 0 ? 1 : -1;
    A.sfx('cloth', { p: this.who.pos, v: 0.5 });
    this.tell(this.o.say?.take);
  }
  /** let go. She stops where she is */
  let(slip = false) {
    if (!this.on) return;
    this.on = false;
    this.pull = 0;
    this.loose = 0;
    this.me.an.reach = {};
    this.who.an.reach = {};
    this.who.path = [];
    this.wait = 0.8;
    if (slip) {
      this.slips++;
      A.sfx('trip', { p: this.who.pos, v: 0.6 });
      this.who.do('flinch');
      this.tell(this.o.say?.slip);
    }
  }
  private text = '';
  /** run there, both of you */
  async go(t: string | null, at: P3, r = 2) {
    if (t !== null) this.text = t;
    const p = this.s.pt(at),
      u = E.player.pos,
      cue = this.cue();
    this.s.cue = cue;
    try {
      await this.s.until(() => hyp(p, u) < r && hyp(this.who.pos, p) < r + 1.4 && !E.cine, {
        k: 'reach',
        /* the way leads through her hand */
        p: () => (!this.on && !this.own && (hyp(p, u) < r || this.s.fast) ? this.who.pos : p),
        r,
        auto: () => {
          if (this.s.fast && !this.on && !this.shut) {
            if (hyp(this.who.pos, u) < 2.6 || this.own) this.take();
          }
        },
      });
    } finally {
      if (this.s.cue === cue) this.s.cue = null;
    }
  }
  private step(dt: number) {
    const { s, me, who } = this,
      i = E.input,
      P = E.player,
      d = hyp(me.pos, who.pos);
    this.it.p.set(who.pos.x, who.pos.y + 0.8, who.pos.z);
    this.it.on = !this.on && !this.shut && !E.cine;
    if (E.cine || s.failT) return;
    if (this.text) s.goal(this.on || this.own || calm(s) ? this.text : this.o.label || 'Take her hand');
    if (!this.on) {
      P.maxV = this.max;
      if (this.own) {
        if (hyp(this.own, who.pos) > 0.25) {
          who.path = [this.own];
          who.pspeed = this.v;
        } else {
          who.path = [];
          who.faceT = me.pos;
        }
      } else {
        who.path = [];
        if (d < 5) who.faceT = me.pos;
        if ((this.wait -= dt) < 0) {
          this.wait = 3.4;
          this.tell(this.o.say?.alone);
        }
      }
      /* somebody who keeps the key down while they come closer means it */
      if (!this.shut && i.down.has('use') && d < 1.35 && !this.own && !s.modal) this.take();
      return;
    }
    /* the key */
    if (this.free) {
      if (i.hit.has('use')) {
        i.hit.delete('use');
        if ((settings as any).press && !this.o.easy) return this.let();
      }
    } else {
      this.loose = i.down.has('use') ? 0 : this.loose + dt;
      if (this.loose > 0.22) return this.let();
    }
    /* beside you, half a step behind; as fast as short legs go */
    const f = P.yaw,
      sx = Math.sin(f),
      cz = Math.cos(f),
      v = me.speed,
      ahead = Math.min(v, this.v) * 0.3;
    const T = V(me.pos.x + cz * 0.5 * this.side - sx * 0.3 + sx * ahead, me.pos.y, me.pos.z - sx * 0.5 * this.side - cz * 0.3 + cz * ahead);
    if (v > 0.3 || hyp(T, who.pos) > 0.45) {
      who.path = [T, V(T.x + sx * 0.6, T.y, T.z + cz * 0.6)];
      who.pspeed = Math.min(this.v, Math.max(v, hyp(T, who.pos) * 3));
      who.faceT = null;
    } else {
      who.path = [];
      who.faceT = f;
    }
    who.an.crouch = P.crouch ? 1 : 0;
    /* the arm: when it is long it holds you back a little, and when it is as long as two arms are it is over */
    const r = this.r;
    this.pull = this.even ? 0 : clamp((d - 0.7) / (r - 0.7));
    P.maxV = Math.min(this.max, this.even ? this.v : lerp(9, this.v + 0.36, smooth(r * 0.58, r * 0.74, d)));
    this.tight = this.pull > 0.62 ? this.tight + dt : 0;
    if (this.tight > 0.25 && this.tight - dt <= 0.25) {
      A.sfx('strain', { p: who.pos, v: 0.35 });
      this.tell(this.o.say?.pull);
    }
    if (d > r * (this.even ? 1.6 : 1)) this.let(true);
  }
  /** the two hands, and the ring that empties while you pull */
  private show(_dt: number) {
    const { me, who } = this;
    if (!this.on) return;
    /* the hands meet between the two shoulders, and as far below them as the arms allow */
    const a = me.B.bones[this.side > 0 ? 'upL' : 'upR'].getWorldPosition(V()),
      b = who.B.bones[this.side > 0 ? 'upR' : 'upL'].getWorldPosition(V()),
      [p, q] = this.arms,
      k = p / (p + q),
      d = Math.hypot(a.x - b.x, a.z - b.z) * k,
      m = a.lerp(b, k);
    m.y -= Math.min(0.36, Math.sqrt(Math.max(0, (0.94 * p) ** 2 - d * d)));
    me.an.reach = this.side > 0 ? { L: m } : { R: m };
    who.an.reach = this.side > 0 ? { R: m } : { L: m };
    if (E.cine || E.player.mode === 'none' || this.s.failT) return;
    if (!this.free || this.pull > 0.3) held(m, this.pull > 0.6 ? 'Not so fast' : 'Hold on', 1 - this.pull);
  }
  /** what a test player does with a hand in theirs */
  cue() {
    const h = this,
      i = E.input;
    let late = 0,
      easeOff = false;
    const c: Cue = {
      busy: false,
      slow: false,
      to: null,
      play(how, R) {
        c.slow = false;
        c.to = null;
        for (const b of h.bars) if (b.play(how, R, c)) return;
        if (h.own) return;
        if (!h.on) {
          if (how !== 'runs' || hyp(h.who.pos, h.me.pos) < 2) c.to = h.who.pos;
          if (hyp(h.who.pos, h.me.pos) < 1.4) i.press('use');
          return;
        }
        i.down.add('use');
        if (how === 'runs') return;
        /* ease off when the arm gets long, run on when she is beside you again */
        const hi = how === 'cares' ? 0.6 : 0.72 + 0.28 * late;
        if (!easeOff && h.pull > hi) easeOff = true;
        if (easeOff && h.pull < 0.12) {
          easeOff = false;
          late = R();
        }
        c.slow = easeOff;
      },
    };
    return c;
  }
  off() {
    this.let();
    this.text = '';
    this.offs.forEach((f) => f());
    this.offs = [];
    this.s.w.unuse('hand');
    E.player.maxV = this.max;
    this.me.an.reach = {};
    this.who.an.reach = {};
    this.who.an.crouch = 0;
    this.who.faceT = null;
    if (this.s.cue) this.s.cue = null;
  }
}
/** take somebody small by the hand, and never outrun them. The Lamplighter goes for whoever of the two is nearer */
export function hand(s: Dir, me: Actor, who: Actor, o: HandO = {}) {
  const h = new Hand(s, me, who, o),
    L = s.lamp;
  if (L) {
    /* as fast as the two of you together. With somebody who stands and waits it takes its time */
    const f0 = L.pace,
      v = h.o.v ?? 3.4;
    L.pace = () => {
      const d = Math.min(hyp(L.pos, me.pos), hyp(L.pos, who.pos)),
        e = s.easy ? 0.85 : 1;
      return e * (h.on ? v * clamp(0.79 + 0.035 * d, 0.86, 1.15) : me.speed < 0.6 ? 1.9 : Math.min(2.9, v * 0.85));
    };
    s.hook(() => {
      if (L.state !== 'hunt' || s.failT || calm(s) || E.cine) return;
      L.target = hyp(L.pos, who.pos) + 0.6 < hyp(L.pos, me.pos) && !h.on ? who.root : me.root;
      if (!h.on && hyp(L.pos, who.pos) < 1.2 && L.open > 0.6) s.fail('lamp');
    });
    const off = h.off.bind(h);
    h.off = () => {
      off();
      L.pace = f0;
      L.target = me.root;
    };
  }
  return h;
}
/** the player's own way, blocked for them alone: people who are led and the Lamplighter get past by themselves */
function bar(f: (p: THREE.Vector3) => void) {
  const P = E.player,
    was = P.blockU,
    g = (p: THREE.Vector3) => {
      was?.(p);
      f(p);
    };
  P.blockU = g;
  return () => {
    if (P.blockU === g) P.blockU = was;
  };
}
/**
 * A chain across the way, from a to b. One press on the crouch key gets you under it at a run, if you press it in the last four metres;
 * whoever you lead ducks with you. Run into it, and you stand there for a moment
 */
export function lowChain(s: Dir, a: P3, b: P3, o: { h?: Hand; hint?: boolean; say?: Said } = {}) {
  const p = s.pt(a),
    q = s.pt(b),
    P = E.player,
    i = E.input,
    w = s.w,
    L = hyp(p, q),
    nx = (q.z - p.z) / L,
    nz = -(q.x - p.x) / L,
    side = (u: { x: number; z: number }) => (u.x - p.x) * nx + (u.z - p.z) * nz,
    on = (u: { x: number; z: number }) => {
      const k = ((u.x - p.x) * (q.x - p.x) + (u.z - p.z) * (q.z - p.z)) / (L * L);
      return k > -0.02 && k < 1.02;
    };
  let was = side(P.pos),
    told = false,
    hit = 0,
    duck = 0,
    react = -1;
  const st = { through: false, d: 99, off: () => {} };
  const off = bar((u) => {
      const d = side(u);
      if (on(u) && !P.crouch && duck <= 0 && Math.abs(d) < 0.32 && !calm(s)) {
        const k = Math.sign(was || d || 1);
        u.x += nx * (k * 0.32 - d);
        u.z += nz * (k * 0.32 - d);
        if (hit <= 0) {
          hit = 1;
          P.vel.set(0, 0, 0);
          A.sfx('chain', { v: 0.7 });
          P.a?.do('flinch');
        }
        return;
      }
      if (Math.sign(d) !== Math.sign(was) && Math.abs(d) > 0.1) st.through = true;
      was = d;
    }),
    hook = s.hook((dt) => {
      hit -= dt;
      duck -= dt;
      const d = Math.abs(side(P.pos));
      st.d = st.through ? 99 : d;
      if (E.cine) return;
      if (on(P.pos) && ((i.hit.has('crouch') && d < 4.5 && !P.crouch) || ((calm(s) || s.easy) && d < 1 && !st.through && duck <= 0))) {
        i.hit.delete('crouch');
        duck = 1.15;
        A.sfx('cloth', { v: 0.4 });
      }
      if (!told && d < 7.5 && on(P.pos)) {
        told = true;
        if (o.hint !== false) ui.hint([['crouch', 'Duck']], 3);
        if (o.say) s.bark(o.say[0], o.say[1], { pri: 1, ...o.say[2] });
      }
    }),
    /* after everybody has been moved: whoever is under it bends down */
    bend = (_dt: number) => {
      if (P.a && duck > 0) P.a.an.crouch = Math.max(P.a.an.crouch, smooth(0, 0.22, duck) * smooth(1.15, 0.95, duck));
      for (const k of w.actors as Actor[])
        if (k !== P.a && k.an && on(k.pos) && Math.abs(side(k.pos)) < 2)
          k.an.crouch = Math.max(k.an.crouch * 0.9, smooth(1.3, 0.6, Math.abs(side(k.pos))));
    };
  w.ups.push(bend);
  o.h?.bars.push({
    play(how, R) {
      if (how === 'runs' || st.through || st.d > 6) return false;
      if (react < 0) react = how === 'cares' ? 2.6 : 0.6 + 3.4 * R();
      if (st.d < react && duck <= 0) {
        i.hit.add('crouch');
        react = -1;
      }
      return false;
    },
  });
  st.off = () => {
    off();
    hook();
    w.ups = w.ups.filter((u) => u !== bend);
  };
  return st;
}
/**
 * A gate that has jammed and leaves a gap for one. With a hand in yours you do not fit: let go, she goes first, and holds hers out from
 * the other side
 */
export function oneAtATime(s: Dir, h: Hand, at: P3, yaw: number, o: { w?: number; hint?: string; first?: Said; there?: Said } = {}) {
  const c = s.pt(at),
    P = E.player,
    half = (o.w ?? 0.62) / 2 + 0.1,
    fx = Math.sin(yaw),
    fz = Math.cos(yaw),
    fwd = (u: { x: number; z: number }) => (u.x - c.x) * fx + (u.z - c.z) * fz,
    lat = (u: { x: number; z: number }) => (u.x - c.x) * fz - (u.z - c.z) * fx,
    pt = (k: number) => V(c.x + fx * k, c.y, c.z + fz * k);
  const st = { state: 'far' as 'far' | 'here' | 'first' | 'there' | 'through', off: () => {} };
  let late = -99;
  /* long legs, but it has to climb as well */
  const G = s.lamp,
    f0 = G?.pace,
    slow = () => (Math.abs(fwd(G!.pos)) < 0.8 ? 0.4 : 1) * (f0?.() ?? G!.runV);
  if (G) G.pace = slow;
  const off = bar((u) => {
      if (s.fast) return;
      const d = fwd(u),
        l = lat(u);
      if (st.state === 'through' || calm(s)) {
        if (Math.abs(d) < 0.3 && Math.abs(l) > half) {
          const k = d > 0 ? 1 : -1;
          u.x += fx * (k * 0.3 - d);
          u.z += fz * (k * 0.3 - d);
        }
        return;
      }
      /* the bars, and the gap while there is a hand in yours, or while she is in it */
      const lim = h.on || st.state === 'first' ? -0.5 : Math.abs(l) > half ? -0.3 : 9;
      if (d > lim && d < 0.4) {
        u.x += fx * (lim - d);
        u.z += fz * (lim - d);
      }
    }),
    hook = s.hook(() => {
      const d = fwd(P.pos),
        q = fwd(h.who.pos);
      if (calm(s)) {
        st.state = d > 0.4 ? 'through' : 'far';
        return;
      }
      if (st.state === 'far' && d > -3) {
        st.state = 'here';
        ui.hint([['use', o.hint || 'Let go. She fits through first']], 5);
        if (o.first) s.bark(o.first[0], o.first[1], { pri: 1, ...o.first[2] });
      }
      /* the easier way: nobody has to think of it */
      if (st.state === 'here' && s.easy && h.on && d > -1.1) h.let();
      if (st.state === 'here' && !h.on && q < 0 && q > -4.5) {
        st.state = 'first';
        h.shut = true;
        h.own = pt(-0.45);
      }
      if (st.state === 'first') {
        if (hyp(h.who.pos, pt(-0.45)) < 0.4 || q > -0.4) h.own = pt(1.1);
        if (q > 0.7) {
          st.state = 'there';
          h.shut = false;
          h.who.do('reach');
          if (o.there) s.bark(o.there[0], o.there[1], { pri: 1, ...o.there[2] });
        }
      }
      if (st.state === 'there' && (h.on || d > 0.5)) {
        st.state = 'through';
        h.own = null;
      }
    });
  h.bars.push({
    play(how, R, cue) {
      const d = -fwd(P.pos);
      if (how === 'runs' || st.state === 'through' || d > 9) return false;
      if (st.state === 'there') {
        cue.to = pt(0.9);
        return false;
      }
      cue.to = pt(-0.7);
      if (late < -90) late = how === 'cares' ? 0.1 : 0.4 + R() * 1.4;
      if (st.state === 'here' && d < 1.6 && (late -= E.dt) <= 0) {
        E.input.down.delete('use');
        return true;
      }
      return st.state === 'first';
    },
  });
  st.off = () => {
    off();
    hook();
    if (G?.pace === slow) G.pace = f0!;
  };
  return Object.assign(st, { at: c });
}

// ---- something heavy in the way
export interface ShoveO {
  /** where to stand, and how near */
  at: P3;
  r?: number;
  label: string;
  goal?: string;
  /** seconds of pushing */
  sec?: number;
  /** how far it has moved, 0 to 1, every frame */
  move: (k: number) => void;
  /** the sound of it, twice a second */
  sfx?: string;
}
/**
 * Something heavy that moves for as long as you push, and stays where it is when you let go: so there is a hand free in between, for a bell.
 * Comes back when it is out of the way
 */
export async function shove(s: Dir, o: ShoveO) {
  const P = E.player,
    i = E.input,
    at = s.pt(o.at).clone(),
    r = o.r ?? 1.5,
    sec = (o.sec ?? 4) * (s.easy ? 0.7 : 1),
    p = V(at.x, at.y + 1, at.z);
  let k = 0,
    on = false,
    busy = 0,
    snd = 0;
  if (o.goal) s.goal(o.goal);
  await s.p<void>((res) => {
    const it = s.w.use('shove', p, o.label, () => (on = true), { r });
    const show = () => {
      if (k > 0 && k < 1 && !E.cine && !s.failT && hyp(P.pos, at) < r) held(p, o.label, k);
    };
    s.w.ups.push(show);
    const off = s.hook((dt) => {
      if (E.cine || s.failT) return;
      const near = hyp(P.pos, at) < r + 0.2 && !P.hidden;
      busy -= dt;
      /* both arms are needed for either */
      if (i.hit.has('act')) busy = 0.9;
      if (!near || !(i.down.has('use') || (settings as any).press || s.fast)) on = false;
      it.on = !on;
      if (!on || busy > 0) return;
      k = clamp(k + (s.fast ? 1 : dt / sec));
      P.vel.multiplyScalar(0.7);
      o.move(smooth(0, 1, k) * 0.4 + k * 0.6);
      if ((snd -= dt) < 0) {
        snd = 0.55;
        A.sfx(o.sfx || 'strain', { p, v: 0.5, r: 0.8 + 0.2 * k });
      }
      if (k >= 1) res();
    });
    s.want = { k: 'use', p: at, r: Math.min(1.2, r), id: 'shove' };
    return () => {
      off();
      s.w.ups = s.w.ups.filter((u) => u !== show);
      s.w.unuse('shove');
      s.want = null;
    };
  });
}

// ---- 3. from light to light, with a child on your back
export interface Door {
  /** the middle of the light on the ground */
  at: P3;
  /** where the lamp hangs (default 2.7 m above that) */
  lamp?: P3;
  /** how wide the light is */
  r?: number;
  /** how long it holds once you are in it */
  stay?: number;
  /** false: there is a lamp to be seen there already. Otherwise a paper lantern with a candle in it is hung up */
  paper?: boolean;
}
export interface DoorsO {
  L: Lamplighter;
  list: Door[];
  /** the first one, for a try that starts half way */
  from?: number;
  /** how fast you run with somebody on your back, and how many metres until you are out of breath */
  v?: number;
  breath?: number;
  /** where the thing goes back to when it has lost you: this many metres back along the way */
  back?: number;
  /** a child who looks backwards tells you what it does. Each list in turn */
  say?: { near?: Said[]; looks?: Said[]; turns?: Said[]; fails?: Said[]; puff?: Said[] };
  goal?: string;
  /** in the light of number k; the lamp of k has gone out */
  on?: (what: 'in' | 'out', k: number) => void;
}
/**
 * From lit doorway to lit doorway. In the light of a real lamp it cannot see you and does not come in; it stands at the edge, counts to
 * three and turns round. Each lamp holds for a while, flickers for a second and a half, and goes. With a child on your back you are slower
 * than it is, and after 17 metres you need to stand and breathe. Comes back when you stand in the last light
 */
export async function doorways(s: Dir, o: DoorsO) {
  const w = s.w,
    P = E.player,
    L = o.L,
    v = o.v ?? 3.6,
    far = o.breath ?? 17,
    tell = teller(s),
    max = P.maxV,
    lit = o.list.map((d) => {
      const at = s.pt(d.at).clone(),
        r = d.r ?? 2.3,
        q = d.lamp ? s.pt(d.lamp).clone() : V(at.x, at.y + 2.7, at.z),
        l = lampAt(w, q, '#ffcf8c', 34, 9, 0.9, 2.2),
        m = mothsAt(w, [q], 12, 0.055),
        disc = pool(w, at, r),
        shade = d.paper === false ? null : paperLantern(w, q);
      return { at, r, l, m, disc, shade, t: -1, on: true, k: 1, stay: d.stay ?? 8, p: at };
    });
  let k = Math.max(0, (o.from ?? 0) - 1),
    inside = -1,
    breath = 1,
    puff = false;
  const circles = lit.map((d) => ({
    p: d.at,
    r: d.r,
    get on() {
      return d.on;
    },
  }));
  const f0 = L.pace;
  L.moths = [...L.moths, ...circles];
  /* faster than anybody with a child on their back. The easier way: not quite as fast */
  L.pace = () => (s.easy ? 3.9 : 4.5);
  lit.forEach((d, i) => i < k && quench(d, false));
  function quench(d: (typeof lit)[0], loud = true) {
    if (!d.on) return;
    d.on = false;
    d.l.on = false;
    d.l.i = 0;
    (d.l.h.material as any).opacity = 0;
    d.m.mesh.visible = false;
    if (loud) A.sfx('pop', { p: d.at, v: 0.7 });
  }
  if (o.goal) s.goal(o.goal);
  const cueR = { wait: 0, r: 0.5 };
  const offs: (() => void)[] = [];
  offs.push(
    s.hook((dt) => {
      const u = P.pos;
      inside = lit.findIndex((d) => d.on && hyp(d.at, u) < d.r);
      lit.forEach((d, i) => {
        if (!d.on) {
          d.k = damp(d.k, 0, 9, dt);
          d.disc.set(d.k);
          d.shade?.(d.k);
          return;
        }
        if (i === inside && d.t < 0) {
          d.t = 0;
          k = i;
          o.on?.('in', i);
        }
        if (d.t < 0) return;
        /* the last one is a door: it stays on */
        if (i === lit.length - 1) return;
        d.t += dt;
        const left = d.stay * (s.easy ? 1.6 : 1) - d.t;
        if (left < 1.5 && left + dt >= 1.5) {
          A.sfx('bulbping', { p: d.l.p, v: 0.8 });
          tell(o.say?.fails, 1);
        }
        /* about to fail */
        const fl = left < 1.5 && settings.flash ? (Math.sin(d.t * 47) * Math.sin(d.t * 19) > 0.1 ? 0.25 : 1) : left < 1.5 ? left / 1.5 : 1;
        d.l.i = 34 * fl;
        (d.l.h.material as any).opacity = 0.9 * fl;
        d.shade?.(fl);
        d.disc.set(0.35 + 0.65 * fl);
        if ((left <= 0 && !calm(s)) || (i !== inside && hyp(d.at, u) > d.r + 7)) {
          quench(d);
          o.on?.('out', i);
        }
      });
      /* a child on your back */
      if (calm(s)) {
        P.maxV = Math.min(max, v);
        return;
      }
      const sp = P.a?.speed || 0;
      if (sp > 2.7 && !s.easy) breath -= (sp * dt) / far;
      else breath += dt * (sp < 0.4 ? 0.42 : 0.06);
      breath = clamp(breath);
      if (breath <= 0 && !puff) {
        puff = true;
        tell(o.say?.puff, 1);
        A.sfx('breath', { v: 0.5 });
      }
      if (breath > 0.45) puff = false;
      P.maxV = Math.min(max, puff ? 1.9 : v);
      /* it has lost you: when it has counted to three it goes back the way it came */
      if (inside >= 0 && L.beat === 'count' && L.beatT > 2.5) {
        const b = lit[inside],
          prev = inside ? lit[inside - 1].at : L.last,
          a = Math.atan2(prev.x - b.at.x, prev.z - b.at.z),
          R = o.back ?? 12;
        L.walkV = 1.9;
        L.leave(s.up(b.at.x + Math.sin(a) * R, b.at.z + Math.cos(a) * R, 0));
        tell(o.say?.turns, 1);
      } else if (inside >= 0 && L.beat === 'count' && L.beatT > 0.4 && L.beatT < 0.5) tell(o.say?.looks, 0.6);
      else if (L.state === 'hunt' && inside < 0 && hyp(L.pos, u) < 5) tell(o.say?.near, 0);
    }),
  );
  s.cue = {
    busy: false,
    play(how, R) {
      this.busy = false;
      if (how === 'runs' || inside < 0 || inside === lit.length - 1) return;
      const d = lit[inside],
        T = d.stay - d.t,
        gone = L.leaving && hyp(L.pos, d.at) > d.r + (how === 'cares' ? 2.4 : 0.6 + 2.4 * cueR.r);
      if (d.t < 0.05) cueR.r = R();
      this.busy = !(gone && breath > (how === 'cares' ? 0.9 : 0.5)) && T > (how === 'cares' ? 0.9 : 1.4 * cueR.r);
    },
  };
  try {
    await s.until(() => inside === lit.length - 1, {
      k: 'reach',
      p: () =>
        lit[Math.min(lit.length - 1, inside >= 0 ? inside + 1 : Math.max(k, 0) + (lit[Math.max(k, 0)].on && lit[Math.max(k, 0)].t < 0 ? 0 : 1))].at,
      r: 1.2,
    });
  } finally {
    offs.forEach((f) => f());
    s.cue = null;
    P.maxV = max;
    L.pace = f0;
  }
  return {
    lit,
    /** take the lamps away */
    off: () => {
      L.moths = L.moths.filter((m) => !circles.includes(m as any));
      lit.forEach((d) => {
        quench(d, false);
        d.shade?.(0);
        d.disc.off();
      });
    },
  };
}
/** a paper lantern on a short wire, with a candle in it. Gives back how bright it is, 0 to 1 */
function paperLantern(w: World, at: THREE.Vector3) {
  const pts = [0.06, 0.11, 0.165, 0.21, 0.23, 0.235, 0.23, 0.21, 0.165, 0.11, 0.06].map((r, i) => new THREE.Vector2(r, -0.26 + 0.052 * i)),
    m = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), new THREE.MeshBasicMaterial({ map: lantern(), side: THREE.DoubleSide })),
    rim = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), new THREE.MeshBasicMaterial({ color: '#0e0c0a' })),
    c0 = new THREE.Color('#ffffff'),
    t0 = Math.random() * 9;
  m.position.copy(at);
  rim.position.set(0, 0.5, 0);
  m.add(rim);
  w.scene.add(m);
  let k = 1;
  w.ups.push(() => {
    m.material.color.copy(c0).multiplyScalar(0.06 + 1.75 * k);
    m.rotation.z = 0.05 * Math.sin(E.t * 1.3 + t0);
  });
  return (n: number) => (k = n);
}
/** a round patch of light on the ground: as far as the lamp reaches, and no further. The light is the truth */
function pool(w: World, at: THREE.Vector3, r: number, c = '#ffcb84') {
  const g = new THREE.RingGeometry(0.01, r, 44, 7).rotateX(-PI / 2),
    p = g.attributes.position as THREE.BufferAttribute,
    k = new Float32Array(p.count * 3),
    col = new THREE.Color(c);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      d = Math.hypot(x, z) / r,
      e = 0.3 + 0.7 * (1 - d * d * 0.55);
    p.setY(i, w.phys.ground(at.x + x, at.z + z, at.y + 0.4) - at.y + 0.045);
    k.set([col.r * e, col.g * e, col.b * e], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(k, 3));
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.17,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  m.position.copy(at);
  m.renderOrder = 1;
  w.scene.add(m);
  return {
    m,
    set: (k: number) => {
      m.material.opacity = 0.17 * k;
      m.visible = k > 0.02;
    },
    off: () => {
      m.removeFromParent();
      g.dispose();
    },
  };
}
/** a child on somebody's back, arms round the neck, looking behind you. Gives back a function that sets them down */
export function onTheBack(s: Dir, big: Actor, small: Actor) {
  const was = { mode: small.an.mode, par: small.parentAct };
  small.follow = null;
  small.path = [];
  small.parentAct = big;
  small.an.mode = 'sit';
  let t = 0;
  const f = (dt: number) => {
    t += dt;
    const b = big.root.position,
      y = big.yaw,
      up = big.look.h * 0.36 + 0.012 * Math.sin(t * 11) * clamp(big.speed / 3);
    small.root.position.set(b.x - Math.sin(y) * 0.2, b.y + up, b.z - Math.cos(y) * 0.2);
    small.yaw = y;
    small.root.rotation.y = y;
    const h = b.y + big.look.h * 0.78;
    small.an.reach = {
      L: V(b.x + Math.sin(y) * 0.1 + Math.cos(y) * 0.1, h, b.z + Math.cos(y) * 0.1 - Math.sin(y) * 0.1),
      R: V(b.x + Math.sin(y) * 0.1 - Math.cos(y) * 0.1, h, b.z + Math.cos(y) * 0.1 + Math.sin(y) * 0.1),
    };
    const L = s.lamp;
    if (L?.vis && !E.cine) small.lookAt(V(L.pos.x, L.pos.y + 2.4, L.pos.z));
    /* when the picture is too close to show the one, it does not show the other */
    small.root.visible = big.root.visible;
  };
  s.w.ups.push(f);
  return () => {
    s.w.ups = s.w.ups.filter((u) => u !== f);
    small.parentAct = was.par;
    small.an.mode = was.mode === 'sit' ? 'loco' : was.mode;
    small.an.reach = {};
    small.lookAt(null);
    small.root.visible = true;
    const y = big.yaw;
    small.put(big.pos.x + Math.cos(y) * 0.7, big.pos.y, big.pos.z - Math.sin(y) * 0.7, y);
  };
}

// ---- 4. it walks only while you walk
export interface StepsO {
  L: Lamplighter;
  /** its steps are longer than yours: for every metre you walk it walks this many */
  ratio?: number;
  /** how far behind you it begins, and how far it goes back when you stand in the light of a real lamp */
  gap?: number;
  say?: { first?: Said[]; near?: Said[] };
}
/**
 * It walks only while you walk, and its legs are longer. Stand still and look as long as you like; every step in the wrong direction brings
 * it closer. In the light of a real lamp (`L.moths`) it goes back to where it began. Gives back `{ d, off }`
 */
export function stepForStep(s: Dir, o: StepsO) {
  const L = o.L,
    P = E.player,
    ratio = o.ratio ?? 1.22,
    gap = o.gap ?? 9,
    tell = teller(s),
    trail: THREE.Vector3[] = [L.pos.clone()];
  const st = { d: 99, walked: 0, off: () => {} };
  let was = P.pos.clone(),
    moved = 0,
    first = 0;
  L.set('hunt');
  L.state = 'script';
  L.target = P.a?.root || null;
  L.safe = calm(s);
  s.stealth = true;
  const off = s.hook((dt) => {
    if (E.cine || s.failT) return;
    const u = P.pos,
      dm = Math.hypot(u.x - was.x, u.z - was.z);
    if (dm > 1.5) was.copy(u);
    else if (dm > 0.004) {
      moved = damp(moved, dm / dt, 9, dt);
      was.copy(u);
      st.walked += dm;
    } else moved = damp(moved, 0, 16, dt);
    const l = trail.at(-1)!;
    if (hyp(l, u) > 0.7) trail.push(u.clone());
    const light = L.inMoths(u);
    st.d = hyp(L.pos, u);
    L.look.set(u.x, u.y + 1, u.z);
    L.openT = 1;
    if (light) {
      /* it does not wait at the edge: it goes and stands where the dark is, and begins again from there */
      if (st.d < gap + light.r) {
        const a = Math.atan2(L.pos.x - light.p.x, L.pos.z - light.p.z);
        L.path = [s.up(L.pos.x + Math.sin(a) * 2, L.pos.z + Math.cos(a) * 2, 0)];
        L.walkV = 2.4;
      } else L.path = [];
      L.hotT = 0.2;
      return;
    }
    /* along your own footprints: it does not know a shorter way, and it is never stuck behind a house */
    while (trail.length > 1 && hyp(trail[0], L.pos) < 0.8) trail.shift();
    const near = trail.reduce((b, q, i) => (hyp(q, L.pos) < hyp(trail[b], L.pos) ? i : b), 0);
    trail.splice(0, near);
    const far = smooth(16, 24, st.d);
    L.walkV = moved > 0.25 ? moved * lerp(ratio, 2.4, far) * (s.easy ? 0.85 : 1) : 0;
    if (calm(s) && st.d < 3) L.walkV = 0;
    L.path = L.walkV > 0.1 ? trail.slice(0, 3).map((q) => q.clone()) : [];
    L.hotT = 0.4 + 0.6 * smooth(9, 3, st.d);
    if (st.walked > 3 && !first) {
      first = 1;
      tell(o.say?.first);
    }
    if (st.d < 4) tell(o.say?.near, 0);
    A.tension = clamp(1.15 - st.d / 12);
    if (st.d < 1.35 && !calm(s)) s.fail('lamp');
  });
  st.off = off;
  return st;
}
/** a lamp in the street that is real, or not. `post` in ep8.ts makes them */
export interface Post {
  p: THREE.Vector3;
  /** real ones have moths, always */
  real: boolean;
  on: boolean;
  /** how near is too near, for one that is not real (2.3 m) */
  r?: number;
}
/**
 * Only the lamps that have moths. Go to the real one: the others go dark, and in its light nothing can happen to you. A lamp without moths
 * is not a lamp: whoever walks into its light is caught. Comes back when you stand at the real one
 */
export async function realLamp(s: Dir, L: Lamplighter | null, posts: Post[], o: { goal?: string; r?: number; at?: P3; end?: number } = {}) {
  const P = E.player,
    r = o.r ?? 3,
    good = posts.find((q) => q.real)!,
    circle = {
      p: good.p,
      r,
      get on() {
        return good.on;
      },
    };
  if (L) L.moths = [...L.moths.filter((m) => m.on), circle];
  const off = s.hook(() => {
    if (E.cine || s.failT) return;
    for (const q of posts) if (!q.real && q.on && hyp(q.p, P.pos) < (q.r ?? 2.3)) s.fail('light');
  });
  let pick: Post | null = null,
    look = 0;
  s.cue = {
    busy: false,
    to: null,
    play(how, R, dt) {
      const l = posts.filter((q) => q.on);
      pick ??= how === 'cares' || (how === 'person' && R() < 0.7) ? good : l[Math.floor(R() * l.length)];
      /* whoever takes the time sees from half way that there is nothing round it */
      if (how === 'person' && !pick.real && hyp(pick.p, P.pos) < 6 && (look += dt) > 0.5 + R()) pick = good;
      this.to = pick.p;
    },
  };
  try {
    await s.go(o.goal ?? 'Go to the light with the moths', o.at ? s.pt(o.at) : good.p, o.end ?? 1.9);
  } finally {
    off();
    s.cue = null;
  }
}

// ---- 5. stand still while it is bright
export interface DarkO {
  /** how long each lasts, in seconds: a random time between the two */
  dark?: [number, number];
  bright?: [number, number];
  /** a warning comes this long before it gets bright */
  warn?: number;
  /** how bright it is, 0 to 1, every frame: move your own lamps with it */
  light?: (k: number) => void;
  /** somebody moved while it was bright. n: how often in a row. The third time is one too many (`max`) */
  seen?: (n: number) => void;
  max?: number;
  /** true for somebody who is out of sight: behind a row of seats */
  hidden?: () => boolean;
  why?: string;
}
/**
 * Go while it is dark, stand still while it is bright. A click, and half a second later it is bright. Whoever moves then is looked at: heads
 * turn. Three times and it is over. Turn it round with `bright` and `dark` as you like
 */
export function whileDark(s: Dir, o: DarkO = {}) {
  const P = E.player,
    [d0, d1] = o.dark || [2.2, 3.8],
    [b0, b1] = o.bright || [1.8, 3.4],
    warn = o.warn ?? 0.55,
    st = { bright: false, k: 0, t: 0, n: 0, moving: 0, off: () => {} };
  let left = d1,
    clicked = false,
    was = P.pos.clone(),
    react = 0.2;
  const off = s.hook((dt) => {
    if (E.cine || s.failT) return;
    left -= dt;
    st.t += dt;
    if (!st.bright && left < warn && !clicked) {
      clicked = true;
      A.sfx('relay', { v: 0.8 });
    }
    if (left <= 0) {
      st.bright = !st.bright;
      st.t = 0;
      clicked = false;
      left = st.bright ? lerp(b0, b1, Math.random()) : lerp(d0, d1, Math.random()) * (s.easy ? 1.5 : 1);
    }
    st.k = damp(st.k, st.bright ? 1 : 0, st.bright ? 14 : 7, dt);
    o.light?.(st.k * (st.bright ? 0.93 + 0.07 * Math.sin(E.t * 40) : 1));
    const v = Math.hypot(P.pos.x - was.x, P.pos.z - was.z) / dt;
    was.copy(P.pos);
    if (st.bright && st.t > (s.easy ? 0.7 : 0.35) && v > 0.35 && v < 9 && !o.hidden?.() && !P.hidden) st.moving += dt;
    else st.moving = Math.max(0, st.moving - dt * 0.5);
    if (st.moving > 0.3) {
      st.moving = -0.9;
      st.n++;
      A.sfx('strain', { v: 0.6 });
      o.seen?.(st.n);
      if (st.n >= (o.max ?? 3) && !calm(s)) s.fail(o.why || 'light');
    }
    /* a good stretch wipes it off again */
    if (!st.bright && st.t > 0.4 && left < 0.1 && st.n > 0 && st.moving <= 0) st.n = Math.max(0, st.n - 0.5);
  });
  s.cue = {
    busy: false,
    play(how, R) {
      if (how === 'runs') return void (this.busy = false);
      if (!st.bright && !clicked) react = how === 'cares' ? 0.1 : 0.15 + R() * 0.7;
      this.busy = (clicked && warn - left > react) || (st.bright && st.t + warn > react);
    },
  };
  st.off = () => {
    off();
    s.cue = null;
  };
  return st;
}

// ---- things in the way, to look at
/** a chain between two posts, with a tin sign on it. `lowChain` makes it matter */
export function chainProp(w: World, a: number[], b: number[], o: { h?: number; sign?: string; sub?: string } = {}) {
  const A0 = V(a[0], w.phys.ground(a[0], a[2], a[1] + 0.5), a[2]),
    B0 = V(b[0], w.phys.ground(b[0], b[2], b[1] + 0.5), b[2]),
    h = o.h ?? 1.12,
    L = A0.distanceTo(B0),
    n = Math.round(L / 0.072),
    g = new THREE.TorusGeometry(0.03, 0.0085, 5, 9).scale(1.45, 1, 1),
    m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#8f948e', roughness: 0.45, metalness: 0.75 }), n),
    q = new THREE.Object3D(),
    y = (u: number) => lerp(A0.y, B0.y, u) + h - 0.2 * Math.sin(u * PI) ** 0.9,
    yaw = Math.atan2(-(B0.z - A0.z), B0.x - A0.x),
    p = new Builder();
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    q.position.set(lerp(A0.x, B0.x, u), y(u), lerp(A0.z, B0.z, u));
    q.rotation.set(0, yaw, 0);
    q.rotateZ(Math.atan2(y(u + 0.01) - y(u - 0.01), L * 0.02));
    q.rotateX(i % 2 ? PI / 2 : 0);
    q.updateMatrix();
    m.setMatrixAt(i, q.matrix);
  }
  m.castShadow = true;
  w.scene.add(m);
  for (const e of [A0, B0]) {
    p.use(mat('metal', { rough: 0.7 }), '#b8a050');
    p.cyl(e.x, e.y, e.z, 0.05, 0.045, h + 0.1, 9);
    p.use(mat('concrete'), '#9a9c94');
    p.cyl(e.x, e.y, e.z, 0.17, 0.14, 0.13, 10);
  }
  if (o.sign) {
    p.push()
      .t((A0.x + B0.x) / 2, y(0.5) - 0.17, (A0.z + B0.z) / 2)
      .ry(yaw);
    board(p, 0, 0, 0.012, 0.62, 0.3, o.sign, { bg: '#c9b23c', fg: '#1d1b14', sub: o.sub, age: 2, frame: null });
    p.pop();
  }
  p.build(w.scene);
  return m;
}
/** a low steel gate across the way that has jammed half open: `at` is the middle of the gap, `l` and `r` how far the bars go to either side */
export function gateProp(w: World, at: number[], yaw: number, o: { l?: number; r?: number; gap?: number; h?: number } = {}) {
  const p = new Builder(),
    gap = (o.gap ?? 0.62) / 2,
    h = o.h ?? 1.18,
    y = w.phys.ground(at[0], at[2], at[1] + 0.5);
  p.push().t(at[0], y, at[2]).ry(yaw);
  /* the leaves hang a little askew: one has dropped off its hinge */
  for (const [s, L, dip] of [
    [1, o.l ?? 3, 0],
    [-1, o.r ?? 3, 0.05],
  ]) {
    const a = s * gap,
      b = s * (gap + L);
    p.use(mat('metal', { rough: 0.7 }), '#8f9c94');
    for (const k of [0.14, 0.5, 0.86]) p.bar(a, h * k - dip, 0, b, h * k, 0, 0.022, 7);
    p.bar(a, 0.05 - dip, 0, a, h - dip, 0, 0.03, 8);
    for (let i = 1; i < Math.round(L / 0.55); i++) {
      const x = a + ((b - a) * i) / Math.round(L / 0.55);
      p.bar(x, h * 0.14 - dip * (1 - i / 9), 0, x, h * 0.86, 0, 0.012, 5);
    }
    p.bar(a, h * 0.14 - dip, 0, b, h * 0.86, 0, 0.014, 5);
    p.use(mat('metal', { rough: 0.7 }), '#c2a63c');
    p.bar(b, 0, 0, b, h + 0.24, 0, 0.055, 9);
  }
  p.use(mat('metal', { rough: 0.6 }), '#a8322a');
  p.box(gap + 0.55, h * 0.55, 0.03, 0.42, 0.26, 0.012);
  p.pop();
  return p.build(w.scene);
}
