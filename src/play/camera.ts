// June's instant camera, held together with tape. From the pause menu, or with V: the world stands still, you walk about in it (four metres at most, never
// through a wall), and what is in the frame is what will be on the print. `openCamera()` resolves when it has been put away again.
//   zoom    18 to 70 degrees: wheel, pinch, or the ruler          sharp   click on what should be sharp, or take it from the list
//   tilt    25 degrees either way                                 light   as it is, a soft flash, or from the side
//   people  my face, me not in it at all, and "look here"
// Pressing the button develops the picture again, 1152 by 864, whatever the size of the window (`expose` in album.ts), and hands it to print.ts.
import * as THREE from 'three';
import { E } from '../core/engine';
import { A } from '../core/audio';
import type { Act } from '../core/input';
import { U } from '../gfx/materials';
import type { Actor } from '../actors/actor';
import type { Expr } from '../actors/anim';
import { BN } from '../actors/character';
import { VOICE } from '../actors/cast';
import { clamp, damp, rng } from '../core/util';
import { h, ui } from '../ui/ui';
import { calm, cap, grab, over, snd, thumb, type Asked, type Over } from '../ui/over';
import * as D from '../ui/desk';
import { canSave, HOLD, labDate, marker, Print, PRINT, readyToSave, SAID } from '../ui/print';
import { album, dryLab, expose, full, isOwn, own, scene, SIZE } from './album';
import { whereAmI } from './places';

type Dial = 'zoom' | 'sharp' | 'tilt' | 'light' | 'people';
const DIALS: [Dial, string][] = [
    ['zoom', 'Zoom'],
    ['sharp', 'Sharp'],
    ['tilt', 'Tilt'],
    ['light', 'Light'],
    ['people', 'People'],
  ],
  LIGHTS = ['As it is', 'Soft flash', 'From the side'],
  FACES: [string, Expr | null | 'gone'][] = [
    ['As I am', null],
    ['Happy', 'happy'],
    ['Sad', 'sad'],
    ['Surprised', 'surprised'],
    ['Worried', 'worried'],
    ['Neutral', 'neutral'],
    ['Not in it', 'gone'],
  ],
  NEAR = 18,
  WIDE = 70,
  LEAN = 25,
  /** how far you may go from whoever you are */
  REACH = 4;
/** the joints that may move while the world stands still */
const HEAD = /^(neck|head|eye|lid|brow|m[UDLR]$)/;
const v = new THREE.Vector3(),
  q = new THREE.Vector3(),
  rad = Math.PI / 180;

let open: Camera | null = null;
/** take a picture. Resolves when the camera has been put away */
export async function openCamera(): Promise<void> {
  if (open) return open.o.gone;
  if (!E.world || !E.r) return;
  open = new Camera();
  readyToSave();
  try {
    await open.o.gone;
  } finally {
    open = null;
  }
}

/** what it is held with: there is a disc to walk with for thumbs, and names of keys or buttons for the others */
const inHand = () => (E.input.dev === 'pad' ? 'pad' : thumb() ? 'thumb' : 'keys');

/** somebody whose head may turn while everything else stands still */
class Sitter {
  private body: [THREE.Bone, THREE.Quaternion, THREE.Vector3][];
  private head: [THREE.Bone, THREE.Quaternion, THREE.Vector3][];
  /** everything they were in the middle of: what is a number, a word or a list of numbers */
  private was: Record<string, any> = {};
  /** seconds until the face has come to rest */
  private go = 0;
  constructor(readonly a: Actor) {
    const B = a.B.bones as Record<string, THREE.Bone>,
      an = a.an as any,
      of = (head: boolean) =>
        BN.filter((n) => HEAD.test(n) === head && B[n]).map(
          (n) => [B[n], B[n].quaternion.clone(), B[n].position.clone()] as [THREE.Bone, THREE.Quaternion, THREE.Vector3],
        );
    this.body = of(false);
    this.head = of(true);
    for (const k of Object.keys(an)) {
      const v = an[k];
      if (v === null || typeof v !== 'object' || k === 'lookW') this.was[k] = v;
      else if (k === 'cur' || k === 'face' || Array.isArray(v)) this.was[k] = structuredClone(v);
    }
    /* nobody likes a picture with their eyes shut */
    if (an.blink > 0.02) this.go = 0.2;
    an.blinkT = 1e6;
  }
  pose(look: THREE.Vector3 | null, face: Expr | null) {
    const an = this.a.an,
      w = this.was;
    an.lookW = look ?? w.lookW;
    an.lookK = look ? 1 : w.lookK;
    an.expr = face ?? w.expr;
    an.talk = face ? 0 : w.talk;
    this.go = 0.9;
  }
  step(dt: number, moving: boolean) {
    if (!(this.go > 0) && !moving) return;
    this.go -= dt;
    this.a.an.update(dt, this.a.root);
    this.put(this.body);
  }
  /** only the head and the face move. The rest stays where it was, in the middle of a step */
  private put(l: [THREE.Bone, THREE.Quaternion, THREE.Vector3][]) {
    for (const [b, r, p] of l) {
      b.quaternion.copy(r);
      b.position.copy(p);
    }
  }
  back() {
    Object.assign(this.a.an, this.was);
    this.put(this.body);
    this.put(this.head);
  }
}

/** how far away is what is drawn at this place of the glass? The depth of the last picture, read back for one point */
const probe = {
  m: null as THREE.ShaderMaterial | null,
  t: null as THREE.WebGLRenderTarget | null,
  s: new THREE.Scene(),
  c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  at(x: number, y: number) {
    const D = E.post.rt?.depthTexture,
      r = E.r;
    if (!D) return Infinity;
    if (!this.m) {
      this.m = new THREE.ShaderMaterial({
        uniforms: { tD: { value: null }, uAt: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2() } },
        vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `precision highp float;uniform sampler2D tD;uniform vec2 uAt,uNF;
          void main(){float d=texture2D(tD,uAt).x,z=clamp(uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x))/256.,0.,.99999);vec3 e=fract(z*vec3(1.,255.,65025.));e-=e.yzz*vec3(1./255.,1./255.,0.);gl_FragColor=vec4(e,1.);}`,
        depthTest: false,
        depthWrite: false,
        blending: THREE.NoBlending,
      });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m);
      p.frustumCulled = false;
      this.s.add(p);
      this.t = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    }
    const u = this.m.uniforms;
    u.tD.value = D;
    u.uAt.value.set(x, y);
    u.uNF.value.set(E.cam.near, E.cam.far);
    r.setRenderTarget(this.t);
    r.render(this.s, this.c);
    const b = new Uint8Array(4);
    r.readRenderTargetPixels(this.t!, 0, 0, 1, 1, b);
    r.setRenderTarget(null);
    return (b[0] / 255 + b[1] / 255 / 255 + b[2] / 255 / 65025) * 256;
  },
};

