// Somebody with a flashlight who must not find you: what they see and hear, what they do about it, and how you can tell. docs/handbook/danger.md
import * as THREE from 'three';
import { E, settings } from '../core/engine';
import { ui } from '../ui/ui';
import type { World, LightDef } from '../core/world';
import type { Dir, P3, Said } from './director';
import { A } from '../core/audio';
import { canvasTex } from '../gfx/textures';
import { U, FOG_PARS } from '../gfx/materials';
import { canvas, clamp, damp, dampA, lerp, smooth, wrapA, V, PI } from '../core/util';
import type { Actor } from '../actors/actor';
import { VOICE } from '../actors/cast';
import type { Ears } from '../play/noise';
import { cone, halo } from '../gfx/fx';

// ---- shared by everybody who is after you
/** how fast whoever you are runs when they run well, right now */
export function runs() {
  const P = E.player,
    kid = !P.a || P.a.look.h < 1.56,
    v = P.canRun ? (kid ? 4.3 : 4.5) : kid ? 2.35 : 2.2;
  return Math.min(P.maxV, v * (E.world?.env.deep ? 0.86 : 1) * P.slow);
}
let strongest = 0,
  when = -1;
/** the glow at the edge of the picture, on the side it comes from. Of everybody who is after you, the strongest shows */
export function threat(v: number, hot: number, p: THREE.Vector3) {
  if (E.t !== when) {
    when = E.t;
    strongest = 0;
  }
  if (v < strongest) return;
  strongest = v;
  const q = p.clone().project(E.cam),
    x = clamp(q.x * 0.5 + 0.5);
  ui.threat(v, hot, q.z > 1 ? 1 - x : x);
}

// ---- the light on the ground
const RAYS = 19,
  RINGS = 6,
  LOW = 0.62;
/**
 * The light a flashlight throws along the ground. It ends where something stands in its way, at the height of somebody who crouches,
 * and what it shows is exactly what its owner sees
 */
