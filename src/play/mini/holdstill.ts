// WREN. Be a dummy. Somebody comes into the History Room, and the only place to be is the glass schoolroom, among the figures, with the school bell in
// a raised hand. The bell wants to ring, breath shows on the glass, a moth sits down on her nose. In the 3D view, not in a panel: the clapper is the
// meter for the hand, the glass is the meter for the breath, and his head tells you when it matters.
import * as THREE from 'three';
import { E, settings } from '../../core/engine';
import { A } from '../../core/audio';
import { V, clamp, damp, lerp, noise2, rng, smooth, PI, TAU } from '../../core/util';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { oneMoth } from '../../story/kit';
import { ui } from '../../ui/ui';
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import { bump, on, snd, tell } from './bench';
type At = THREE.Vector3 | number[] | string;
export interface HoldStillOpts {
  /** who comes, looks and reads */
  reader: Actor;
  /** who holds still. Whoever is being played, if you do not say */
  who?: Actor;
  /** where he stands to read: 1.6 m in front of her, if you do not say */
  at?: At;
  /** where he comes in, and goes out again. Without it he is there already, and stays */
  from?: At;
  /** where he goes in the end, if not back to where he came from */
  to?: At;
  /** the one with the feather duster. She explains away what he hears, and dusts everybody in the end */
  keeper?: Actor;
  /** a name for her, if her voice has none */
  keeperName?: string;
  /** where she stands to dust the girl. If her arm is too short for that she comes closer */
  dustAt?: At;
  /** a door in the glass: the keeper opens it when she gets there, and shuts it when she has done */
  door?: { open(): unknown; close(): unknown };
  /** the figures that really are plaster (their heads), from left to right. He counts them, she dusts them */
  others?: At[];
  /** how far the glass is in front of her nose: breath shows on it. false: there is no glass */
  glass?: number | false;
  /** false: her hand is empty, and shakes. A thing: the bell that belongs to the room. It is gone from there as long as she holds one */
  bell?: boolean | THREE.Object3D;
  /** what stands on the label, a line at a time */
  label?: string[];
  /** he counts the figures after this line (0 is the first); -1 never */
  count?: number;
  /** what he says to her, when he has read enough */
  quiet?: string[];
  /** what the keeper says the first, the second, the third time he hears or sees something */
  cover?: string[];
  /** the keeper, dusting: to the figures; about her if nothing rang; about her if it did; when she sneezes; on her way out */
  words?: { hello?: string; good?: string; rang?: string; bless?: string; bye?: string };
  /** false: no moth, and no sneeze */
  moth?: boolean;
  /** 1 as it should be, 0.5 for somebody with a cold hand */
  hard?: number;
  /** he looks at her: the first time, the second time */
  onLook?: (n: number) => void;
  onRing?: (n: number) => void;
  /** he has noticed something, and the keeper has an answer */
  onCover?: (n: number) => void;
  onMoth?: () => void;
  /** she could not hold it. The big one at the end does not count */
  onSneeze?: () => void;
  onQuiet?: () => void;
  onDust?: () => void;
}
export interface HoldStillOut {
  /** how often the bell was heard */
  rang: number;
  /** how often he saw breath on the glass */
  breaths: number;
  sneezed: boolean;
  /** how often somebody had to explain it away */
  covers: number;
  /** nothing at all: a better dummy than the dummies */
  perfect: boolean;
  secs: number;
}
const LABEL = [
    '"A schoolroom in Old Marrow, the spring of 1951."',
    '"The bell is real. The children are plaster."',
    '"Three pupils, waiting for their teacher."',
  ],
  QUIET = ['I *did* count.', 'I should like you to know that I counted.'],
  COVER = ["That's only the wind. It comes in to read the labels.", 'Dust. Every afternoon at four.', 'That one never could sit still.'],
  NUMBERS = ['One.', 'Two.', 'Three.', 'Four.', 'Five.'];