interface Plan {
  mode: 'wide' | 'tall' | 'flat';
  /** the frame, and the back of the camera */
  f: { x: number; y: number; w: number; h: number };
  p: { x: number; y: number; w: number; h: number };
}
const plan = (W: number, H: number): Plan => {
  if (W >= 860 && H >= 500) {
    const ph = 138,
      fh = Math.min(H - ph - 26, (W - 60) * 0.75),
      fw = (fh * 4) / 3,
      pw = Math.min(W, 1080);
    return { mode: 'wide', f: { x: (W - fw) / 2, y: (H - ph - fh) / 2, w: fw, h: fh }, p: { x: (W - pw) / 2, y: H - ph, w: pw, h: ph } };
  }
  if (H >= W) {
    const fw = Math.min(W - 12, (H - 380) * 1.34),
      fh = fw * 0.75,
      y = 60;
    return { mode: 'tall', f: { x: (W - fw) / 2, y, w: fw, h: fh }, p: { x: 0, y: y + fh + 12, w: W, h: H - y - fh - 12 } };
  }
  const pw = clamp(W - ((H - 16) * 4) / 3 - 26, 268, 380),
    fw = Math.min(W - pw - 20, ((H - 16) * 4) / 3),
    fh = fw * 0.75;
  return { mode: 'flat', f: { x: 8 + (W - pw - 20 - fw) / 2, y: (H - fh) / 2, w: fw, h: fh }, p: { x: W - pw, y: 0, w: pw, h: H } };
};

class Camera {
  o: Over;
  private P!: Plan;
  private pos = new THREE.Vector3();
  private home = new THREE.Vector3();
  private reach = REACH;
  private yaw = 0;
  private pitch = 0;
  private tilt = 0;
  private zoom = 45;
  /** what should be sharp: somebody, a point in the world, or everything */
  private sharp: { who?: Actor; at?: THREE.Vector3; name: string } | null = null;
  private dof = 0;
  private focus = 4;
  private light = 0;
  private face = 0;
  private here = false;
  private dial: Dial = 'zoom';
  private t0 = E.t;
  private was: { fov: number; p: any; face: any; vis: boolean; root: string; shown: THREE.Object3D | null };
  private sitters = new Map<Actor, Sitter>();
  private me: Actor | null;
  private lateStep = () => this.aim();
  private keys = new Set<string>();
  private disc = { x: 0, y: 0 };
  private finder = h('div', { class: 'finder' }, h('i', { class: 'vig' }), h('i', { class: 'spot' }), h('i', { class: 'mid' }));
  private back = h('div', { class: 'camback' });
  private body = h('div', { class: 'board' });
  private dialEl = h('div', { class: 'dial' });
  private five = h('div', { class: 'five' });
  private shutter!: HTMLElement;
  private count = h('div', { class: 'count' });
  private walk = h('div', { class: 'stroll' }, h('i'));
  private ruler: { el: HTMLElement; tape: HTMLElement; out: HTMLElement; draw(): void } | null = null;
  private out: Out | null = null;
  private busy = false;
  private moved = 0;
  private size = '';
  private glass = '';
  private hand = '';
  /** fingers that are on it. No button is exchanged under a finger that is pressing it */
  private fingers = new Set<number>();
  private spotT = 0;
  private faces: Actor[] = [];
  private lastWay = '';
  private off: (() => void)[] = [];

  constructor() {
    const c = E.cam,
      e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'),
      P = E.player,
      p = E.post.p;
    this.pos.copy(c.position);
    this.yaw = e.y;
    this.pitch = clamp(e.x, -1.3, 1.3);
    this.me = E.world!.actors.includes(P.a) ? P.a : null;
    const root = this.me?.root ?? (P.mode === 'dog' ? P.dog!.root : null);
    this.was = {
      fov: c.fov,
      p: { dof: p.dof, focus: p.focus, range: p.range, vig: p.vig, grain: p.grain, flash: p.flash },
      face: { p: E.pool.face.p.clone(), c: E.pool.face.c.clone(), i: E.pool.face.i, r: E.pool.face.r },
      vis: root?.visible ?? false,
      root: ui.root?.style.visibility || '',
      shown: root,
    };
    /* on foot, somebody who is only hidden because the game's camera stands too close is there */
    if (P.mode === 'foot' && !E.cine && this.me && !P.hidden) this.was.vis = true;
    /* the middle of the circle: whoever you are. In the middle of a cutscene: where the camera stands */
    if (E.cine || P.mode === 'none') this.home.copy(c.position);
    else this.home.copy(P.pos).setY(P.pos.y + (P.mode === 'dog' ? 0.4 : 1.25));
    this.reach = Math.max(REACH, this.home.distanceTo(c.position) + 1);
    this.o = over('camera', 'Camera', (a) => this.step(a), { stick: () => false });
    if (ui.root) ui.root.style.visibility = 'hidden';
    E.draw = true;
    this.o.el.append(this.finder, this.back);
    E.late.push(this.lateStep);
    for (const a of E.world!.actors as Actor[]) if (a.an?.blink > 0.02) this.sitter(a);
    this.build();
    /* the same picture on the same place of the glass, only cut out. On an upright phone that would be a keyhole */
    this.zoom = (2 * Math.atan((Math.tan((c.fov * rad) / 2) * this.P.f.h) / innerHeight)) / rad;
    this.zoom = clamp(this.zoom, this.P.mode === 'tall' ? 38 : 26, 62);
    this.hands();
    this.pick('zoom', true);
    snd('case', { v: 0.7 });
    this.o.el.animate?.([{ opacity: 0 }, { opacity: 1 }], calm() ? 0 : 160);
  }