class Fan {
  m: THREE.Mesh;
  private g = new THREE.BufferGeometry();
  private at: THREE.BufferAttribute;
  private uv: THREE.BufferAttribute;
  /** how far each ray gets */
  far = new Float32Array(RAYS);
  constructor(
    private w: World,
    col: string,
    private range: number,
    private ang: number,
  ) {
    const n = RAYS * RINGS,
      ix: number[] = [];
    this.at = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    this.uv = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    for (let i = 0; i < RAYS - 1; i++)
      for (let j = 0; j < RINGS - 1; j++) {
        const q = i * RINGS + j;
        ix.push(q, q + 1, q + RINGS + 1, q, q + RINGS + 1, q + RINGS);
      }
    this.g.setIndex(ix);
    this.g.setAttribute('position', this.at);
    this.g.setAttribute('ray', this.uv);
    this.m = new THREE.Mesh(
      this.g,
      new THREE.ShaderMaterial({
        uniforms: { ...U, uC: { value: new THREE.Color(col) }, uI: { value: 0.3 } } as any,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -6,
        polygonOffsetUnits: -6,
        vertexShader:
          'attribute vec3 ray;varying vec3 vR,vWP;void main(){vR=ray;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        /* ray: across (-1 to 1), how far of the whole range, how far of what this ray gets */
        fragmentShader: `varying vec3 vR,vWP;uniform vec3 uC;uniform float uI,uTime;${FOG_PARS}
        void main(){float a=abs(vR.x),r=vR.y;
          float body=mix(.62,1.,1.-smoothstep(0.,.55,a))*mix(1.25,.5,smoothstep(.05,1.,r));
          float ring=.16*exp(-pow((a-.62)/.07,2.))+.1*exp(-pow((a-.3)/.05,2.));
          float edge=(1.-smoothstep(.93,1.,a))*(1.-smoothstep(.95,1.,r))*smoothstep(.05,.16,r);
          float f=dot(fogApply(vec3(0.),vWP),vec3(1.))/max(dot(uFogCol,vec3(1.)),1e-4);
          gl_FragColor=vec4(uC*(body+ring)*edge*uI*(1.-f*.8),1.);}`,
      }),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = 1;
    w.scene.add(this.m);
  }
  /** lay it out again from p, looking along yaw */
  aim(p: THREE.Vector3, yaw: number) {
    const F = this.w.phys,
      o = V(p.x, p.y + LOW, p.z),
      d = V();
    for (let i = 0; i < RAYS; i++) {
      const k = (i / (RAYS - 1)) * 2 - 1,
        a = yaw + k * this.ang;
      d.set(Math.sin(a), 0, Math.cos(a));
      const L = (this.far[i] = F.ray(o, d, this.range));
      let y = p.y;
      for (let j = 0; j < RINGS; j++) {
        const q = 0.35 + (L - 0.35) * Math.pow(j / (RINGS - 1), 0.85),
          x = p.x + d.x * q,
          z = p.z + d.z * q,
          n = i * RINGS + j;
        y = F.ground(x, z, y + 0.1);
        this.at.setXYZ(n, x, y + 0.035, z);
        this.uv.setXYZ(n, k, q / this.range, q / Math.max(L, 0.01));
      }
    }
    this.at.needsUpdate = this.uv.needsUpdate = true;
  }
  set(i: number) {
    (this.m.material as any).uniforms.uI.value = i;
  }
  remove() {
    this.m.removeFromParent();
    this.g.dispose();
    (this.m.material as any).dispose();
  }
}

// ---- people
export type Mood = 'calm' | 'curious' | 'look' | 'come' | 'back';
/**
 * What they say: while nothing is wrong, when they notice something, on the way there (`heard` instead, if a noise brought them), once they
 * are `there`, when they are sure, on the way back, and when they have found you
 */
export type Lines = Partial<Record<Mood | 'heard' | 'there' | 'found', string[]>>;
export interface WatcherO {
  range?: number;
  /** half the angle of what they see, in radians */
  ang?: number;
  eye?: number;
  light?: boolean;
  onCaught?: () => void;
  col?: string;
  lines?: Lines;
  /** name over their lines, if the voice has none */
  name?: string;
  /** seconds between two calm lines */
  every?: number;
  /** seconds they look round where they saw or heard something (4) */
  stay?: number;
  /** where they think a noise came from, if they have an idea of their own: a bark comes from the doghouse */
  thinks?: (p: THREE.Vector3) => THREE.Vector3;
  /** nobody is an enemy: being found is a kind word and a walk back to the last gate */
  kind?: boolean;
  /** the moment they find you, before a word is said: somebody can duck out of sight */
  onFound?: () => void;
}
/** somebody with a flashlight. They see what their light touches, no more and no less, and they hear you run */
export class Watcher {
  /** how sure they are that somebody is there. A third: they stop. Two thirds: they come and look. Full: they come for you */
  m = 0;
  range: number;
  ang: number;
  on = true;
  a: { pos: THREE.Vector3; yaw: number };
  eye: number;
  /** you are in their light right now */
  seen = false;
  /** sees and hears nothing: they have nodded off, or somebody has them on the phone. For a moment only: `nod()` */
  asleep = false;
  /** the light stays where it points, however long they stand there: in the middle of a talk */
  steady = false;
  beam: THREE.Mesh | null = null;
  yawOff = 0;
  off: () => void;
  col: string;
  mood: Mood = 'calm';
  /** seconds in this mood */
  t = 0;
  /** where they last saw or heard something */
  at = V();
  /** where they are going to look */
  private aim = V(0, -99, 0);
  lines: Lines;
  private fan: Fan | null = null;
  private lamp: LightDef | null = null;
  private saw = 99;
  private still = 0;
  private home: { p: THREE.Vector3; yaw: number } | null = null;
  private go = 0;
  private there = 0;
  private wait = 1.6;
  private quick = 0;
  private blind = 0;
  private knows: THREE.Vector3 | null = null;
  private was = false;
  private sound = false;
  private draw = 0;
  private wall = 0;
  private open = 1;
  private glow = 1;
  private count: Record<string, number> = {};
  private calmT: number;
  private shut = 0;
  private vel = V();
  private last = V();
  private head = V();
  constructor(
    public s: Dir,
    a: { pos: THREE.Vector3; yaw: number },
    private o: WatcherO = {},
  ) {
    this.a = a;
    this.range = o.range ?? 9;
    this.ang = o.ang ?? 0.5;
    this.eye = o.eye ?? 1.6;
    this.col = o.col || '#ffe9c0';
    this.lines = o.lines || {};
    this.calmT = 1.5 + ((BUSY_N++ * 3.7) % 5);
    if (o.light) {
      const L = this.range * 0.8;
      this.beam = cone(this.col, Math.tan(this.ang) * L, L, 0.1, 0.05);
      s.w.scene.add(this.beam);
      this.fan = new Fan(s.w, this.col, this.range, this.ang);
      this.lamp = s.w.light(a.pos.x, a.pos.y + 1.2, a.pos.z, this.col, 11, 6.5, { pri: 1.5 });
    }
    const tick: Ears = (dt: number) => this.tick(dt);
    /* `noise` asks every hook of the scene whether it has ears, so nobody goes on listening after a failed try has been cleared away */
    tick.hear = (p, reach, _kind, by) => {
      if (by !== a && Math.hypot(p.x - a.pos.x, p.z - a.pos.z) < reach) this.hear(p, true);
    };
    tick.eyes = this;
    const unhook = s.hook(tick);
    this.off = () => {
      this.on = false;
      unhook();
      this.beam?.removeFromParent();
      this.fan?.remove();
      if (this.lamp) this.lamp.on = false;
      if (WHO.get(a) === this) WHO.delete(a);
    };
    WHO.set(a, this);
    s.stealth = true;
    hideMarks(s);
    lookout(s);
  }
  /**
   * Eyes shut for a moment: a yawn, a swallow of coffee. The light sinks, it can be heard, and that is the time to go past, even in front of
   * them. A noise ends it
   */
  nod(what: 'yawn' | 'swallow' | 'sneeze' = 'yawn', sec = 2.6) {
    if (!this.on || this.asleep || this.mood !== 'calm') return;
    const a = this.a as Actor;
    this.asleep = true;
    this.shut = sec;
    a.do?.('cover');
    /* the noises people make that are not talk */
    (A as any).body?.(a.id, what, { p: a.pos });
  }
  /** something over there: they turn at once and go to see what it is */
  hear(p: THREE.Vector3, noise = false) {
    if (this.shut > 0) {
      this.shut = 0;
      this.asleep = false;
    }
    if (!this.on || this.blind > 0 || this.s.failT || this.asleep) return;
    if (this.mood === 'come' && this.saw < 1) return;
    if (noise && this.o.thinks) p = this.o.thinks(p);
    this.at.copy(p);
    const far = this.aim.distanceTo(p) > 1.5;
    this.sound = noise;
    if (this.mood === 'calm' || this.mood === 'back' || this.mood === 'curious') {
      this.m = Math.max(this.m, 0.4);
      if (this.mood !== 'curious') this.set('curious');
      this.wait = Math.min(this.wait, this.t + 0.45);
      this.quick = 1;
    } else if (far) {
      this.go = this.there = 0;
      if (this.mood === 'come') this.set('look');
    }
  }
  /** what is written over their lines */
  get name() {
    return this.o.name || VOICE[(this.a as Actor).id]?.n || '';
  }
  /** is this spot in their light? How far away it is, or 0 */
  sees(q: THREE.Vector3) {
    const p = this.a.pos,
      dx = q.x - p.x,
      dz = q.z - p.z,
      d = Math.hypot(dx, dz);
    if (d > this.range || Math.abs(q.y - p.y) > 1.6) return 0;
    if (d > 0.5 && Math.abs(wrapA(Math.atan2(dx, dz) - this.a.yaw - this.yawOff)) > this.ang) return 0;
    const y = p.y + LOW;
    if (d > 0.7 && this.s.w.phys.ray(V(p.x, y, p.z), V(dx / d, 0, dz / d), d) < d - 0.25) return 0;
    return Math.max(d, 0.01);
  }
  private set(m: Mood) {
    if (this.mood === 'calm' && m !== 'calm') this.home = { p: this.a.pos.clone(), yaw: this.a.yaw };
    this.mood = m;
    this.t = 0;
    this.go = this.there = 0;
    this.aim.set(0, -99, 0);
    this.stop();
    if (m === 'curious') this.wait = 1.5;
    this.say(m === 'look' && this.sound && this.lines.heard ? 'heard' : m);
  }
  /** stand still. Whoever sent them somewhere is told that they got there, the next time they are sent */
  private stop() {
    const a = this.a as Actor;
    if (a.path) a.path = [];
  }
  private say(k: keyof Lines, wait = false) {
    const l = this.lines[k],
      s = this.s,
      id = (this.a as Actor).id;
    if (!l?.length || !id) return;
    /* a call in the night never talks over somebody; a warning does */
    if (k === 'calm' && (s.talkers.size || E.cine || s.modal)) return;
    const n = (this.count[k] = (this.count[k] ?? -1) + 1),
      o = { name: this.o.name, pri: k === 'calm' ? 0 : 2 };
    if (wait) return s.say(id, l[n % l.length], { name: this.o.name });
    s.bark(id, l[n % l.length], o);
  }
  private walk(to: THREE.Vector3, v: number) {
    const a = this.a as Actor;
    this.aim.copy(to);
    if (a.walk) this.s.bg(a.walk(to, v * (this.s.easy ? 0.75 : 1)));
  }
  private tick(dt: number) {
    if (!this.on) return;
    const s = this.s,
      P = E.player,
      a = this.a as Actor,
      p = a.pos,
      moves = (a.speed ?? 0) > 0.15,
      paused = E.cine || P.mode === 'none' || !!s.modal || !!s.failT;
    this.t += dt;
    this.blind = Math.max(0, this.blind - dt);
    if (this.shut > 0 && (this.shut -= dt) <= 0) this.asleep = false;
    // where the light points: it swings a little on the way, and sweeps slowly from side to side when they stand and look
    this.still = moves ? 0 : this.still + dt;
    const sweep =
      this.mood === 'calm'
        ? moves
          ? 0.13 * Math.sin(this.t * 1.9)
          : this.steady || this.asleep
            ? 0
            : 0.5 * Math.sin(this.still * 1.05) * smooth(0, 0.8, this.still)
        : this.mood === 'look' && !moves
          ? 0.62 * Math.sin(this.there * 1.5)
          : 0;
    this.yawOff = damp(this.yawOff, s.failT ? 0 : sweep, 6, dt);
    this.paint(dt);
    if (paused) return;
    // ---- what they see and hear
    this.vel.lerp(V((P.pos.x - this.last.x) / dt, 0, (P.pos.z - this.last.z) / dt), 1 - Math.exp(-6 * dt));
    this.last.copy(P.pos);
    const d0 = Math.hypot(P.pos.x - p.x, P.pos.z - p.z),
      d = this.asleep || this.blind || P.hidden ? 0 : this.sees(P.pos);
    if (P.hidden && !this.was) this.knows = this.saw < 0.7 && this.m > 0.5 ? P.pos.clone() : null;
    if (!P.hidden) this.knows = null;
    this.was = !!P.hidden;
    this.seen = d > 0;
    if (d) {
      const off = Math.abs(wrapA(Math.atan2(P.pos.x - p.x, P.pos.z - p.z) - a.yaw - this.yawOff)) / this.ang,
        T =
          clamp(0.6 + (d - 2) * 0.4, 0.35, 4) * (P.crouch ? 2.2 : P.noise > 0.9 ? 0.65 : 1) * lerp(1, 1.8, smooth(0.5, 1, off)) * (s.easy ? 1.8 : 1);
      this.m = Math.min(1, this.m + dt / T);
      this.at.copy(P.pos);
      this.saw = 0;
      this.sound = false;
    } else {
      this.saw += dt;
      if (this.saw > 0.5) this.m = Math.max(0, this.m - dt * (this.mood === 'calm' ? 0.35 : 0.16));
      const loud = this.asleep || this.blind || P.hidden ? 0 : P.noise > 0.9 ? 8 : P.noise > 0.35 ? 3 : 0;
      if (d0 < loud && (this.mood === 'come' ? this.saw > 0.4 : this.at.distanceTo(P.pos) > 1 || this.mood === 'calm')) {
        if (this.mood === 'come') this.at.copy(P.pos);
        else this.hear(P.pos);
      }
    }
    if (this.m > 0.04 && !P.hidden) threat(this.m, this.o.kind ? 0.2 : 1, V(p.x, p.y + 1.5, p.z));
    // ---- what they do about it
    const M = this.mood;
    if (M === 'calm') {
      if (this.m > 0.34) this.set('curious');
      else if ((this.calmT -= dt) < 0) {
        this.calmT = (this.o.every ?? 8) + (((this.count.calm ?? 0) * 2.3) % 4);
        if (d0 < 34) this.say('calm');
      }
      return;
    }
    a.lookAt?.(this.head.set(p.x + Math.sin(a.yaw + this.yawOff) * 4, p.y + 1.1, p.z + Math.cos(a.yaw + this.yawOff) * 4));
    if (M === 'curious') {
      a.yaw = dampA(a.yaw, Math.atan2(this.at.x - p.x, this.at.z - p.z), 7, dt);
      if (this.m >= 1) this.set('come');
      else if ((this.m > 0.67 || this.quick) && this.t > Math.min(this.wait, 0.7)) {
        this.quick = 0;
        this.set('look');
      } else if (this.t > this.wait && this.saw > 0.8) this.set('back');
      return;
    }
    if (M === 'look') {
      if (this.m >= 1 && this.saw < 0.5) return this.set('come');
      if (this.saw < 0.3 && !this.there) {
        /* they still see something: straight there, a little slower than before */
        a.yaw = dampA(a.yaw, Math.atan2(this.at.x - p.x, this.at.z - p.z), 4, dt);
      }
      const far = Math.hypot(this.at.x - p.x, this.at.z - p.z);
      if (!this.there) {
        if ((this.go -= dt) <= 0) {
          this.go = 1.2;
          this.walk(this.at, 1.4);
        }
        if (far < 1.3 || this.t > 25 || (this.t > 1.5 && !moves && this.still > 1)) {
          this.there = 0.001;
          this.stop();
          this.say('there');
        }
      } else if ((this.there += dt) > (this.o.stay ?? 4)) this.set('back');
      if (d && d < 1.3) this.found();
      return;
    }
    if (M === 'come') {
      const kn = this.knows,
        fast = P.noise > 0.9 || this.vel.length() > 3;
      if (fast && d0 < 12) this.quick = 2;
      this.quick = Math.max(0, this.quick - dt);
      if ((this.go -= dt) <= 0) {
        this.go = 0.3;
        const v = this.quick ? 4.75 : 2,
          lead = kn || this.saw > 0.6 ? 0 : clamp((d0 - 1) / v, 0, 1.1);
        const to = kn || this.at.clone().addScaledVector(this.vel, lead);
        this.walk(d0 < 3 ? kn || this.at : to, v);
      }
      if (d && d < 1.35) return this.found();
      if (kn && Math.hypot(kn.x - p.x, kn.z - p.z) < 1.9) return this.found();
      if (this.saw > 2.4 && !kn) {
        this.set('look');
        this.m = 0.5;
      }
      return;
    }
    // back to where they were
    if (this.m > 0.45 && this.saw < 0.5) return this.set('curious');
    const h = this.home;
    if (!h || Math.hypot(h.p.x - p.x, h.p.z - p.z) < 0.5 || this.t > 30) {
      if (h) a.face?.(h.yaw);
      a.lookAt?.(null);
      this.set('calm');
      this.calmT = Math.max(this.calmT, 3);
    } else if ((this.go -= dt) <= 0) {
      this.go = 2;
      this.walk(h.p, 1.15);
    }
  }
  /** found you */
  private found() {
    const s = this.s,
      a = this.a as Actor;
    this.stop();
    this.knows = null;
    if (settings.story || s.fast) {
      /* they see you, say something friendly and go on */
      if (settings.story) this.say('found');
      this.blind = 14;
      this.m = 0;
      this.mood = 'back';
      this.t = this.go = 0;
      return;
    }
    this.o.onFound?.();
    if (this.o.onCaught) return this.o.onCaught();
    if (!this.o.kind) return s.fail('seen');
    s.fail('kind', async () => {
      const me = E.player.a;
      a.face(E.player.pos);
      if (me) {
        a.lookAt(me);
        me.face(a.pos);
        me.lookAt(a);
        me.expr('worried');
      }
      await s.wait(0.5);
      await this.say('found', true);
      await s.wait(0.3);
    });
  }
  private paint(dt: number) {
    const p = this.a.pos,
      y = this.a.yaw + this.yawOff,
      down = this.s.failT ? 0.45 : 1,
      hot = (this.mood === 'come' ? 1.5 : this.mood === 'curious' || this.mood === 'look' ? 1.25 : 1) * (this.asleep ? 0.3 : 1) * down;
    if (this.beam) {
      this.beam.position.set(p.x + Math.sin(y) * 0.35, p.y + 1.12, p.z + Math.cos(y) * 0.35);
      this.beam.rotation.order = 'YXZ';
      this.beam.rotation.set(-PI / 2 + 0.13, y, 0);
      (this.beam.material as any).uniforms.uI.value = 0.075 * hot;
    }
    if (this.fan) {
      this.fan.set(0.24 * hot);
      if ((this.draw -= dt) <= 0) {
        const far = p.distanceTo(E.cam.position) > 45;
        this.draw = far ? 0.5 : 0.045;
        this.fan.m.visible = !far;
        this.fan.aim(p, y);
      }
      const mid = Math.min(3.6, this.fan.far[RAYS >> 1] - 0.5);
      if (this.lamp) {
        const q = this.lamp.p.set(p.x + Math.sin(y) * Math.max(0.5, mid), p.y + 1.15, p.z + Math.cos(y) * Math.max(0.5, mid));
        /* a lamp knows nothing about walls: behind one it must not light up the room you are in */
        if ((this.wall -= dt) <= 0) {
          const F = this.s.w.phys,
            u = E.player.pos;
          this.wall = 0.12;
          this.open = F.sees(q, E.cam.position) || F.sees(q, V(u.x, u.y + 1, u.z)) ? 1 : 0;
        }
        this.glow = damp(this.glow, this.open, 9, dt);
        this.lamp.i = 10 * hot * this.glow;
      }
    }
  }
}
let BUSY_N = 0;
const WHO = new WeakMap<object, Watcher>();
/** everybody with a flashlight who is about in this scene right now */
export const watchers = (s: Dir) => s.hooks.map((h) => (h as Ears).eyes as Watcher).filter(Boolean);
/** walk an actor round and round, `wait` seconds at each place (or one number for each). They stop while they are busy with something they have noticed */
export function patrol(s: Dir, a: Actor, pts: THREE.Vector3[], o: { v?: number; wait?: number | number[]; look?: boolean; from?: number } = {}) {
  let i = o.from ?? 0,
    w = 0;
  const v = () => (o.v ?? 1.15) * (s.easy ? 0.8 : 1);
  s.hook((dt) => {
    if (a.path.length || E.cine || s.failT) return;
    const W = WHO.get(a);
    if (W && W.on && W.mood !== 'calm') return;
    w -= dt;
    if (w > 0) {
      if (o.look !== false) a.faceT = null;
      return;
    }
    i = (i + 1) % pts.length;
    w = typeof o.wait === 'object' ? o.wait[i % o.wait.length] : (o.wait ?? 1.6);
    s.bg(a.walk(pts[i], v()));
  });
  s.bg(a.walk(pts[i % pts.length], v()));
  return a;
}
export interface RoundsO {
  /** where the first one turns round, and where the first one stands to talk: [far, near] */
  a: [P3, P3];
  /** the same for the other */
  b: [P3, P3];
  /** what they say to each other: one of these every time they meet */
  talk: Said[][];
  /** what one of them says every time before they turn round: always the same words, because that is your warning */
  end?: Said;
  v?: number;
  /** seconds at the far end (2.6). They yawn there */
  wait?: number;
  /** begin with the walk apart and not with the talk */
  part?: boolean;
  /** told what happens next, so that a scene can be cut to their rhythm */
  on?: (what: 'talk' | 'part' | 'far') => void;
}
/**
 * Two people on the same watch: they walk towards each other, talk for two lines, walk apart, yawn, and come back. While you hear them talk
 * they look at each other; when they stop, they come. It can be learned without looking. If one of them has noticed something, both wait
 */
export function rounds(s: Dir, A1: Watcher, B1: Watcher, o: RoundsO) {
  const both = [A1, B1],
    who = both.map((W) => W.a as Actor),
    pts = [o.a, o.b].map((l) => l.map((q) => s.pt(q))),
    v = () => (o.v ?? 1.2) * (s.easy ? 0.8 : 1);
  let ph: 'in' | 'talk' | 'out' | 'far' = o.part ? 'out' : 'in',
    t = 0,
    n = 0,
    turn = 0,
    sent = false;
  const at = (i: number, k: number) => Math.hypot(who[i].pos.x - pts[i][k].x, who[i].pos.z - pts[i][k].z) < 0.35;
  const to = (p: typeof ph) => {
    ph = p;
    t = 0;
    sent = false;
    for (const W of both) W.steady = p === 'talk';
    if (p !== 'in') o.on?.(p === 'out' ? 'part' : p);
  };
  const st = {
    get phase() {
      return ph;
    },
    /** leave them where they are, or let them go on */
    on: true,
    /** the places can be changed at any time: [far, near] */
    pts,
  };
  s.hook((dt) => {
    if (!st.on || E.cine || s.modal || s.failT) return;
    if (both.some((W) => W.on && !W.asleep && W.mood !== 'calm')) return void (sent = false);
    t += dt;
    if (ph === 'in' || ph === 'out') {
      const k = ph === 'in' ? 1 : 0;
      if (!sent || (t > 1 && who.some((a, i) => both[i].on && !both[i].asleep && !a.path.length && !at(i, k)))) {
        sent = true;
        t = 0;
        who.forEach((a, i) => {
          if (both[i].on && !both[i].asleep && !at(i, k)) s.bg(a.walk(pts[i][k], v()));
        });
      }
      if (both.every((W, i) => !W.on || W.asleep || at(i, k))) to(ph === 'in' ? 'talk' : 'far');
      return;
    }
    if (ph === 'talk') {
      if (!sent) {
        sent = true;
        who.forEach((a, i) => both[i].on && !both[i].asleep && a.face(who[1 - i].pos));
        const l = o.talk[n++ % o.talk.length] || [],
          my = ++turn,
          mine = () => my === turn && ph === 'talk' && both.every((W) => W.mood === 'calm');
        s.bg(
          (async () => {
            await s.wait(0.5);
            for (const [i, text, x] of o.end ? [...l, o.end] : l) if (mine()) await s.say(i, text, x || {});
            await s.wait(o.end ? 0.9 : 0.7);
            if (mine()) to('out');
          })(),
        );
      }
      return;
    }
    if (!sent) {
      sent = true;
      for (const W of both) W.nod('yawn', (o.wait ?? 2.6) - 0.3);
    }
    if (t > (o.wait ?? 2.6)) to('in');
  });
  return st;
}
export const beamHalo = () => halo('#ffe9c0', 0.8, 0.8);
/**
 * Somebody beside you says when: "Now" as soon as nobody's light can reach you and nobody is on the way, "Wait" when that is over.
 * Meant for the easier way (`if (s.easy) sayWhen(...)`), and for people who do not see the light very well
 */
export function sayWhen(s: Dir, who: string, ws: Watcher[], o: { now?: string[]; wait?: string[] } = {}) {
  const now = o.now || ['*Now*.', 'Go on. Now.', 'Now, now.'],
    stop = o.wait || ['Wait.', 'Not yet.', 'Down.'];
  let clear = false,
    t = 0,
    quiet = 0,
    n = 0;
  return s.hook((dt) => {
    if (E.cine || s.modal || s.failT) return;
    const P = E.player.pos;
    quiet -= dt;
    const ok = ws.every((W) => {
      if (!W.on || W.asleep) return true;
      const p = W.a.pos,
        dx = P.x - p.x,
        dz = P.z - p.z,
        d = Math.hypot(dx, dz),
        off = Math.abs(wrapA(Math.atan2(dx, dz) - W.a.yaw));
      if (d > W.range + 3) return true;
      return (W.mood === 'calm' || W.mood === 'look') && d > 2.5 && off > 1.75;
    });
    t = ok === clear ? 0 : t + dt;
    if (t < 0.35 || quiet > 0) return;
    clear = ok;
    quiet = 2.2;
    const l = clear ? now : stop;
    s.bark(who, l[n++ % l.length], { whisper: true, pri: 2 });
  });
}
/** somebody who comes along keeps low when you do, and tucks in beside you, out of the light, when you hide */
export function tuck(s: Dir, a: Actor, ws: Watcher[]) {
  const q = V();
  return s.hook((dt) => {
    const P = E.player;
    if (!P.a || E.cine || s.failT) return;
    a.an.crouch = Math.max(P.a.an.crouch, P.hidden ? 1 : 0);
    if (!P.hidden) return;
    /* on the far side of you, seen from whoever is nearest */
    let d = 99;
    q.set(Math.sin(P.yaw + 1.6), 0, Math.cos(P.yaw + 1.6));
    for (const W of ws) {
      const g = W.a.pos.distanceTo(P.pos);
      if (W.on && g < d && g > 0.1) {
        d = g;
        q.copy(P.pos).sub(W.a.pos).setY(0).normalize();
      }
    }
    q.multiplyScalar(0.62).add(P.pos);
    if (Math.hypot(q.x - a.pos.x, q.z - a.pos.z) > 0.25 && s.w.phys.sees(V(P.pos.x, P.pos.y + 0.6, P.pos.z), V(q.x, q.y + 0.6, q.z))) {
      a.pos.x = damp(a.pos.x, q.x, 3, dt);
      a.pos.z = damp(a.pos.z, q.z, 3, dt);
    }
  });
}

/** turns the picture to what matters just now, unless somebody is looking round by themselves. `f` gives the place, or null for nothing */
export function regard(s: Dir, f: () => THREE.Vector3 | null) {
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

// ---- places to hide
/**
 * While you hide, the picture turns to whoever is about, as long as there is a line to them: nobody should have to find out by themselves how to
 * look round. In a place that says what kind it is (src/kit/hide.ts) it looks out of it while there is nobody to see. One for each scene
 */
export function lookout(s: Dir) {
  if ((s.hooks as Ears[]).some((h) => h.lookout)) return;
  const from = V(),
    at = V(),
    to = V();
  regard(s, () => {
    const h = E.player.hidden as (NonNullable<typeof E.player.hidden> & { kind?: string; eye?: THREE.Vector3 }) | null;
    if (!h) return null;
    if (h.eye) from.copy(h.eye);
    else from.set(h.p.x, h.p.y + 1, h.p.z);
    let d = 16,
      any = false;
    const look = (p: THREE.Vector3, eye: number) => {
      const g = Math.hypot(p.x - from.x, p.z - from.z);
      if (g > d || g < 0.4 || Math.abs(p.y - h.p.y) > 5 || !s.w.phys.sees(from, to.set(p.x, p.y + eye, p.z))) return;
      d = g;
      any = true;
      at.copy(p);
    };
    for (const W of watchers(s)) if (W.on) look(W.a.pos, W.eye);
    const L = s.lamp;
    if (L?.vis && L.w === s.w) look(L.pos, 2.2);
    if (any) return at;
    return h.kind ? at.set(h.p.x + 3 * Math.sin(h.yaw), h.p.y, h.p.z + 3 * Math.cos(h.yaw)) : null;
  });
  (s.hooks[s.hooks.length - 1] as Ears).lookout = true;
}
let markTex: THREE.Texture | null = null;
const tex = () => {
  if (markTex) return markTex;
  const [c, g] = canvas(64, 64);
  g.strokeStyle = g.fillStyle = '#fff';
  g.lineWidth = 5;
  g.lineCap = 'round';
  /* somebody small behind something */
  g.beginPath();
  g.arc(32, 32, 24, 0, PI * 2);
  g.globalAlpha = 0.9;
  g.stroke();
  g.beginPath();
  g.arc(32, 27, 6.5, 0, PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(18, 41);
  g.lineTo(46, 41);
  g.stroke();
  return (markTex = canvasTex(c));
};
/** while somebody is after you, places to hide show from five metres away */
export function hideMarks(s: Dir, range = 5) {
  const w = s.w,
    old = w.obj.hideMarks as { f: (dt: number) => void; range: number } | undefined;
  if (old && w.ups.includes(old.f)) {
    old.range = Math.max(old.range, range);
    return;
  }
  const all: THREE.Sprite[] = [],
    me = { f: (_: number) => {}, range };
  me.f = (dt) => {
    const P = E.player,
      on = s.stealth && !E.cine && !s.modal && !P.hidden && P.mode === 'foot';
    const near = on
      ? w.hides
          .map((h) => ({ h, d: Math.hypot(h.p.x - P.pos.x, h.p.z - P.pos.z) }))
          .filter((x) => x.d < me.range && x.d > 1 && Math.abs(x.h.p.y - P.pos.y) < 1.4)
          .sort((a, b) => a.d - b.d)
          .slice(0, 4)
      : [];
    for (const { h } of near)
      if (!all.some((x) => x.userData.h === h)) {
        const q = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: tex(), color: '#f7ecd6', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }),
        );
        q.position.set(h.p.x, h.p.y + 0.95, h.p.z);
        q.renderOrder = 9;
        q.userData.h = h;
        w.scene.add(q);
        all.push(q);
      }
    for (let i = all.length - 1; i >= 0; i--) {
      const q = all[i],
        n = near.find((x) => x.h === q.userData.h),
        m = q.material;
      m.opacity = damp(m.opacity, n ? 0.72 * smooth(me.range, me.range - 1.2, n.d) * smooth(1, 1.6, n.d) : 0, 7, dt);
      q.scale.setScalar(0.03 * Math.max(3, q.position.distanceTo(E.cam.position)) + 0.06);
      if (!n && m.opacity < 0.02) {
        q.removeFromParent();
        m.dispose();
        all.splice(i, 1);
      }
    }
  };
  w.obj.hideMarks = me;
  w.ups.push(me.f);
}