type View = 'wide' | 'front' | 'face' | 'his' | 'dust';
export class HoldStill {
  t = 0;
  bot = false;
  /** where the bell leans, -1 to 1. It rings a little before that */
  x = 0;
  /** breath left, 1 to 0; on the glass, 0 to 1; what he suspects, 0 to 1; the sneeze, 0 to 1 */
  air = 1;
  fog = 0;
  sus = 0;
  itch = 0;
  /** what his eyes are on */
  eyes: 'away' | 'label' | 'her' | THREE.Vector3 = 'away';
  /** what the scene is doing: come, read, moth, quiet, dust */
  st = 'come';
  private v = 0;
  private live = false;
  private held = false;
  /** for people who cannot keep a key down (`settings.press`): one press holds her breath until he looks away, or until the next one */
  latch = false;
  private tapped = false;
  private her = false;
  private holdT = 0;
  private gasp = 0;
  private cyc = 0;
  private clap = { a: 0, v: 0, hot: 0 };
  private eyesT = 0;
  private alarm = 0;
  private caught = false;
  private looks = 0;
  private kick = 0;
  private push = 0;
  private tick = 0;
  private beat = 0;
  private tt = -1;
  private surge = 0;
  private sn = { t: 9, k: 0 };
  private an0 = 0;
  private hpNow = V();
  private out: HoldStillOut = { rang: 0, breaths: 0, sneezed: false, covers: 0, perfect: true, secs: 0 };
  private offs: (() => void)[] = [];
  private view: View = 'wide';
  private cp = V();
  private cl = V();
  private cf = 40;
  private cutNow = true;
  private touch = { id: -1, x: 0, dx: 0 };
  private mx0 = -1;
  private mouseHeld = false;
  // the place
  private who: Actor;
  private f = V();
  private r = V();
  /** her head, as it was when she stopped moving */
  private hp = V();
  private spot = V();
  private nose = V();
  private lapel = V();
  private base = 0;
  private lean = 0;
  private bell: { g: THREE.Group; c: THREE.Object3D } | null = null;
  private pane: THREE.Mesh | null = null;
  private moth: ReturnType<typeof oneMoth> | null = null;
  private mothOn: 'air' | 'nose' | 'coat' = 'air';
  private duster: THREE.Group | null = null;
  private dab: THREE.Vector3 | null = null;
  private miss = V();
  /** where the keeper stands when she dusts, and what she was doing before */
  private near = V();
  private coming: Promise<void> | null = null;
  private seat = { p: V(), yaw: 0, back: () => {} };
  private motes: { m: THREE.Points; v: Float32Array; t: number } | null = null;
  private dead = false;
  constructor(
    public s: Dir,
    public o: HoldStillOpts,
  ) {
    this.who = o.who ?? E.player.a!;
  }
  auto() {
    this.bot = true;
  }
  run(): Promise<HoldStillOut> {
    this.start();
    return this.script().then(() => {
      this.out.secs = Math.round(this.t);
      this.out.perfect = !this.out.rang && !this.out.breaths && !this.out.sneezed;
      return this.out;
    });
  }
  // ---- setting up
  private start() {
    const { who, s, o } = this,
      R = o.reader,
      H = who.look.h;
    who.root.updateWorldMatrix(true, true);
    who.root.getWorldDirection(this.f).setY(0).normalize();
    this.r.set(-this.f.z, 0, this.f.x);
    who.headPos(this.hp);
    if (o.at) this.spot.copy(s.pt(o.at));
    else {
      this.spot.copy(who.pos).addScaledVector(this.f, 1.6);
      this.spot.y = s.w.phys.ground(this.spot.x, this.spot.z, who.pos.y + 0.5);
    }
    this.nose.copy(front(who, 'head', 0, noseY(who), 0.05));
    this.lapel.copy(front(R, 'chest', 0.062 * R.look.h, R.B.J.chest.y + 0.075 * R.look.h, 0.03));
    if (o.keeper) this.place(o.keeper);
    who.drop('R');
    who.an.carry = '';
    who.an.gesture = '';
    who.expr('worried');
    who.lookAt(this.hp.clone().addScaledVector(this.f, 4));
    if (o.bell !== false) {
      this.bell = schoolBell();
      this.take(who, this.bell.g);
      const b = o.bell;
      if (typeof b === 'object') {
        b.visible = false;
        this.offs.push(() => (b.visible = true));
      }
    }
    rouse(R);
    this.an0 = who.an.t;
    if (o.glass !== false) {
      this.pane = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: breath(), transparent: true, opacity: 0, depthWrite: false, color: '#c9c6ba' }),
      );
      this.pane.renderOrder = 6;
      s.w.scene.add(this.pane);
    }
    this.offs.push(s.hook((dt) => this.step(dt)));
    const late = (dt: number) => this.late(dt);
    E.late.push(late);
    this.offs.push(() => (E.late = E.late.filter((f) => f !== late)));
    /* one thumb does both: it lies on the glass while she holds her breath, and it slides to keep the hand steady */
    const dn = (e: PointerEvent) => {
        if (settings.press && this.touch.id < 0) this.tapped = true;
        if (e.pointerType === 'mouse') this.mouseHeld = e.button === 0;
        else if (this.touch.id < 0) this.touch = { id: e.pointerId, x: e.clientX, dx: 0 };
      },
      mv = (e: PointerEvent) => {
        if (e.pointerId !== this.touch.id) return;
        this.touch.dx += e.clientX - this.touch.x;
        this.touch.x = e.clientX;
      },
      up = (e: PointerEvent) => {
        if (e.pointerType === 'mouse') this.mouseHeld = false;
        else if (e.pointerId === this.touch.id) this.touch.id = -1;
      },
      L: [string, any][] = [
        ['pointerdown', dn],
        ['pointermove', mv],
        ['pointerup', up],
        ['pointercancel', up],
      ];
    for (const [n, h] of L) addEventListener(n, h, true);
    this.offs.push(() => L.forEach(([n, h]) => removeEventListener(n, h, true)));
  }
  stop() {
    if (this.dead) return;
    this.dead = true;
    for (const f of this.offs) f();
    this.offs = [];
    const { who, o } = this;
    if (this.bell) who.drop('R');
    if (this.duster) o.keeper?.drop('R');
    this.pane?.removeFromParent();
    this.motes?.m.removeFromParent();
    this.moth?.off();
    who.an.reach = {};
    who.an.breathe = 1;
    who.lookAt(null);
    who.expr('neutral');
    o.reader.an.hunch = 0;
    o.reader.an.reach = {};
    if (o.keeper) o.keeper.an.reach = {};
    E.pool.face.i = 0;
    A.tension = 0;
    ui.hintOff();
  }
  /** into the right hand. Fingers that can close do it */
  private take(a: Actor, o: THREE.Object3D) {
    a.B.bones.haR.add(o);
    a.held.R = o;
    (a as any).grip?.();
  }
  private cut(v: View) {
    this.view = v;
    this.cutNow = true;
  }
  // ---- what happens
  private async script() {
    const { s, o, who } = this,
      R = o.reader,
      label = o.label ?? LABEL,
      say = (id: string, t: string, q: any = {}) => s.say(id, t, q);
    this.teach();
    await s.wait(0.7);
    this.live = true;
    if (o.from) {
      const p = s.pt(o.from);
      R.put(p.x, p.y, p.z, Math.atan2(this.spot.x - p.x, this.spot.z - p.z));
      snd.clunk({ v: 0.5, r: 0.8 });
    }
    if (R.pos.distanceTo(this.spot) > 0.3) await this.go(R, this.spot, 1.15);
    R.face(Math.atan2(who.pos.x - this.spot.x, who.pos.z - this.spot.z));
    this.base = 1;
    this.view = 'front';
    this.st = 'read';
    await s.wait(0.7);
    await this.gaze(1.5);
    const n = o.count ?? (o.others?.length ? label.length - 1 : -1);
    for (const [i, t] of label.entries()) {
      this.eyes = 'label';
      await s.wait(0.35);
      await say(R.id, t);
      if (i === n) await this.count();
      const last = i === label.length - 1;
      if (last && o.moth !== false) break;
      await this.gaze(1.7 + 0.35 * i);
      await this.mend();
    }
    if (o.moth !== false) await this.tickle();
    await this.mend();
    /* the part that is not a game. Nothing can go wrong in it */
    this.live = false;
    if ((o.quiet ?? QUIET).length) {
      this.st = 'quiet';
      this.eyes = 'her';
      await s.wait(0.8);
      this.cut('his');
      o.onQuiet?.();
      await s.wait(1);
      const q = o.quiet ?? QUIET;
      for (const [i, t] of q.entries()) {
        if (i === q.length - 1 && this.pane)
          R.an.reach.R = this.hp
            .clone()
            .addScaledVector(this.f, this.glass() + 0.035)
            .addScaledVector(this.r, 0.16)
            .setY(this.hp.y - 0.05);
        await say(R.id, t, { sad: true, after: i === q.length - 1 ? 1.5 : 0.6 });
      }
      R.an.reach = {};
    }
    const out = o.to ?? o.from;
    if (out) {
      this.eyes = 'away';
      this.base = 0;
      await s.wait(0.5);
      let gone = false,
        t = 0;
      const go = this.go(R, s.pt(out), 1.05).then(() => {
        gone = true;
        if (this.dead) return;
        R.root.visible = false;
        this.offs.push(() => (R.root.visible = true));
      });
      s.bg(go);
      if (o.keeper) this.fetch(o.keeper);
      await s.wait(1.1);
      this.cut('wide');
      await s.until(() => gone || (t += E.dt) > (o.keeper ? 2.6 : 5));
    }
    if (o.keeper) await this.dusting();
  }
  /** where the keeper is going to stand: at the girl's left shoulder, no nearer to the glass than a person is wide, and near enough for her arm */
  private place(K: Actor) {
    const { o, who, s } = this,
      n = this.at(this.nose, 'head', 0),
      p = this.near.copy(
        o.dustAt
          ? s.pt(o.dustAt)
          : who.pos
              .clone()
              .addScaledVector(this.r, -0.6)
              .addScaledVector(this.f, o.glass === false ? 0.35 : clamp(this.glass() - 0.32, -0.1, 0.35)),
      ),
      d = Math.hypot(p.x - n.x, p.z - n.z),
      far = 0.5 * K.look.h;
    if (d <= far) return;
    p.set(lerp(n.x, p.x, far / d), p.y, lerp(n.z, p.z, far / d));
    p.y = s.w.phys.ground(p.x, p.z, p.y + 0.5);
  }
  /** she comes while he goes, so that nobody waits for her */
  private fetch(K: Actor) {
    const n = this.at(this.nose, 'head', 0);
    this.seat = { p: K.pos.clone(), yaw: K.yaw, back: rouse(K) };
    const p = this.near.clone();
    /* a door wants to be opened first, from where it cannot hit her */
    if (this.o.door) p.addScaledVector(V(p.x - n.x, 0, p.z - n.z).normalize(), 0.75);
    this.coming = this.go(K, p, 1.1, 5);
  }
  /** he looks at her for so long, and a little longer when he has a reason */
  private async gaze(d: number) {
    this.eyes = 'her';
    this.looks++;
    this.o.onLook?.(this.looks);
    if (this.looks === 1) this.teach();
    let t = 0;
    const want = this.s.fast ? 0.1 : d;
    await this.s.until(() => (t += E.dt) > want + this.sus * 0.9 || this.caught);
  }
  /** one, two, three. He looks at each of them, and then at her, and does not say it */
  private async count() {
    const { s, o } = this;
    for (const [i, p] of (o.others ?? []).slice(0, 5).entries()) {
      const q = s.pt(p).clone();
      if (typeof p === 'string' || (Array.isArray(p) && p.length < 3)) q.y += 1.2;
      this.eyes = q;
      await s.wait(0.5);
      await s.say(o.reader.id, NUMBERS[i], { after: 0.1, dur: 0.9 });
    }
    this.sus = Math.max(this.sus, 0.2);
    await this.gaze(2.6);
    await this.mend();
  }
  /** he has heard something, or seen something. Somebody has an answer to that */
  private async mend() {
    if (!this.caught) return;
    const { s, o } = this,
      R = o.reader,
      n = this.out.covers++;
    this.caught = false;
    this.live = false;
    this.eyes = 'her';
    this.sus = 1;
    await s.wait(0.9);
    this.eyes = this.spot
      .clone()
      .addScaledVector(this.r, 3)
      .setY(this.spot.y + 1.5);
    const c = o.cover ?? COVER;
    if (o.keeper) await s.say(o.keeper.id, c[Math.min(n, c.length - 1)], { name: o.keeperName });
    else {
      /* it is a town hall. It has radiators */
      for (let i = 0; i < 4; i++) {
        snd.clunk({ v: 0.7 - i * 0.1, r: 1.1 + 0.1 * (i % 2) });
        await s.wait(0.22);
      }
      await s.say(R.id, 'Radiators.');
    }
    o.onCover?.(n + 1);
    this.sus = 0.1;
    this.alarm = 0;
    this.live = true;
    await s.wait(0.3);
  }
  private async tickle() {
    const { s, o, who } = this,
      w = s.w,
      p0 = this.spot
        .clone()
        .addScaledVector(this.r, 0.7)
        .setY(this.hp.y + 0.85);
    this.st = 'moth';
    const m = (this.moth = oneMoth(w, p0, 0.62));
    /* he follows it with his eyes, all the way to her nose */
    this.eyes = m.g.position;
    A.sfx('moth', { v: 0.7, p: p0 });
    const g = this.hp.clone().addScaledVector(this.f, 0.34);
    this.view = 'face';
    await this.until(
      m.go(
        [
          g
            .clone()
            .addScaledVector(this.r, 0.34)
            .setY(g.y + 0.3),
          g
            .clone()
            .addScaledVector(this.r, -0.2)
            .setY(g.y + 0.12),
          this.at(this.nose, 'head', 0.02),
        ],
        s.fast ? 0.1 : 2.6,
      ),
    );
    this.mothOn = 'nose';
    this.eyes = 'her';
    m.fly = false;
    m.h.visible = false;
    o.onMoth?.();
    this.teach();
    this.tt = 0;
    const long = s.fast ? 0.2 : 8.2;
    await s.until(() => this.itch >= 1 || this.tt > long);
    this.tt = -1;
    const lost = this.itch >= 1;
    this.surge = 0;
    /* it has seen what it came for. It goes to somebody who holds as still as she does */
    this.mothOn = 'air';
    m.fly = true;
    m.h.visible = true;
    if (!lost) this.eyes = m.g.position;
    if (lost) {
      this.achoo(0.35);
      this.out.sneezed = true;
      this.caught = true;
      o.onSneeze?.();
    }
    A.sfx('moth', { v: 0.6, p: this.hp });
    const over = this.hp
        .clone()
        .addScaledVector(this.f, 0.7)
        .setY(this.hp.y + 0.7),
      fly = m.go([over, this.at(this.lapel, 'chest', 0.02, o.reader)], s.fast ? 0.1 : 2.2);
    who.expr('neutral');
    await s.wait(lost ? 0.5 : 0.8);
    this.view = 'front';
    await this.until(fly);
    this.itch = 0;
    this.mothOn = 'coat';
    m.fly = false;
    this.eyes = this.at(this.lapel, 'chest', 0, o.reader);
    await s.wait(1.1);
  }
  private async dusting() {
    const { s, o, who } = this,
      K = o.keeper!,
      say = (t?: string) => (t ? s.say(K.id, t, { name: o.keeperName }) : s.wait(0)),
      W = {
        hello: 'Good afternoon, children.',
        good: 'Now *that* one has good posture.',
        rang: 'They fidget. It comes on around four.',
        bless: 'Bless you.',
        bye: 'We close at five.',
        ...o.words,
      };
    this.st = 'dust';
    if (!this.coming) this.fetch(K);
    o.onDust?.();
    this.duster = featherDuster();
    K.empty();
    this.take(K, this.duster);
    this.cut('dust');
    s.bg(say(W.hello));
    await this.coming;
    if (o.door) {
      K.face(Math.atan2(who.pos.x - K.pos.x, who.pos.z - K.pos.z));
      o.door.open();
      /* and with it goes the glass that she has breathed on */
      if (this.pane) this.pane.visible = false;
      await s.wait(0.55);
      await this.go(K, this.near, 0.8);
    }
    K.face(Math.atan2(who.pos.x - K.pos.x, who.pos.z - K.pos.z));
    await s.wait(0.25);
    /* the shoulder, the bell, the shoulder */
    const near = (a: number, b: number) =>
      this.hp
        .clone()
        .addScaledVector(this.r, a)
        .addScaledVector(this.f, 0.08)
        .setY(this.hp.y + b);
    this.dab = near(-0.16, -0.24);
    s.bg(say(this.out.rang || this.out.sneezed ? W.rang : W.good));
    await s.wait(1.5);
    this.dab = near(0.1, 0.16);
    await s.wait(0.9);
    /* and the nose */
    this.view = 'face';
    this.dab = this.at(this.nose, 'head', 0.03);
    this.itch = 0.6;
    this.live = false;
    if (!this.bot) ui.hint(this.rows([['use', 'Let go, and sneeze']], [['Finger up', 'Sneeze']], [['use', 'Let go, and sneeze']]), 3);
    let t = 0;
    await s.until(() => {
      t += E.dt;
      this.itch = Math.min(1, this.itch + E.dt * 0.4);
      this.surge = this.itch;
      return t > (s.fast ? 0.1 : this.held ? 4 : 1.5);
    });
    this.surge = 0;
    this.itch = 0;
    this.dab = null;
    this.cut('dust');
    this.achoo(1);
    K.lookAt(this.hp);
    /* nothing in the room moves. Least of all the one with the duster */
    await s.wait(1.5);
    await say(W.bless);
    await s.wait(0.5);
    K.lookAt(null);
    const { p, yaw, back } = this.seat;
    /* to her chair, and what she was doing there; unless the scene has something else for her by then */
    s.bg(
      this.go(K, p, 1).then(() => {
        if (Math.hypot(K.pos.x - p.x, K.pos.z - p.z) > 0.3) return;
        K.put(p.x, p.y, p.z, yaw);
        back();
      }),
    );
    await s.wait(1.2);
    o.door?.close();
    await say(W.bye);
    await s.wait(0.2);
  }
  /**
   * To a place, and not only to somewhere near it: paths end on a grid of half a metre. Somebody behind a desk, where no path begins, starts beside it.
   * `secs`: who has farther to go than that has gone most of the way already, if nobody can see it
   */
  private go(a: Actor, to: THREE.Vector3, v: number, secs = 1e9): Promise<void> {
    const P = this.s.w.phys,
      p = a.pos.clone(),
      way = (q: THREE.Vector3) => {
        const l = P.path(q, to, 0.26, 12000);
        return l && l.length > 1 ? l.slice(1) : null;
      },
      put = (q: THREE.Vector3, n: THREE.Vector3) => a.put(q.x, P.ground(q.x, q.z, q.y + 0.5), q.z, Math.atan2(n.x - q.x, n.z - q.z));
    let l = way(p);
    const boxed = !l && flat(p, to) > 1.2;
    if (boxed)
      for (const d of [0.7, 1.1, 1.5, 2]) {
        for (let i = 0; i < 12; i++) {
          const q = p.clone().add(V(d * Math.sin((i * TAU) / 12), 0, d * Math.cos((i * TAU) / 12))),
            c = q.clone();
          P.resolve(c, 0.26, 1.2);
          const m = flat(c, q) < 0.02 && Math.abs(P.ground(q.x, q.z, p.y + 0.3) - p.y) < 0.3 ? way(q) : null;
          if (m && (!l || long([q, ...m]) < long(l))) l = [q, ...m];
        }
        if (l) break;
      }
    const all = [p, ...(l ?? []), to.clone()];
    let left = v * secs,
      i = all.length - 1;
    for (; i > 0 && flat(all[i], all[i - 1]) < left; i--) left -= flat(all[i], all[i - 1]);
    if (i > 0) {
      const at = all[i].clone().lerp(all[i - 1], left / flat(all[i], all[i - 1]));
      if (this.unseen(p) && this.unseen(at)) {
        put(at, all[i]);
        return this.s.walk(a, all.slice(i), v);
      }
    }
    if (boxed && l && this.unseen(p) && this.unseen(l[0])) put(l.shift()!, l[0] ?? to);
    return this.s.walk(a, [...(l ?? []), to.clone()], v);
  }
  /** not in the picture, or behind a wall */
  private unseen(p: THREE.Vector3) {
    const c = E.cam.position,
      q = p.clone().setY(p.y + 1.1),
      d = q.clone().sub(c),
      L = d.length(),
      n = q.project(E.cam);
    return n.z > 1 || Math.abs(n.x) > 1.25 || Math.abs(n.y) > 1.6 || this.s.w.phys.ray(c, d.normalize(), L, true) < L - 0.3;
  }
  /** wait for something of the kit that does not know about scenes that end */
  private until(p: Promise<void>) {
    return this.s.p<void>((res) => {
      p.then(() => res());
    });
  }
  private rows(kb: [string, string][], touch: [string, string][], pad: [string, string][]) {
    return E.input.dev === 'touch' ? touch : E.input.dev === 'pad' ? pad : kb;
  }
  private teach() {
    if (this.bot) return;
    const b = this.o.bell === false ? 'Keep your hand still' : 'Keep the bell still';
    ui.hint(
      this.rows(
        [
          ['Mouse', b],
          ['use', 'Hold your breath'],
        ],
        [
          ['Slide', b],
          [settings.press ? 'Tap' : 'Press and hold', 'Hold your breath'],
        ],
        [
          ['Left stick', b],
          ['use', 'Hold your breath'],
        ],
      ),
      8,
    );
  }
  // ---- every step, before anybody moves
  private step(dt: number) {
    const { who, o } = this,
      R = o.reader,
      i = E.input,
      hard = (o.hard ?? 1) * (settings.story ? 0.6 : 1) * Math.pow(0.72, this.out.covers);
    this.t += dt;
    this.eyesT = this.eyes === 'her' ? this.eyesT + dt : 0;
    this.alarm = Math.max(0, this.alarm - dt);
    const sees = this.live && ((this.eyes === 'her' && this.eyesT > 0.45) || this.alarm > 0);
    // --- the hand
    let px = 0,
      stick = i.mx;
    if (i.dev === 'pad') stick = clamp(i.mx + clamp(i.lx / (dt * 3.1 * i.sens || 1), -1, 1), -1, 1);
    else if (i.dev === 'touch') px = this.touch.dx * 1.9;
    else if (i.locked) px = i.lx / (0.0023 * i.sens);
    else if (this.mx0 >= 0) px = i.mouse.x - this.mx0;
    this.mx0 = i.mouse.x;
    this.touch.dx = 0;
    if (i.dev === 'touch' && this.touch.id >= 0) stick = 0;
    this.kick *= Math.exp(-dt * 5);
    if (this.live && !this.bot) {
      /* a thumb that is not there cannot help: while she breathes, the bell hangs by itself */
      const free = i.dev === 'touch' && this.touch.id < 0,
        calm = this.held || free ? 0.5 : 1,
        tired = 1 + 0.6 * smooth(5, 45, this.t),
        a =
          (free ? -1.2 : 1.9 * hard) * this.x +
          (noise2(this.t * 0.8, 3.3) - 0.5) * 7 * tired * calm * hard +
          (noise2(this.t * 3.1, 9.1) - 0.5) * 4 * calm * hard +
          this.kick * hard;
      this.v = (this.v + a * dt) * Math.exp(-1.4 * dt);
      /* the other muscles hold on while she corrects it */
      this.push = damp(this.push, stick, 14, dt);
      if (px || Math.abs(this.push) > 0.12) this.v *= Math.exp(-dt * 6);
      this.x += this.v * dt + clamp(px, -60, 60) * 0.0032 + this.push * 1.15 * dt;
      if (Math.abs(this.x) > 1.08) {
        this.x = Math.sign(this.x) * 1.08;
        this.v *= -0.3;
      }
    } else {
      this.v = 0;
      this.x = damp(this.x, this.bot && this.live ? 0.12 * Math.sin(this.t * 0.9) : 0, 3, dt);
    }
    this.clapper(dt);
    // --- the breath
    const her = this.eyes === 'her';
    if (i.hit.has('use') || this.tapped) this.latch = settings.press && !this.latch;
    this.tapped = false;
    if (this.gasp > 0 || (this.her && !her)) this.latch = false;
    this.her = her;
    const was = this.held,
      hand = settings.press ? this.latch : i.down.has('use') || this.mouseHeld || this.touch.id >= 0,
      want = this.bot ? (her || this.tt >= 0) && this.air > 0.08 : hand;
    this.gasp = Math.max(0, this.gasp - dt);
    this.held = want && this.gasp <= 0 && this.air > 0;
    if (this.held) {
      if (!was) {
        on({ p: this.hp }, (d, t) => A.nz(d, t, 0.28, 0.11, { k: 'pink', f: 1500, to: 2300, q: 0.8, a: 0.12 }));
        this.holdT = 0;
      }
      this.holdT += dt;
      this.air = Math.max(0, this.air - dt / 9.5);
      if (this.air <= 0) {
        /* there is always a next breath, and it is always loud */
        this.gasp = 0.9;
        this.fog = 1;
        this.kick += 2.5 * (Math.random() < 0.5 ? -1 : 1);
        A.sfx('breath', { v: 1.6, r: 1.3, p: this.hp });
      }
    } else {
      if (was && this.live) {
        const k = clamp(0.16 + this.holdT * 0.1);
        this.fog = Math.min(1, this.fog + k);
        const len = 0.3 + this.holdT * 0.07;
        on({ p: this.hp }, (d, t) => A.nz(d, t, len, 0.07 + 0.1 * k, { k: 'pink', f: 1100, to: 600, q: 0.7, a: 0.08 }));
        this.cyc = 0.5;
      }
      this.air = Math.min(1, this.air + dt / 1.7);
      const c0 = this.cyc;
      this.cyc = (this.cyc + dt / 2.7) % 1;
      if (c0 < 0.55 && this.cyc >= 0.55 && this.live)
        on({ p: this.hp }, (d, t) => A.nz(d, t, 0.7, 0.045, { k: 'pink', f: 900, to: 600, q: 0.7, a: 0.2 }));
      if (this.cyc > 0.55 && this.cyc < 0.85) this.fog = Math.min(1, this.fog + dt * 0.62);
    }
    this.fog *= Math.exp(-dt * 0.62);
    // --- the sneeze
    if (this.tt >= 0) {
      const t0 = this.tt;
      this.tt += dt;
      const p = 2.6,
        u = (this.tt % p) / p;
      this.surge = damp(this.surge, u > 0.32 && u < 0.78 ? 1 : 0, 6, dt);
      if (Math.floor((t0 + p * 0.68) / p) !== Math.floor((this.tt + p * 0.68) / p) || (t0 < p * 0.32 && this.tt >= p * 0.32)) {
        this.kick += (Math.random() < 0.5 ? -1 : 1) * 3;
        if (!this.s.fast) this.ah(0.5 + 0.2 * Math.floor(this.tt / p));
      }
      this.itch = clamp(this.itch + dt * (this.held ? 0.015 : 0.05 + 0.34 * this.surge) * hard - dt * (this.surge < 0.2 ? 0.03 : 0));
    }
    this.sn.t += dt;
    // --- what he makes of it
    if (sees) {
      if (this.fog > 0.3) {
        const s0 = this.sus;
        this.sus += dt * 0.95 * this.fog * hard;
        if (s0 < 0.45 && this.sus >= 0.45) this.out.breaths++;
      }
    } else this.sus = Math.max(0, this.sus - dt * 0.06);
    if (this.sus >= 1 && this.live && this.st !== 'moth') this.caught = true;
    this.sus = clamp(this.sus);
    A.tension = this.live ? Math.max(this.sus * 0.9, sees ? 0.25 : 0.1, this.itch * 0.8) : 0;
    this.pulse(dt, sees);
    // --- him
    const aim = this.alarm > 0 ? 'her' : this.eyes;
    if (this.base) {
      R.lookAt(
        aim === 'her'
          ? this.hpNow.copy(this.hp)
          : aim === 'label'
            ? this.spot
                .clone()
                .lerp(who.pos, 0.42)
                .setY(this.spot.y + 0.62)
            : aim === 'away'
              ? null
              : aim,
      );
      /* down to the label with his whole back, and up again: from behind, that is what says where he looks */
      R.an.hunch = damp(R.an.hunch, aim === 'label' ? 1 : 0.05, 4, dt);
      this.lean = damp(this.lean, aim === 'her' ? 0.05 + 0.2 * this.sus : 0, 3, dt);
      R.root.position.set(this.spot.x - this.f.x * this.lean, R.root.position.y, this.spot.z - this.f.z * this.lean);
    } else {
      R.lookAt(null);
      R.an.hunch = damp(R.an.hunch, 0, 4, dt);
    }
    // --- her: the pose, and what is alive in it
    const H = who.look.h,
      up = smooth(0, 0.6, this.t),
      T = (who.an.reach.R ??= V());
    T.copy(this.hp)
      .addScaledVector(this.r, H * lerp(0.2, 0.205, up) + this.x * 0.055)
      .addScaledVector(this.f, H * 0.155);
    T.y = this.hp.y + H * lerp(-0.3, 0.095, up) - Math.abs(this.x) * 0.02;
    /* nothing moves in a dummy. The chest does, unless she holds her breath */
    const an = who.an;
    if (this.st !== 'come' || this.t > 0.9) {
      if (!this.held) this.an0 += dt * (this.gasp > 0 ? 2.4 : 1);
      an.t = this.an0 - dt;
      an.breathe = 1.6;
    }
    if (sees || this.held) an.blinkT = 2;
    if (this.st !== 'dust') who.expr(this.surge > 0.3 ? 'worried' : sees || this.live === false ? 'still' : 'worried');
    if (this.surge > 0.05) {
      /* eyes shut, mouth open. The numbers of a face stand in `face` itself, or in `face.now` with two for the lids */
      const F = an.face as any,
        k = this.surge;
      if (F.now) {
        F.now.open = Math.max(F.now.open, 1.1 * k);
        F.now.lid = F.now.lid.map((v: number) => Math.max(v, 1.35 * k));
      } else {
        F.open = Math.max(F.open, 0.5 * k);
        F.lid = Math.max(F.lid, 1.25 * k);
      }
    }
    // --- the one with the duster
    if (o.keeper && this.duster) {
      const K = o.keeper;
      if (this.dab) {
        const q = 0.05 * Math.sin(this.t * 11),
          d = K.pos
            .clone()
            .setY(this.dab.y - 0.12)
            .sub(this.dab)
            .normalize();
        (K.an.reach.R ??= V())
          .copy(this.dab)
          .addScaledVector(d, 0.44)
          .addScaledVector(this.f, 0.05)
          .add(this.miss)
          .add(V(this.r.x * q, 0.5 * Math.abs(q), this.r.z * q));
        if (Math.floor(this.t * 3.5) !== Math.floor((this.t - dt) * 3.5) && !this.s.fast) snd.slide({ v: 0.35, len: 0.12, r: 2.1 });
      } else if (K.an.reach.R) delete K.an.reach.R;
    }
  }
  /** a pendulum in a bell in a hand */
  private clapper(dt: number) {
    const c = this.clap,
      th = this.x * 0.46,
      max = 0.34,
      n = Math.max(1, Math.ceil(dt / 0.008)),
      h = dt / n;
    c.hot = Math.max(0, c.hot - dt);
    for (let i = 0; i < n; i++) {
      c.v += (-92 * Math.sin(c.a) - 3.2 * c.v) * h;
      c.a += c.v * h;
      const rel = c.a - th;
      if (Math.abs(rel) > max) {
        const hit = Math.abs(c.v) + Math.abs(this.v) * 0.5;
        c.a = th + Math.sign(rel) * max;
        c.v *= -0.35;
        if (this.live && c.hot <= 0 && this.o.bell !== false) {
          c.hot = 0.3;
          /* the first touch only says be careful */
          if (Math.abs(this.x) > 0.86 || hit > 1.7) this.ring();
          else ting(0.1, this.hp);
        }
      }
    }
    if (this.o.bell === false && this.live && Math.abs(this.x) > 0.95 && c.hot <= 0) {
      c.hot = 0.6;
      this.ring();
    }
  }
  private ring() {
    this.out.rang++;
    bump(35, 0.8);
    if (this.o.bell === false) snd.squeak({ v: 1.1, len: 0.2, r: 0.7 });
    else ting(0.55, this.hp);
    tell(this.o.bell === false ? 'her shoe, on the boards' : 'the bell in her hand', this.hp);
    /* she catches it */
    this.x *= 0.72;
    this.v = -Math.sign(this.x) * 1.5;
    if (this.st !== 'come') this.alarm = 1.3;
    this.sus += (this.st === 'come' ? 0.15 : 0.42) * (this.o.hard ?? 1);
    this.o.onRing?.(this.out.rang);
    if (this.out.rang === 1) this.teach();
  }
  /** a clock in an empty room, and a heart */
  private pulse(dt: number, sees: boolean) {
    if (this.s.fast) return;
    this.tick += dt;
    if (this.tick > 1) {
      this.tick -= 1;
      snd.tick({ v: 0.16, r: this.beat % 2 ? 0.42 : 0.5 });
    }
    const k = Math.max(sees ? this.sus : 0, 1 - this.air * 1.6, this.itch);
    this.beat += dt * (this.live && k > 0.15 ? 1 + k * 1.1 : 0);
    if (this.beat >= 1) {
      this.beat -= 1;
      A.sfx('heart', { v: 0.25 + 0.75 * k });
    }
  }
  private ah(k: number) {
    on({ v: k, p: this.hp }, (d, t, v) => {
      A.nz(d, t, 0.42, 0.24 * v, { k: 'pink', f: 900, to: 2600, q: 1.1, a: 0.3 });
      A.osc(d, t + 0.1, 420, 0.26, 0.05 * v, { to: 640, a: 0.16, w: 'triangle' });
    });
  }
  private achoo(k: number) {
    this.sn = { t: 0, k };
    tell(k > 0.5 ? 'a sneeze' : 'a very small sneeze', this.hp);
    on({ v: 0.5 + 0.5 * k, p: this.hp, rev: 0.3 }, (d, t, v) => {
      A.nz(d, t, 0.05, 0.5 * v, { ty: 'highpass', f: 2600 });
      A.nz(d, t + 0.045, 0.16 + 0.22 * k, 0.6 * v, { k: 'pink', f: 2900, to: 700, q: 0.8 });
      A.osc(d, t + 0.03, 760, 0.16 + 0.12 * k, 0.17 * v, { to: 330, w: 'triangle' });
    });
    this.fog = 1;
    if (this.bell)
      for (const q of k > 0.5 ? [0.05, 0.19, 0.31, 0.44] : [0.06]) this.s.bg(this.s.wait(q).then(() => ting(k > 0.5 ? 0.9 - q : 0.4, this.hp)));
    this.clap.v += 9 * k;
    if (k > 0.5) {
      E.shake = 0.5;
      this.dust(this.hp, 240);
    }
  }
  /** what was in the feathers */
  private dust(p: THREE.Vector3, n: number) {
    const g = new THREE.BufferGeometry(),
      a = new Float32Array(n * 3),
      v = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a.set([p.x + this.f.x * 0.1, p.y - 0.04, p.z + this.f.z * 0.1], i * 3);
      const q = Math.random() * TAU,
        u = 0.25 + Math.random() * 1.5;
      v.set([this.f.x * u + Math.cos(q) * 0.45, 0.5 * Math.sin(q) + 0.12, this.f.z * u + Math.sin(q * 1.7) * 0.45], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.Points(
      g,
      new THREE.PointsMaterial({ map: cloud(), color: '#e2d3b4', size: 0.026, transparent: true, opacity: 0.7, depthWrite: false }),
    );
    m.frustumCulled = false;
    this.motes?.m.removeFromParent();
    this.motes = { m, v, t: 0 };
    this.s.w.scene.add(m);
  }
  private glass() {
    return this.o.glass === false ? 0.5 : (this.o.glass ?? 0.6);
  }
  /** a place on somebody, out in the world */
  private at(p: THREE.Vector3, bone: 'head' | 'chest', off = 0, a: Actor = this.who) {
    const b = a.B.bones[bone],
      v = b.localToWorld(p.clone());
    return off ? v.add(V(0, 0, off).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()))) : v;
  }
  // ---- after everybody has moved: small bones, the bell, the moth, the camera
  private late(dt: number) {
    const { who, o } = this,
      B = who.B.bones,
      sn = this.sn.k * smooth(0, 0.07, this.sn.t) * (1 - smooth(0.16, 0.95, this.sn.t));
    who.root.visible = true;
    /* she leans with the bell, bends with the sneeze */
    B.spine.rotation.z -= this.x * 0.035;
    B.spine.rotation.x += 0.5 * sn;
    B.head.rotation.z += this.x * 0.03;
    B.head.rotation.x += 0.45 * sn - 0.2 * this.surge;
    /* only the eyes go to him, to the bell, or both to one nose */
    const seen = this.eyes === 'her' || this.alarm > 0,
      q = this.mothOn === 'nose' ? 1 : 0;
    B.eyeL.rotation.y += -0.34 * q;
    B.eyeR.rotation.y += 0.34 * q;
    for (const e of [B.eyeL, B.eyeR]) {
      e.rotation.x += 0.2 * q;
      if (!q && !seen && this.live) e.rotation.y += Math.sin(this.t * 0.9) > 0.2 ? -0.3 : 0.05;
    }
    who.root.updateMatrixWorld(true);
    if (!this.bell) for (const n of ['ixR', 'iyR', 'gxR', 'gyR', 'tmR']) (B as Record<string, THREE.Object3D | undefined>)[n]?.rotation.set(0, 0, 0);
    else {
      const k = this.t < 0.6 ? 0 : this.x * 0.46;
      Q0.setFromAxisAngle(this.f, k + 0.3 * sn * Math.sin(this.sn.t * 40)).multiply(Q1.setFromAxisAngle(UP, Math.atan2(this.f.x, this.f.z)));
      fist(who, this.bell.g, Q0, this.f);
      this.bell.c.rotation.z = this.clap.a - this.x * 0.46;
    }
    this.camera(dt);
    if (this.moth && this.mothOn !== 'air') {
      const [a, b, p] = this.mothOn === 'nose' ? [who, 'head' as const, this.nose] : [o.reader, 'chest' as const, this.lapel];
      a.root.updateMatrixWorld(true);
      a.B.bones[b].getWorldQuaternion(Q0);
      this.moth.g.position.copy(this.at(p, b, 0.007, a));
      /* it sits against the face, head up, and opens and shuts like a book */
      this.moth.g.quaternion
        .copy(Q0)
        .multiply(Q1.setFromAxisAngle(RIGHT, PI / 2))
        .multiply(Q2.setFromAxisAngle(UP, this.mothOn === 'nose' ? 0 : 0.5));
    }
    if (this.duster && o.keeper) {
      const K = o.keeper;
      K.root.updateMatrixWorld(true);
      const p = K.B.bones.haR.getWorldPosition(V()),
        g = K.root.getWorldDirection(V()),
        d = this.dab ? this.dab.clone().sub(p).normalize() : V(0, 0.75, 0).addScaledVector(g, 0.65).normalize();
      fist(K, this.duster, Q0.setFromUnitVectors(UP, d), g);
      /* an arm is never quite as long as one thinks: whatever is missing is added to where the hand goes */
      if (this.dab) this.miss.addScaledVector(this.duster.localToWorld(V(0, 0.4, 0)).sub(this.dab), -Math.min(1, dt * 5)).clampLength(0, 0.3);
      else this.miss.set(0, 0, 0);
    }
    if (this.motes) {
      const { m, v } = this.motes,
        a = m.geometry.attributes.position as THREE.BufferAttribute;
      this.motes.t += dt;
      for (let i = 0; i < a.count; i++) {
        const k = Math.exp(-dt * 3.2);
        for (let j = 0; j < 3; j++) {
          v[i * 3 + j] *= k;
          a.array[i * 3 + j] += v[i * 3 + j] * dt + (j === 1 ? -0.02 * dt : 0.02 * dt * Math.sin(this.t + i));
        }
      }
      a.needsUpdate = true;
      (m.material as THREE.PointsMaterial).opacity = 0.7 * (1 - smooth(0.6, 3.2, this.motes.t));
      if (this.motes.t > 3.3) {
        m.removeFromParent();
        this.motes = null;
      }
    }
    if (this.pane) {
      /* on the glass in front of her mouth, and a good deal closer to where we see her mouth through it than it ought to be: this is what tells
         how much she has breathed. From very near it is smaller and lower, or there would be nothing else in the picture */
      const m = this.at(this.nose, 'head', 0),
        c = E.cam.position.clone().sub(m),
        G = this.glass() - 0.02,
        far = c.dot(this.f) - G,
        k = Math.pow(this.fog, 0.8),
        z = far > 0 ? clamp(far / 0.9, 0.36, 1) : 1;
      m.y -= 0.035 + 0.15 * (1 - z);
      if (far > 0.05) m.addScaledVector(this.r, c.dot(this.r) * (G / (far + G)) - 0.01 * z).setY(m.y + 0.8 * c.y * (G / (far + G)));
      this.pane.position.copy(m).addScaledVector(this.f, G);
      this.pane.lookAt(m.addScaledVector(this.f, 9));
      this.pane.scale.setScalar((0.17 + 0.2 * k) * z);
      (this.pane.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 1.1 * k);
    }
  }
  private camera(dt: number) {
    const c = E.cam,
      { hp, f, r, spot } = this,
      R = this.o.reader,
      G = this.glass(),
      tall = c.aspect < 1,
      p = V(),
      l = V();
    let fov = 34,
      range = 1.4,
      rate = 2.6;
    const back = (b: number, side: number, y: number) => {
      /* behind his shoulder, and never through a wall */
      const o = spot.clone().setY(spot.y + y),
        d = V().addScaledVector(f, b).addScaledVector(r, side),
        L = d.length();
      d.normalize();
      const q = E.world?.phys.ray(o, d, L + 0.15, true) ?? L;
      return o.addScaledVector(d, Math.max(0.2, Math.min(L, q - 0.15)));
    };
    if (this.view === 'wide') {
      p.copy(back(0.55, tall ? 0.3 : 0.62, 1.5));
      l.copy(hp)
        .addScaledVector(r, tall ? 0.08 : 0.02)
        .setY(hp.y - (tall ? 0.34 : 0.12));
      fov = 38;
      range = 3;
    } else if (this.view === 'front') {
      /* his whole head has to be in it: where it points is all there is to go by */
      p.copy(back(0.8, tall ? 0.3 : 0.44, 1.6));
      l.copy(hp)
        .addScaledVector(r, tall ? 0.06 : 0.1)
        .setY(hp.y + (tall ? -0.2 : 0.03));
      fov = 35 - 2.5 * +(this.eyes === 'her' || this.alarm > 0) - 5 * this.sus;
    } else if (this.view === 'face') {
      p.copy(hp)
        .addScaledVector(f, G + 0.2)
        .addScaledVector(r, 0.08);
      p.y += 0.02;
      l.copy(hp)
        .addScaledVector(r, tall ? 0.1 : 0.05)
        .setY(hp.y - (tall ? 0.1 : 0.035));
      fov = (tall ? 40 : 36) - 6 * this.itch;
      range = 0.5;
      rate = 2.2;
    } else if (this.view === 'his') {
      p.copy(hp).addScaledVector(f, -0.42).addScaledVector(r, 0.2);
      p.y += 0.07;
      R.headPos(l);
      l.addScaledVector(r, tall ? 0.03 : 0.02);
      l.y -= tall ? 0.16 : 0.05;
      fov = 30;
      range = 0.9;
    } else {
      /* the two of them. A door that stands open is on the girl's right, and we stay on this side of it.
         An upright phone has less room beside her, and more below her */
      l.copy(hp).lerp(this.near, tall ? 0.5 : 0.4);
      p.copy(l)
        .addScaledVector(f, tall ? 1.8 : 1.4)
        .addScaledVector(r, this.o.door ? 0.42 : 0.98)
        .setY(hp.y + 0.12);
      l.y = hp.y - (tall ? 0.34 : 0.1);
      fov = 38;
      range = 2;
    }
    if (this.cutNow) {
      this.cp.copy(p);
      this.cl.copy(l);
      this.cf = fov;
      this.cutNow = false;
    } else {
      const k = 1 - Math.exp(-rate * dt);
      this.cp.lerp(p, k);
      this.cl.lerp(l, k);
      this.cf = damp(this.cf, fov, rate, dt);
    }
    const t = this.t;
    c.position.copy(this.cp);
    c.position.x += 0.006 * settings.sway * Math.sin(t * 0.8);
    c.position.y += 0.005 * settings.sway * Math.sin(t * 1.1 + 1);
    c.up.set(0, 1, 0);
    c.lookAt(this.cl);
    const sh = E.shake * settings.shake;
    if (sh > 0.001) {
      c.rotateX(sh * 0.02 * Math.sin(E.t * 31));
      c.rotateY(sh * 0.02 * Math.sin(E.t * 40 + 2));
    }
    c.fov = this.cf * (tall ? clamp(1.25 / c.aspect, 1, 1.9) : 1);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    const P = E.post.p;
    P.dof = damp(P.dof, 0.75, 12, dt);
    P.focus = c.position.distanceTo(this.view === 'his' ? this.cl : hp);
    P.range = range;
    /* a little light on whoever this is about; hers stays behind the glass, or the pane shows it as a white ball */
    const q = E.pool.face,
      his = this.view === 'his',
      D = his ? 0.6 : clamp(G - 0.14, 0.3, 0.75);
    q.p
      .copy(his ? this.cl : hp)
      .addScaledVector(f, his ? -D : D)
      .addScaledVector(r, 0.5);
    q.p.y += 0.35;
    q.i = 1.45 * E.pool.faceK * (0.37 + D * D);
    q.r = 3;
  }
}
const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z),
  long = (l: THREE.Vector3[]) => l.reduce((n, p, i) => n + (i ? flat(p, l[i - 1]) : 0), 0);