  // ---- the camera in your hands
  private build() {
    const W = innerWidth,
      H = innerHeight,
      P = (this.P = plan(W, H)),
      { f, p } = P,
      put = (e: HTMLElement, b: { x: number; y: number; w: number; h: number }) =>
        Object.assign(e.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
    this.size = W + 'x' + H;
    this.hand = inHand();
    const el = this.o.el;
    el.classList.remove('wide', 'tall', 'flat');
    el.classList.add(P.mode);
    put(this.finder, f);
    put(this.back, p);
    const paint = D.sheet(p.w, p.h, (g) => board(g, p.w, p.h, P.mode));
    paint.className = 'desk';
    this.body.replaceChildren();
    this.five.replaceChildren(
      ...DIALS.map(([d, n]) =>
        h('button', { class: 'masking', type: 'button', 'data-d': d, onclick: () => (this.dial === d ? this.turn(1) : this.pick(d)) }, n),
      ),
    );
    this.shutter = h('button', {
      class: 'shutter',
      type: 'button',
      'aria-label': 'Take the picture',
      onclick: () => this.press(),
      html: '<i></i>' + cap('use'),
    });
    const away = h('button', {
      class: 'masking shut',
      type: 'button',
      onclick: () => this.close(),
      html: (E.input.dev === 'pad' ? cap('crouch') : cap('pause')) + 'Put it away',
    });
    this.left();
    this.body.append(this.dialEl, this.five, this.count, this.shutter);
    this.back.replaceChildren(paint, this.body);
    for (const e of el.querySelectorAll('.shut, .stroll, .keylist')) e.remove();
    el.append(away);
    if (P.mode === 'wide') this.help();
    if (thumb()) (P.mode === 'flat' ? this.finder : this.body).append(this.walk);
    this.out?.fit();
  }
  /** what the keys do, in small letters beside the frame */
  private help() {
    const el = this.o.el;
    el.querySelector('.keylist')?.remove();
    if (this.P.mode !== 'wide' || thumb()) return;
    const k = (s: string) =>
        s
          .split(' ')
          .map((x) => `<kbd>${x}</kbd>`)
          .join(''),
      pad = E.input.dev === 'pad',
      rows: [string, string][] = pad
        ? [
            [k('L'), 'walk'],
            [k('R'), 'look'],
            [k('LB RB'), 'down, up'],
            [k('◂ ▸'), 'what to change'],
            [k('▾ ▴'), 'how much'],
            [k('A'), 'take it'],
            [k('B'), 'put it away'],
          ]
        : [
            [k('W A S D'), 'walk'],
            [k('C') + k('Space'), 'down, up'],
            ['<em>Drag</em>', 'look around'],
            ['<em>Click</em>', 'sharp here'],
            [k('Q T'), 'what to change'],
            [k('F R'), 'how much'],
            [k('E'), 'take it'],
          ],
      e = h('ul', { class: 'keylist', html: rows.map(([a, b]) => `<li>${a}<span>${b}</span></li>`).join('') });
    el.append(e);
  }
  /** how many places are left in the album */
  private left() {
    const n = Math.max(0, SIZE.room - album.filter(isOwn).length);
    this.count.replaceChildren(h('b', {}, String(n)), h('span', {}, n === 1 ? 'print left' : 'prints left'));
  }
  private pick(d: Dial, quiet = false) {
    this.dial = d;
    if (!quiet) snd('click', { v: 0.5 });
    for (const b of this.five.querySelectorAll<HTMLElement>('button')) b.setAttribute('aria-pressed', String(b.dataset.d === d));
    this.ruler = null;
    if (d === 'zoom')
      this.rule(
        (x) => (WIDE - NEAR) * x,
        () => WIDE - this.zoom,
        (n) => (this.zoom = clamp(WIDE - n, NEAR, WIDE)),
        () => `${Math.round(this.zoom)}°`,
        ['wide', 'near'],
      );
    else if (d === 'tilt')
      this.rule((x) => LEAN * (2 * x - 1), () => this.tilt, (n) => (this.tilt = Math.abs(n) < 0.6 ? 0 : clamp(n, -LEAN, LEAN)), () => `${this.tilt > 0 ? '+' : ''}${Math.round(this.tilt)}°`, ['left', 'right']); // prettier-ignore
    else this.chips();
  }
  /** a paper ruler under a needle: drag it, or use the two ends */
  private rule(at: (x: number) => number, get: () => number, set: (n: number) => void, say: () => string, ends: [string, string]) {
    const lo = at(0),
      hi = at(1),
      step = 9,
      w = (hi - lo) * step,
      c = D.sheet(w + 60, 40, (g) => {
        g.fillStyle = '#f0e3bf';
        g.fillRect(0, 0, w + 60, 40);
        D.fibres(g, 0, 0, w + 60, 40, 4, 0.8);
        g.fillStyle = '#3a2f28';
        for (let i = 0; i <= hi - lo; i++) {
          const big = Math.round(lo + i) % 10 === 0,
            half = Math.round(lo + i) % 5 === 0;
          g.fillRect(30 + i * step - 0.6, 0, 1.2, big ? 18 : half ? 13 : 8);
          if (big) {
            g.font = "700 12px 'Courier Prime', monospace";
            g.textAlign = 'center';
            g.fillText(String(Math.abs(Math.round(this.dial === 'zoom' ? WIDE - lo - i : lo + i))), 30 + i * step, 33);
          }
        }
      }),
      strip = h('div', { class: 'strip' }, c),
      out = h('b', { class: 'num' }),
      el = h(
        'div',
        { class: 'ruler', role: 'slider', 'aria-label': DIALS.find((x) => x[0] === this.dial)![1], tabindex: -1 },
        strip,
        h('i', { class: 'needle' }),
      ),
      end = (s: string, k: number) => h('button', { class: 'end', type: 'button', onclick: () => this.turn(k) }, s);
    this.dialEl.className = 'dial rule';
    this.dialEl.replaceChildren(end(ends[0], -1), el, end(ends[1], 1), out);
    let shown = NaN;
    this.ruler = {
      el,
      tape: strip,
      out,
      draw: () => {
        const n = get();
        if (n === shown) return;
        shown = n;
        strip.style.transform = `translateX(${-(30 + (n - lo) * step)}px)`;
        out.textContent = say();
        el.setAttribute('aria-valuetext', out.textContent);
      },
    };
    this.ruler.draw();
    let id = -1,
      x = 0;
    el.onpointerdown = (e) => {
      id = e.pointerId;
      x = e.clientX;
      grab(el, id);
      e.stopPropagation();
    };
    el.onpointermove = (e) => {
      if (e.pointerId !== id) return;
      set(get() - (e.clientX - x) / step);
      x = e.clientX;
    };
    el.onpointerup = el.onpointercancel = () => (id = -1);
  }
  private chips() {
    const e = this.dialEl,
      b = (t: string, on: boolean, f: () => void, cls = '') =>
        h(
          'button',
          { class: 'chip ' + cls, type: 'button', 'aria-pressed': String(on), onclick: () => (f(), snd('click', { v: 0.4 }), this.chips()) },
          t,
        );
    e.className = 'dial chips';
    if (this.dial === 'light') e.replaceChildren(...LIGHTS.map((t, i) => b(t, this.light === i, () => (this.light = i))));
    else if (this.dial === 'sharp') {
      this.faces = this.inFrame();
      const l = this.sharps();
      e.replaceChildren(
        ...l.map((s) =>
          b(s?.name ?? 'All of it', s ? !!this.sharp && (s.who ? this.sharp.who === s.who : !this.sharp.who) : !this.sharp, () => this.sharpen(s)),
        ),
        h('span', { class: 'camhint' }, thumb() ? 'Or touch it.' : 'Or click on it.'),
      );
    } else
      e.replaceChildren(
        ...(this.was.shown
          ? FACES.filter((f) => this.me || !f[1] || f[1] === 'gone').map((f) => b(f[0], FACES[this.face] === f, () => this.wear(FACES.indexOf(f))))
          : []),
        b('Look here', this.here, () => this.look(!this.here), 'apart'),
      );
  }
  /** what can be made sharp from here: all of it, whoever is in the frame, and the middle */
  private sharps(): (NonNullable<Camera['sharp']> | null)[] {
    return [
      null,
      ...this.faces.map((a) => ({ who: a, name: a === this.me ? 'Me' : VOICE[a.id]?.n || 'Somebody' })),
      this.sharp?.at ? { ...this.sharp, name: 'That' } : { name: 'The middle' },
    ];
  }
  private sharpen(s: Camera['sharp']) {
    if (s && !s.who && !s.at) return this.point(0.5, 0.5);
    this.sharp = s;
    this.spotT = s ? 1.4 : 0;
  }
  /** make sharp what is at this place of the frame, 0 to 1 */
  private point(x: number, y: number) {
    const f = this.P.f,
      gx = (f.x + x * f.w) / innerWidth,
      gy = 1 - (f.y + y * f.h) / innerHeight;
    /* a face is worth more than what is behind it */
    let who: Actor | null = null,
      best = 0.09;
    for (const a of this.inFrame()) {
      a.headPos(v).project(E.cam);
      const d = Math.hypot(((v.x * 0.5 + 0.5 - gx) * innerWidth) / f.h, ((v.y * 0.5 + 0.5 - gy) * innerHeight) / f.h);
      if (d < best) {
        best = d;
        who = a;
      }
    }
    if (who) this.sharp = { who, name: '' };
    else {
      const z = probe.at(gx, gy);
      v.set(gx * 2 - 1, gy * 2 - 1, 0.5)
        .unproject(E.cam)
        .sub(E.cam.position)
        .normalize();
      const k = v.dot(E.cam.getWorldDirection(q));
      this.sharp = { at: E.cam.position.clone().addScaledVector(v, Math.min(z, 120) / k), name: 'That' };
    }
    this.spotT = 1.4;
    snd('click', { v: 0.35, r: 1.4 });
    if (this.dial === 'sharp') this.chips();
  }
  /** whoever can be seen in the frame, the nearest first */
  private inFrame(): Actor[] {
    const o: [number, Actor][] = [];
    for (const a of (E.world?.actors || []) as Actor[]) {
      if (!a.B?.bones?.head || !a.an) continue;
      let on = true;
      for (let p: THREE.Object3D | null = a.root; p; p = p.parent) on &&= p.visible;
      if (!on) continue;
      a.headPos(v);
      const d = v.distanceTo(this.pos);
      q.copy(v).sub(this.pos).divideScalar(d);
      if (E.world!.phys.ray(this.pos, q, d, true) < d - 0.4) continue;
      v.project(this.lens());
      if (v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98) o.push([d, a]);
    }
    return o
      .sort((a, b) => a[0] - b[0])
      .slice(0, 3)
      .map((x) => x[1]);
  }
  private sitter(a: Actor) {
    let s = this.sitters.get(a);
    if (!s) this.sitters.set(a, (s = new Sitter(a)));
    return s;
  }
  private wear(i: number) {
    this.face = i;
    this.faced();
  }
  private look(on: boolean) {
    this.here = on;
    this.faced();
  }
  private faced() {
    const f = FACES[this.face][1];
    for (const a of (E.world?.actors || []) as Actor[]) {
      if (!a.B?.bones?.head || !a.an?.update) continue;
      const mine = a === this.me && f !== 'gone' ? (f as Expr | null) : null,
        look = this.here && this.home.distanceTo(a.root.position) < 24;
      if (!look && !mine && !this.sitters.has(a)) continue;
      this.sitter(a).pose(look ? this.pos : null, mine);
    }
  }
  /** one step more or less of whatever dial is chosen */
  private turn(d: number) {
    snd('click', { v: 0.3, r: d > 0 ? 1.15 : 0.95 });
    const round = (i: number, n: number) => (i + d + n) % n;
    if (this.dial === 'zoom') this.zoom = clamp(this.zoom - d * 2, NEAR, WIDE);
    else if (this.dial === 'tilt') this.tilt = clamp(Math.round(this.tilt + d), -LEAN, LEAN);
    else if (this.dial === 'light') this.light = round(this.light, 3);
    else if (this.dial === 'sharp') {
      this.faces = this.inFrame();
      const l = this.sharps(),
        i = this.sharp ? l.findIndex((s) => s && (this.sharp!.who ? s.who === this.sharp!.who : !s.who)) : 0;
      this.sharpen(l[round(Math.max(0, i), l.length)]);
    } else if (!this.was.shown) this.look(!this.here);
    else {
      /* the last step after "Not in it" is "Look here", so that everything can be reached with two keys */
      let i = this.face;
      do i = round(i, FACES.length);
      while (!this.me && FACES[i][1] && FACES[i][1] !== 'gone');
      if (i === 0 && d > 0) this.look(!this.here);
      this.wear(i);
    }
    if (!this.ruler) this.chips();
  }

  // ---- hands
  private hands() {
    const el = this.o.el,
      down = new Map<number, { x: number; y: number; x0: number; y0: number; t: number }>(),
      on = (t: EventTarget, n: string, g: (e: any) => void, o?: any) => {
        t.addEventListener(n, g, o);
        this.off.push(() => t.removeEventListener(n, g, o));
      };
    on(el, 'pointerdown', (e: PointerEvent) => this.fingers.add(e.pointerId), true);
    for (const n of ['pointerup', 'pointercancel']) on(window, n, (e: PointerEvent) => setTimeout(() => this.fingers.delete(e.pointerId), 90), true);
    let gap = 0;
    el.addEventListener('pointerdown', (e) => {
      if (this.out || (e.target as HTMLElement).closest('.stroll, .camback, .out, button')) return;
      down.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() });
      grab(el, e.pointerId);
      gap = 0;
    });
    el.addEventListener('pointermove', (e) => {
      const d = down.get(e.pointerId);
      if (!d) return;
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      if (down.size > 1) {
        /* two fingers: nearer, or further away */
        const [a, b] = [...down.values()],
          g = Math.hypot(a.x - b.x, a.y - b.y);
        if (gap) this.zoom = clamp((2 * Math.atan(Math.tan((this.zoom * rad) / 2) * (gap / Math.max(20, g)))) / rad, NEAR, WIDE);
        gap = g;
        return;
      }
      /* the world sticks to the finger */
      const k = (this.zoom * rad) / this.P.f.h;
      this.yaw += (dx * k) / Math.max(0.4, Math.cos(this.pitch));
      this.pitch = clamp(this.pitch + dy * k, -1.4, 1.4);
      this.moved = 0.3;
    });
    const up = (e: PointerEvent) => {
      const d = down.get(e.pointerId);
      down.delete(e.pointerId);
      gap = 0;
      if (!d || down.size || e.type === 'pointercancel' || this.out || this.busy) return;
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 8 || performance.now() - d.t > 350) return;
      const { f } = this.P,
        x = (e.clientX - f.x) / f.w,
        y = (e.clientY - f.y) / f.h;
      if (x > 0 && x < 1 && y > 0 && y < 1) this.point(x, y);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    on(
      el,
      'wheel',
      (e: WheelEvent) => {
        if (this.out) return;
        if ((e.target as HTMLElement).closest('.dial, .five')) this.turn(e.deltaY < 0 ? 1 : -1);
        else this.zoom = clamp(this.zoom + Math.sign(e.deltaY) * clamp(Math.abs(e.deltaY) / 40, 0.6, 2.4), NEAR, WIDE);
      },
      { passive: true },
    );
    /* walking with the thumb */
    let id = -1,
      cx = 0,
      cy = 0;
    const nub = this.walk.firstElementChild as HTMLElement,
      drag = (e: PointerEvent) => {
        const R = 44,
          x = (e.clientX - cx) / R,
          y = (e.clientY - cy) / R,
          k = Math.max(1, Math.hypot(x, y));
        this.disc = { x: x / k, y: -y / k };
        nub.style.transform = `translate(${(x / k) * R}px,${(y / k) * R}px)`;
      };
    this.walk.addEventListener('pointerdown', (e) => {
      const r = this.walk.getBoundingClientRect();
      cx = r.x + r.width / 2;
      cy = r.y + r.height / 2;
      id = e.pointerId;
      grab(this.walk, id);
      drag(e);
      e.stopPropagation();
    });
    this.walk.addEventListener('pointermove', (e) => e.pointerId === id && drag(e));
    for (const n of ['pointerup', 'pointercancel'])
      this.walk.addEventListener(n, () => {
        id = -1;
        this.disc = { x: 0, y: 0 };
        nub.style.transform = '';
      });
    /* arrow keys look about, so the four letters have to be told apart from them; and V puts it away again */
    on(window, 'keydown', (e: KeyboardEvent) => {
      this.keys.add(e.code);
      if (e.code === 'KeyV' && !e.repeat && !this.out && document.activeElement?.tagName !== 'INPUT') this.close();
    });
    on(window, 'keyup', (e: KeyboardEvent) => this.keys.delete(e.code));
    on(window, 'blur', () => this.keys.clear());
  }

  // ---- every frame
  private step({ hit, way, dt }: Asked) {
    /* the world stands still, and so do the wind and the water */
    E.t = this.t0;
    U.uTime.value = this.t0;
    /* somebody writes on the tape: a phone makes room for its own keys then, and that is no reason to lay everything out again */
    if (document.activeElement?.tagName === 'INPUT') return;
    const i = E.input,
      pad = i.dev === 'pad';
    if (this.size !== innerWidth + 'x' + innerHeight || (inHand() !== this.hand && !this.fingers.size)) {
      this.build();
      this.pick(this.dial, true);
    }
    /* nothing is drawn while a print is in your hand. But a glass that has been given another size is empty, and wants one more picture */
    const c = E.r.domElement,
      glass = c.width + 'x' + c.height;
    if (this.out) {
      E.draw = glass !== this.glass;
      this.glass = glass;
      return this.out.step(hit, dt);
    }
    this.glass = glass;
    if (this.busy) return;
    if (hit.has('pause') || (pad && hit.has('crouch'))) return this.close();
    if (hit.has('use')) return this.press();
    /* which dial, and how much of it */
    if (pad) {
      if (way === 'left' || way === 'right') this.next(way === 'right' ? 1 : -1);
      else if (way) this.turn(way === 'up' ? 1 : -1);
    } else {
      if (hit.has('alt')) this.next(-1);
      if (hit.has('talk')) this.next(1);
      const w = i.down.has('act') ? 'act' : i.down.has('light') ? 'light' : '';
      if (w && (w !== this.lastWay || (this.wait -= dt) < 0)) {
        this.wait = w !== this.lastWay ? 0.34 : 0.07;
        if (this.ruler || w !== this.lastWay) this.turn(w === 'act' ? 1 : -1);
      }
      this.lastWay = w;
    }
    /* look */
    const k = this.zoom / 52,
      on = (a: Act) => (i.down.has(a) ? 1 : 0);
    if (pad) {
      this.yaw -= i.lx * k;
      this.pitch = clamp(this.pitch - i.ly * k, -1.4, 1.4);
      if (i.lx || i.ly) this.moved = 0.3;
    } else {
      const ax = on('right') - on('left'),
        ay = on('up') - on('down');
      this.yaw -= ax * k * 0.9 * dt;
      this.pitch = clamp(this.pitch + ay * k * 0.7 * dt, -1.4, 1.4);
      if (ax || ay) this.moved = 0.3;
    }
    /* walk */
    let mx = i.mx,
      my = i.my;
    if (!pad && (on('left') || on('right') || on('up') || on('down'))) {
      const K = (c: string) => (this.keys.has(c) ? 1 : 0);
      mx = K('KeyD') - K('KeyA');
      my = K('KeyW') - K('KeyS');
    }
    mx += this.disc.x;
    my += this.disc.y;
    const mz = pad ? on('run') - on('alt') : on('skip') - on('crouch'),
      s = (!pad && i.down.has('run') ? 3 : 1.5) * dt;
    if (mx || my || mz) {
      const a = Math.sin(this.yaw),
        c = Math.cos(this.yaw);
      this.go((c * mx - a * my) * s, mz * s * 0.7, (-a * mx - c * my) * s);
      this.moved = 0.3;
    }
    this.moved -= dt;
    for (const x of this.sitters.values()) x.step(dt, this.here && this.moved > 0);
    this.ruler?.draw();
  }
  private wait = 0;
  private next(d: number) {
    const i = DIALS.findIndex((x) => x[0] === this.dial);
    this.pick(DIALS[(i + d + DIALS.length) % DIALS.length][0]);
  }
  /** a step, one direction after the other, so that a wall is something to slide along */
  private go(x: number, y: number, z: number) {
    const W = E.world!,
      p = this.pos,
      R = 0.2;
    for (const [ax, s] of [
      ['x', x],
      ['z', z],
      ['y', y],
    ] as const) {
      if (!s) continue;
      v.set(0, 0, 0)[ax] = Math.sign(s);
      const free = W.phys.ray(p, v, Math.abs(s) + R) - R;
      p[ax] += Math.sign(s) * clamp(free, 0, Math.abs(s));
    }
    v.copy(p).sub(this.home);
    if (v.length() > this.reach) p.copy(this.home).add(v.setLength(this.reach));
    const low = W.phys.ground(p.x, p.z, p.y, 0.05) + 0.2;
    if (p.y < low) p.y = low;
  }
  /** the eye itself, for the print and for finding out what is in the frame */
  private lens(c = this.eye) {
    c.near = E.cam.near;
    c.far = E.cam.far;
    c.position.copy(this.pos);
    c.rotation.set(this.pitch, this.yaw, -this.tilt * rad, 'YXZ');
    c.fov = this.zoom;
    c.aspect = 4 / 3;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    return c;
  }
  private eye = new THREE.PerspectiveCamera();
  /** after the game's own camera has had its say */
  private aim() {
    const c = E.cam,
      { f } = this.P,
      dt = E.dt;
    c.up.set(0, 1, 0);
    c.position.copy(this.pos);
    c.rotation.set(this.pitch, this.yaw, -this.tilt * rad, 'YXZ');
    c.fov = this.zoom;
    /* the glass is a piece of a much larger picture whose middle is the middle of the frame */
    c.setViewOffset(f.w, f.h, -f.x, -f.y, innerWidth, innerHeight);
    c.updateMatrixWorld();
    if (this.was.shown) this.was.shown.visible = this.was.vis && FACES[this.face][1] !== 'gone';
    /* sharpness */
    let want = this.focus;
    const s = this.sharp;
    if (s) {
      if (s.who) s.who.headPos(v);
      else if (s.at) v.copy(s.at);
      const w = v.clone();
      want = Math.max(0.15, w.sub(this.pos).dot(c.getWorldDirection(q)));
      const e = this.finder.children[1] as HTMLElement;
      if (this.spotT > 0) {
        this.spotT -= dt;
        v.project(c);
        e.style.left = (((v.x * 0.5 + 0.5) * innerWidth - f.x) / f.w) * 100 + '%';
        e.style.top = (((0.5 - v.y * 0.5) * innerHeight - f.y) / f.h) * 100 + '%';
      }
      e.style.opacity = String(clamp(this.spotT * 2));
    } else (this.finder.children[1] as HTMLElement).style.opacity = '0';
    this.focus = damp(this.focus, want, 9, dt);
    this.dof = damp(this.dof, s ? 0.95 : 0, 9, dt);
    const p = E.post.p;
    p.dof = this.dof < 0.01 ? 0 : this.dof;
    p.focus = this.focus;
    p.range = clamp(this.focus * 0.85, 0.5, 9);
    p.vig = 0;
    p.grain = 0;
    this.lamp();
  }
  /** the light of the camera itself: the soft lamp the cutscenes use for faces */
  private lamp() {
    const F = E.pool.face,
      w = this.was.face;
    if (!this.light) {
      F.p.copy(w.p);
      F.c.copy(w.c);
      F.i = w.i;
      F.r = w.r;
      return;
    }
    const c = E.cam,
      fwd = c.getWorldDirection(q).clone(),
      right = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion),
      d = clamp(this.sharp ? this.focus : this.near, 0.8, 7),
      k = 0.75 + 0.5 * clamp(E.pool.faceK);
    if (this.light === 1) {
      F.p.copy(this.pos).addScaledVector(right, 0.12);
      F.p.y += 0.28;
      F.c.set('#fff0dc');
      F.i = k * 1.25 * Math.pow(d, 1.7);
      F.r = d * 3 + 3;
    } else {
      F.p
        .copy(this.pos)
        .addScaledVector(fwd, d * 0.72)
        .addScaledVector(right, 0.5 + d * 0.42);
      F.p.y += 0.35 + d * 0.1;
      F.c.set('#ffcf98');
      F.i = k * 2.1 * Math.pow(0.5 + d * 0.45, 1.7);
      F.r = 3 + d * 1.6;
    }
    if ((this.nearT -= E.dt) < 0) {
      /* how far away are the people it should light? */
      this.nearT = 0.35;
      const a = this.inFrame()[0];
      this.near = a ? a.headPos(v).distanceTo(this.pos) : 3;
    }
  }
  private near = 3;
  private nearT = 0;

  // ---- the button
  private press() {
    if (this.busy || this.out) return;
    this.busy = true;
    /* whatever happens to the picture: the camera can always be put away */
    const late = setTimeout(() => (this.busy = false), 12000);
    const flash = this.light > 0;
    snd(flash ? 'flash' : 'snap', { v: flash ? 0.8 : 1 });
    snd('button', { v: 0.8 });
    this.shutter.classList.add('down');
    if (!calm()) {
      const e = h('i', { class: flash ? 'flash' : 'blink' });
      this.finder.append(e);
      setTimeout(() => e.remove(), 260);
    }
    const s = scene(),
      text = whereAmI(s.id, s.name),
      { f } = this.P,
      p = E.post.p;
    /* what is drawn next is what is on the print */
    E.shots.push(async (from) => {
      const c = this.lens().clone(),
        kx = from.width / innerWidth,
        ky = from.height / innerHeight,
        rough = Object.assign(document.createElement('canvas'), { width: PRINT.pw, height: PRINT.ph });
      rough.getContext('2d')!.drawImage(from, f.x * kx, f.y * ky, f.w * kx, f.h * ky, 0, 0, PRINT.pw, PRINT.ph);
      const fine = await expose(PRINT.pw, PRINT.ph, {
        cam: c,
        fine: true,
        /* a blur is as wide as the window is high; on the print it has to be as wide as it was in the frame */
        p: { dof: p.dof * Math.min(2.4, innerHeight / f.h), vig: 0.36, grain: this.was.p.grain * 0.4 },
      }).catch(() => null);
      clearTimeout(late);
      this.busy = false;
      this.shutter.classList.remove('down');
      if (!this.o.el.isConnected || this.out) return;
      this.out = new Out(this.o.el, fine ?? rough, text, s.id, (note) => {
        this.out = null;
        E.draw = true;
        this.left();
        if (note) this.say(note);
      });
    });
  }
  private say(t: string) {
    this.o.el.querySelector('.camsaid')?.remove();
    const e = h('p', { class: 'camsaid', role: 'status' }, t);
    this.finder.append(e);
    setTimeout(() => e.remove(), 1600 + t.length * 55);
  }
  private close() {
    if (this.busy) return;
    this.out?.drop();
    for (const f of this.off) f();
    for (const s of this.sitters.values()) s.back();
    E.late = E.late.filter((x) => x !== this.lateStep);
    const w = this.was,
      F = E.pool.face,
      c = E.cam;
    if (w.shown) w.shown.visible = w.vis;
    F.p.copy(w.face.p);
    F.c.copy(w.face.c);
    F.i = w.face.i;
    F.r = w.face.r;
    Object.assign(E.post.p, w.p);
    c.clearViewOffset();
    c.fov = w.fov;
    E.size();
    if (ui.root) ui.root.style.visibility = w.root;
    dryLab();
    snd('case', { v: 0.5, r: 0.9 });
    this.o.close();
  }
}