/** whoever sits, or has something in hand, gets up for this. The answer puts them back to it */
function rouse(a: Actor) {
  const an = a.an,
    { mode, seat, busy } = an,
    ground = a.ground;
  a.busy(null);
  a.ground = true;
  an.mode = 'loco';
  return () => {
    a.busy(busy);
    an.mode = mode;
    an.seat = seat;
    a.ground = ground;
  };
}
const UP = V(0, 1, 0),
  RIGHT = V(1, 0, 0),
  Q0 = new THREE.Quaternion(),
  Q1 = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  Q3 = new THREE.Quaternion(),
  M0 = new THREE.Matrix4();
/** the right hand closes round the handle of a thing that is turned `q` in the world: the wrist bends as far as a wrist can. `f` is where that person looks */
function fist(a: Actor, o: THREE.Object3D, q: THREE.Quaternion, f: THREE.Vector3) {
  const h = a.B.bones.haR,
    hs = (a.B.dim as any).hand ?? a.look.h * 0.92,
    u = V(0, 1, 0).applyQuaternion(q),
    d = h.getWorldPosition(V()).sub(a.B.bones.loR.getWorldPosition(V())).normalize().addScaledVector(f, 0.35);
  d.addScaledVector(u, -0.68 * d.dot(u)).normalize();
  const x = V().crossVectors(u, d).normalize(),
    y = d.negate();
  Q3.setFromRotationMatrix(M0.makeBasis(x, y, V().crossVectors(x, y)));
  h.parent!.getWorldQuaternion(Q1).invert();
  h.quaternion.copy(Q1).multiply(Q3);
  o.position.set(0.0105 * hs + 0.011, -0.046 * hs, 0.002 * hs);
  o.quaternion.copy(Q3.invert()).multiply(q);
  h.updateMatrixWorld(true);
}
/** how high a nose is, on a body that stands upright */
const noseY = (a: Actor) => lerp(a.B.J.eyeL.y, a.B.J.mU.y, 0.52);
/** the foremost point of somebody near x, y, as a place on that bone */
function front(a: Actor, bone: 'head' | 'chest', x: number, y: number, tol: number) {
  const best = V(x, y, -9),
    p = V(),
    J = a.B.J[bone];
  for (const m of a.B.meshes) {
    const P = m.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P as THREE.BufferAttribute, i);
      if (Math.abs(p.x - x) < tol * 0.4 && Math.abs(p.y - y) < tol * 0.6 && p.z > best.z) best.copy(p);
    }
  }
  if (best.z < -8) best.z = J.z + 0.1;
  return best.sub(J);
}
/** what a breath leaves on cold glass: a dull patch made of very small drops, thick in the middle, with no edge one could point at */
let breathT: THREE.CanvasTexture | null = null;
function breath() {
  if (breathT) return breathT;
  const c = document.createElement('canvas'),
    r = rng(1951),
    n = 256;
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  for (const [x, y, q, k] of [
    [0, 0.02, 0.36, 0.62],
    [-0.13, 0.05, 0.24, 0.4],
    [0.14, 0.03, 0.25, 0.42],
    [0.02, -0.12, 0.2, 0.3],
    [0.03, 0.15, 0.2, 0.32],
  ]) {
    const X = (0.5 + x) * n,
      Y = (0.5 + y) * n,
      s = g.createRadialGradient(X, Y, 0, X, Y, q * n);
    s.addColorStop(0, `rgba(255,255,255,${k})`);
    s.addColorStop(0.5, `rgba(255,255,255,${k * 0.6})`);
    s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, n, n);
  }
  /* the drops, and where they are not */
  for (let i = 0; i < 2600; i++) {
    const a = r() * TAU,
      d = 0.44 * Math.sqrt(-0.42 * Math.log(1 - r() * 0.93)),
      q = 0.4 + r() * 1.3;
    g.globalCompositeOperation = i % 3 ? 'source-over' : 'destination-out';
    g.fillStyle = `rgba(255,255,255,${(0.35 * (1 - d / 0.5)).toFixed(3)})`;
    g.fillRect((0.5 + Math.cos(a) * d) * n, (0.5 + Math.sin(a) * d * 0.9) * n, q, q);
  }
  breathT = new THREE.CanvasTexture(c);
  breathT.colorSpace = THREE.SRGBColorSpace;
  return breathT;
}
/** soft and round, for dust */
let cloudT: THREE.CanvasTexture | null = null;
function cloud() {
  if (cloudT) return cloudT;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!,
    q = g.createRadialGradient(64, 64, 4, 64, 64, 63);
  q.addColorStop(0, 'rgba(255,255,255,.95)');
  q.addColorStop(0.45, 'rgba(255,255,255,.6)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 128, 128);
  cloudT = new THREE.CanvasTexture(c);
  cloudT.colorSpace = THREE.SRGBColorSpace;
  return cloudT;
}
/** struck once with a small thing */
function ting(v: number, p: THREE.Vector3) {
  on({ v, p, ref: 3, rev: 0.45 }, (d, t, v) => {
    for (const [f, k, l] of [
      [1, 0.3, 1.6],
      [2.02, 0.16, 1.1],
      [2.94, 0.13, 0.7],
      [4.4, 0.08, 0.35],
    ])
      A.osc(d, t, 1320 * f, l * (0.5 + 0.5 * v), k * v, { w: 'sine', a: 0.002 });
    A.nz(d, t, 0.012, 0.2 * v, { f: 5200, q: 0.8 });
  });
}
/** what a teacher rings when it is over. The grip is at 0, 0, 0; the clapper is a thing of its own */
function schoolBell() {
  const g = new THREE.Group(),
    b = new Builder();
  b.use(mat('wood'), '#5c3219');
  b.lathe(
    0,
    -0.075,
    0,
    [
      [0.009, 0],
      [0.014, 0.02],
      [0.011, 0.055],
      [0.015, 0.095],
      [0.012, 0.125],
      [0.001, 0.135],
    ],
    12,
  );
  b.use(mat(null, { rough: 0.28, metal: 0.85 }), '#d3a548');
  b.lathe(
    0,
    -0.205,
    0,
    [
      [0.074, 0],
      [0.071, 0.012],
      [0.054, 0.04],
      [0.045, 0.085],
      [0.03, 0.118],
      [0.012, 0.13],
      [0.001, 0.132],
    ],
    22,
  );
  b.use(mat(null, { rough: 0.8 }), '#1c1410');
  b.lathe(
    0,
    -0.2,
    0,
    [
      [0.066, 0.002],
      [0.05, 0.036],
      [0.036, 0.09],
      [0.001, 0.1],
    ],
    18,
  );
  g.add(b.build());
  const c = new THREE.Group(),
    k = new Builder();
  k.use(mat(null, { rough: 0.4, metal: 0.6 }), '#3a2c1c');
  k.cyl(0, -0.105, 0, 0.0035, 0.0035, 0.105, 6);
  k.sphere(0, -0.118, 0, 0.0165);
  c.add(k.build());
  c.position.y = -0.1;
  g.add(c);
  return { g, c };
}
/** a stick, and what was once most of a rooster */
function featherDuster() {
  const g = new THREE.Group(),
    b = new Builder();
  b.use(mat('wood'), '#8a5a30');
  b.cyl(0, -0.05, 0, 0.009, 0.011, 0.3, 8);
  b.use(mat(null, { rough: 0.5 }), '#b8402f');
  b.cyl(0, 0.24, 0, 0.014, 0.017, 0.03, 10);
  b.use(mat(null, { rough: 1 }), '#4a3528');
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      u = i / 26,
      s = 0.24 + 0.62 * u;
    b.col(['#4a3528', '#6b4a34', '#8a6a4a', '#3a2a24'][i % 4]);
    b.push()
      .t(0, 0.262 + 0.015 * (1 - u), 0)
      .ry(a)
      .rx(s);
    b.sphere(0, 0.085, 0, 0.021, 0.085, 0.009, 7, 6);
    b.pop();
  }
  g.add(b.build());
  return g;
}