/** a print has come out of the camera and lies in your hand */
class Out {
  private el = h('div', { class: 'out' });
  private p: Print;
  private note = h('p', { class: 'fact' }, HOLD + '.');
  private row = h('div', { class: 'doing' });
  private done = false;
  private saving = false;
  constructor(
    host: HTMLElement,
    private c: HTMLCanvasElement,
    text: string,
    private sc: string | undefined,
    private gone: (note?: string) => void,
  ) {
    const b = (k: Act, t: string, f: () => void, name = cap(k)) =>
      h('button', { class: 'masking do k-' + k, type: 'button', onclick: f, html: `${name}<span>${t}</span>` });
    this.p = new Print(c, { w: 100, cap: text, date: labDate({ sc }), seed: 1 + Math.floor(Math.random() * 1e6), edit: () => {}, develop: true });
    this.row.append(
      b('use', full() ? 'Keep it, the oldest goes' : 'Keep', () => this.keep()),
      ...(canSave() ? [b('act', 'Save', () => this.save())] : []),
      b('pause', 'Again', () => this.again(), thumb() ? '' : E.input.dev === 'pad' ? cap('crouch') : cap('pause')),
    );
    this.el.append(this.p.el, h('div', { class: 'below' }, this.row, this.note));
    host.append(this.el);
    /* the camera itself steps back: there is one thing in your hand now, and Esc means one thing only */
    host.classList.add('printing');
    this.fit();
    /* the picture behind it stands still, so nobody has to draw it again */
    E.draw = false;
    const motor = calm() ? null : A.loop('whir', { v: 0.35, bus: (A.bus as any).ui ? ('ui' as 'music') : 'music' });
    snd('slide', { v: 0.9 });
    const s = this.p.el.animate?.([{ transform: 'translateY(110vh) rotate(-3deg)' }, { transform: 'translateY(0) rotate(-0.7deg)' }], {
      duration: calm() ? 1 : 620,
      easing: 'cubic-bezier(.18,.7,.25,1)',
    });
    this.p.el.style.transform = 'rotate(-0.7deg)';
    setTimeout(() => motor?.stop(0.12), 560);
    void (s?.finished ?? Promise.resolve()).catch(() => 0);
    void this.p.develop(2.5, calm(), () => snd('tapestrip', { v: 0.8 }));
  }
  /** as large as it can be beside its buttons */
  fit() {
    const W = innerWidth,
      H = innerHeight,
      k = PRINT.w / PRINT.h,
      flat = H < 500 && W > H;
    this.p.size(Math.floor(flat ? Math.min((H - 20) * k, W - 190) : Math.min(W - 20, 780, (H - 170) * k)));
  }
  step(hit: Set<Act>, _dt: number) {
    if (this.p.writing || this.done) return;
    const back = hit.has('pause') || (hit.has('crouch') && E.input.dev === 'pad');
    if (back) this.again();
    else if (hit.has('use')) this.keep();
    else if (hit.has('act')) this.save();
    else if (hit.has('talk')) this.p.write();
  }
  private async keep() {
    if (this.done) return;
    this.done = true;
    const pic = await own(this.c, this.p.cap).catch(() => null);
    if (!pic) {
      /* nobody is left standing in front of a print that does not go away */
      this.done = false;
      this.note.textContent = 'It did not go into the shoebox. Save it, or try again.';
      return;
    }
    if (this.sc) pic.sc = this.sc;
    snd('lid', { v: 0.6 });
    this.leave(pic.loose ? 'There is no room to keep it for good. Save it from the shoebox before you close the game.' : 'It is in the shoebox.');
  }
  private save() {
    if (this.saving || !canSave()) return;
    this.saving = true;
    this.note.textContent = 'One moment.';
    void this.p.save().then((r) => {
      this.saving = false;
      this.note.textContent = SAID[r];
      if (r === 'saved' || r === 'shared') snd('saved');
      if (r === 'no') this.row.querySelector('.k-act')?.remove();
    });
  }
  private again() {
    if (this.done) return;
    this.done = true;
    snd('paper', { v: 0.6 });
    this.leave();
  }
  private leave(note?: string) {
    const end = () => this.drop();
    this.el.parentElement?.classList.remove('printing');
    this.gone(note);
    if (calm() || !this.el.animate) return end();
    this.el.inert = true;
    this.el.style.pointerEvents = 'none';
    this.p.el.animate(
      note
        ? [{ transform: 'rotate(-0.7deg)' }, { transform: 'translate(34vw,46vh) rotate(9deg) scale(.12)', opacity: 0.2 }]
        : [{ transform: 'rotate(-0.7deg)' }, { transform: 'translateY(108vh) rotate(5deg)' }],
      { duration: 300, easing: 'ease-in' },
    ).onfinish = end;
    this.el.lastElementChild!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
    setTimeout(end, 500);
  }
  drop() {
    this.el.remove();
  }
}

/** the back of the camera: grey board, a strip of black cloth tape along the edge, and June's marker */
function board(g: D.G, w: number, hh: number, mode: Plan['mode']) {
  const R = rng(17);
  g.save();
  g.beginPath();
  if (mode === 'wide') g.roundRect(0, 0, w, hh + 30, [16, 16, 0, 0]);
  else g.rect(0, 0, w, hh);
  g.clip();
  const q = g.createLinearGradient(0, 0, 0, hh);
  q.addColorStop(0, '#a5835a');
  q.addColorStop(0.5, '#8f6e49');
  q.addColorStop(1, '#6f5336');
  g.fillStyle = q;
  g.fillRect(0, 0, w, hh);
  D.fibres(g, 0, 0, w, hh, 21, 1.3);
  /* corrugated: it shows where it has been bent */
  for (let x = 3; x < w; x += 7) {
    g.fillStyle = `rgba(255,232,196,${0.018 + R() * 0.03})`;
    g.fillRect(x, 0, 2.4, hh);
    g.fillStyle = `rgba(40,22,8,${0.02 + R() * 0.035})`;
    g.fillRect(x + 3, 0, 2, hh);
  }
  for (let i = 0; i < 9; i++) {
    const x = R() * w,
      y = R() * hh,
      r = 30 + R() * 80,
      s = g.createRadialGradient(x, y, 0, x, y, r),
      c = R() < 0.5 ? '50,28,10' : '232,200,156';
    s.addColorStop(0, `rgba(${c},${0.05 + R() * 0.08})`);
    s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = s;
    g.fillRect(0, 0, w, hh);
  }
  /* black cloth tape round the edge that faces the picture */
  const cloth = (x: number, y: number, a: number, b: number) => {
    g.fillStyle = '#221c1a';
    g.fillRect(x, y, a, b);
    for (let i = 0; i < Math.max(a, b); i += 2) {
      g.fillStyle = `rgba(255,240,220,${R() * 0.08})`;
      if (a > b) g.fillRect(x + i, y, 1, b);
      else g.fillRect(x, y + i, a, 1);
    }
    g.fillStyle = 'rgba(0,0,0,.35)';
    if (a > b) g.fillRect(x, y + b, a, 2.5);
    else g.fillRect(x + a, y, 2.5, b);
  };
  if (mode === 'flat') cloth(0, 0, 9, hh);
  else cloth(0, 0, w, 9);
  g.restore();
  if (mode === 'wide') {
    /* what others make people say, June does not. Written on the cardboard itself: what is on tape in here can be pressed */
    g.save();
    g.translate(w < 1000 ? 84 : 116, hh - 29);
    g.rotate(-0.05);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    marker(g, 'Say nothing.', 0, 0, 19, w < 1000 ? 124 : 160, 'rgba(34,24,18,.82)');
    g.restore();
  }
}
