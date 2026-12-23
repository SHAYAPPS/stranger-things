// RAY. A field of speakers on posts, no power anywhere, and one of them is counting, in a small voice. Nearer is louder; the needle on the nearest one
// shows it too, and close by the words can be read. He has counted since Monday, and he never loses count.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { Murmur, mouthAt, plan, printFor, type Plan } from '../../core/sound/voice';
import { clamp, damp, lerp, rng, smooth, wrapA, V, PI, TAU } from '../../core/util';
import { Builder } from '../../gfx/builder';
import { halo } from '../../gfx/fx';
import { mat } from '../../gfx/materials';
import { F, paint } from '../../kit/signs';
import type { World } from '../../core/world';
import type { Dir } from '../../story/director';
import { cable } from '../../story/kit';
import { ui, h as make } from '../../ui/ui';
import { Needle, snd } from './bench';
/** where a post stands: a place on the ground, or a place with a facing (the way the speaker looks), a row and a number */
export type Post = THREE.Vector3 | number[] | { p: THREE.Vector3 | number[]; yaw?: number; row?: string; n?: number };
/** something a wrong speaker says. With `row`, only a speaker in that row says it */
export type Said = string | { t: string; row?: string };
export interface WhisperOut {
  /** the posts that counted, in the order in which they were found */
  found: number[];
  /** how many silent ones he held to his ear on the way */
  wrong: number;
  said: string[];
  secs: number;
}
export interface WhisperOpts {
  /** the number it begins with, and what is said for a number (`spell`; '' is a crackle in the line) */
  from?: number;
  say?: (n: number) => string;
  /** whose small voice it is: an id from the cast */
  voice?: string;
  /** loudness close by, and how far it carries (2 is faint, 5 can be heard all over the field) */
  v?: number;
  ref?: number;
  talk?: Said[];
  label?: string;
  goal?: string;
  /** who says it: a voice from cast.ts, and the name in the subtitle */
  who?: string;
  name?: (row: string, n: number) => string;
  /** put up posts and speakers as well, for a place that has none */
  build?: boolean;
  /** height of the speaker over the foot of its post, and how far it stands out from it */
  h?: number;
  out?: number;
  /** a place with speakers of its own: take this one away while he holds it, and put it back */
  hide?: (i: number, gone: boolean) => void;
  /** he has listened to a wrong one, the n-th */
  onWrong?: (i: number, n: number) => void | Promise<void>;
  /** he has found the one that counts, the k-th (from 0). It goes on counting while he talks; the next one starts when this is over */
  onFind?: (k: number, i: number) => void | Promise<void>;
  /** he has been looking for this long without finding it (30, 60, 90 seconds) */
  onLost?: (secs: number) => void;
}
export interface Whispers {
  done: Promise<WhisperOut>;
  /** 0..1, how strong the voice is where the player stands */
  readonly level: number;
  /** the post that is counting now, or -1 */
  readonly real: number;
  /** the number that is being said, or comes next */
  readonly number: number;
  /** the post whose speaker is in his hand, or -1 */
  readonly holding: number;
  off(): void;
}
/** what the loudspeakers of a drive-in remember */
export const OLD_TALK: Said[] = [
  { t: "Row F, you're fogging up. Row F. We can see that from here.", row: 'F' },
  'The snack bar closes in five minutes. ...The snack bar has closed.',
  "That's four in the trunk, sir. We can count.",
  'Would the owner of the blue wagon come back, please. You left your grandmother.',
  "Hang up your speaker before you drive off. That's *every* week, Arvid.",
  "It's only a picture, folks. Please get back in your cars.",
  'Lost, in row D: one shoe. It is still warm.',
  'Hello? ...Is this on? ...Is anybody *on*?',
  "Rain's coming. You'll see it on the screen first.",
  "Tonight's second feature is the first feature. The other can is empty.",
];
// ---- the voice
const ONES = 'zero one two three four five six seven eight nine ten - twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  ),
  TENS = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
/** a number (up to 999,999) the way a boy says it. What comes after ten has no word: that number never appears in this game (names.md), and the answer is '' */
export function spell(n: number): string {
  const a = n % 100,
    h = Math.floor(n / 100) % 10,
    k = Math.floor(n / 1000);
  if (a === 11 || k % 100 === 11) return '';
  const l = a < 20 ? ONES[a] : TENS[Math.floor(a / 10)] + (a % 10 ? '-' + ONES[a % 10] : '');
  return [k && spell(k) + ' thousand', h && ONES[h] + ' hundred', (a || !n) && (n > 99 ? 'and ' : '') + l]
    .filter(Boolean)
    .join(h && k ? ', ' : ' ')
    .replace(', and', ' and');
}
/**
 * Somebody small who counts, out of a loudspeaker of four inches. It goes on without any sound as well: what is being said, and how loud it is at this
 * moment, is known either way
 */
class Counting {
  text = '';
  /** 0..1, how loud it is at this moment */
  amp = 0;
  /** seconds since this number began, and how many have been said to the end */
  t = 0;
  done = 0;
  /** there is a crackle in the line instead of a number */
  crack = false;
  private gap = 0.1;
  private p: Plan | null = null;
  private m: Murmur | null = null;
  private to: { g: GainNode; into: AudioNode } | null = null;
  private v = 1;
  constructor(
    public n: number,
    private who: string,
    private say: (n: number) => string,
    private ref: number,
    public at: THREE.Vector3,
  ) {}
  /** 0..1, how far it is with this number. 1 while it takes a breath */
  get k() {
    return this.p ? this.t / this.p.end : 1;
  }
  vol(v: number, t = 0.4) {
    this.v = v;
    if (this.to && A.c) this.to.g.gain.setTargetAtTime(v, A.c.currentTime, t);
  }
  private begin() {
    const c = A.c;
    this.text = this.say(this.n);
    this.crack = !this.text;
    this.t = 0;
    this.p = plan(this.text || 'Four thousand.', 4, printFor(this.who), {});
    if (!c || !A.speaks) return;
    if (this.crack) return A.sfx('static', { p: this.at, v: 0.3 });
    if (!this.to) {
      /* paper, tin, and no bass at all */
      const g = A.node({ p: this.at, v: this.v, ref: this.ref, bus: 'voice' }) as GainNode;
      this.to = { g, into: A.gain(A.filt(A.filt(A.filt(g, 'lowpass', 3100, 0.8), 'peaking', 1750, 1.2, 8), 'highpass', 540, 0.8), 1.5) };
    }
    this.m = new Murmur(A, this.to.into, this.p, c.currentTime + 0.02);
  }
  step(dt: number) {
    if (this.p) {
      this.t += dt;
      if (A.c) this.m?.tick(A.c.currentTime);
      this.amp = this.crack ? 0.5 * Math.random() : mouthAt(this.p, this.t)[0];
      if (this.t < this.p.end) return;
      this.p = this.m = null;
      this.done++;
      this.n++;
      /* a breath, and now and then a longer one */
      this.gap = 0.42 + (this.n % 7 ? 0 : 0.5);
    } else if ((this.gap -= dt) <= 0) this.begin();
    this.amp *= Math.exp(-dt * 9);
  }
  /** it breaks off, wherever it is */
  cut() {
    if (A.c) this.m?.stop(A.c.currentTime, 0.008);
    const g = this.to?.g;
    if (g) setTimeout(() => g.disconnect(), 300);
    this.m = this.to = null;
  }
}
const pv = V(),
  rv = V();
/** what can be made out from a distance: the end of it first, all of it close by */
const tail = (t: string, k: number) => {
  const w = t.match(/[^ -]+[ -]?/g) ?? [],
    m = Math.max(1, Math.ceil(k * w.length));
  return m < w.length ? '...' + w.slice(-m).join('') : t;
};
// ---- the thing itself
const dialFace = () =>
  paint('whisper-dial', 256, 256, (g) => {
    const f = g.createRadialGradient(128, 150, 10, 128, 128, 128);
    f.addColorStop(0, '#f4ffe6');
    f.addColorStop(0.7, '#bfe8b8');
    f.addColorStop(1, '#6fae86');
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 256);
    const a = (v: number) => -PI / 2 + (v - 0.5) * 1.9,
      cy = 182;
    g.lineCap = 'butt';
    g.lineWidth = 16;
    for (const [q, r, c] of [
      [0, 0.34, '#2c5a4a'],
      [0.34, 0.7, '#c08a2c'],
      [0.7, 1, '#b8351f'],
    ] as [number, number, string][]) {
      g.strokeStyle = c;
      g.beginPath();
      g.arc(128, cy, 104, a(q), a(r));
      g.stroke();
    }
    g.strokeStyle = '#13241c';
    for (let i = 0; i <= 10; i++) {
      const q = a(i / 10);
      g.lineWidth = i % 5 ? 4 : 7;
      g.beginPath();
      g.moveTo(128 + Math.cos(q) * 92, cy + Math.sin(q) * 92);
      g.lineTo(128 + Math.cos(q) * 118, cy + Math.sin(q) * 118);
      g.stroke();
    }
    g.fillStyle = '#13241c';
    g.textAlign = 'center';
    g.font = `400 30px ${F.cap}`;
    g.fillText('PELTO', 128, 214);
    g.font = `800 17px ${F.ov}`;
    g.fillText('SOUND', 128, 234);
  });
const CASE = '#97a39a',
  RUST = '#8a4a34';
/** a speaker, hanging by its hook, looking along +z. The dial is a separate thing */
export function speakerBox(b: Builder) {
  b.use(mat(null, { rough: 0.5, metal: 0.45 }));
  b.col(CASE).box(0, -0.135, 0, 0.19, 0.27, 0.1, { r: 0.028 });
  b.col(RUST).box(0, -0.136, 0.001, 0.192, 0.05, 0.102, { r: 0.02 });
  b.col('#c3ccc2').box(0, 0.118, 0.03, 0.2, 0.026, 0.12, { r: 0.012 });
  /* the ring of the dial, and slots for the sound */
  b.push()
    .t(0, 0.045, 0.048)
    .rx(PI / 2);
  b.col('#d9ded2').lathe(
    0,
    0,
    0,
    [
      [0.05, 0],
      [0.062, 0],
      [0.062, 0.012],
      [0.052, 0.014],
      [0.05, 0.004],
    ],
    20,
  );
  b.pop();
  b.col('#1a1f1c');
  for (let i = 0; i < 3; i++) b.box(0, -0.044 - i * 0.02, 0.0505, 0.13, 0.009, 0.004);
  b.push()
    .t(0.055, -0.112, 0.05)
    .rx(PI / 2);
  b.col('#23201c').cyl(0, 0, 0, 0.017, 0.014, 0.02, 12);
  b.pop();
  b.col('#5c645e').tube(
    [
      [0, 0.12, -0.04],
      [0, 0.16, -0.045],
      [0, 0.178, -0.07],
      [0, 0.165, -0.095],
    ],
    0.007,
    6,
  );
}
/** a post for one car's length: pole, junction box, two hooks, a cord like a sleeping snake. The speaker hangs `out` in front of it */
export function speakerPole(b: Builder, h = 1.08, out = 0.16) {
  b.use(mat(null, { rough: 0.7, metal: 0.25 }));
  b.col('#6f756c').cyl(0, 0, 0, 0.036, 0.032, h + 0.14, 10);
  b.col('#8d6a4a').cyl(0, 0, 0, 0.075, 0.05, 0.05, 10);
  b.col('#7f887f').box(0, h + 0.02, 0, 0.15, 0.17, 0.11, { r: 0.03 });
  b.col('#a9b3a8').box(0, h + 0.18, 0, 0.17, 0.02, 0.13, { r: 0.008 });
  for (const s of [1, -1])
    b.col('#5c645e').tube(
      [
        [0, h + 0.12, s * 0.04],
        [0, h + 0.13, s * (out - 0.09)],
        [0, h + 0.155, s * (out - 0.075)],
      ],
      0.008,
      6,
    );
  /* the cord hangs down in loops from the box; the one at the back has been cut off by somebody's car */
  const c: number[][] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    c.push([0.05 + 0.03 * Math.sin(t * TAU * 3), h + 0.03 - 0.42 * Math.sin(t * PI), 0.03 + (out - 0.05) * t + 0.022 * Math.cos(t * TAU * 3)]);
  }
  b.col('#26221e').tube(c, 0.007, 5);
  b.tube(
    [
      [-0.05, h + 0.03, -0.04],
      [-0.07, h - 0.14, -0.08],
      [-0.05, h - 0.31, -0.07],
    ],
    0.007,
    5,
  );
}
/** rows of posts, all in three draws. Gives back a way to take one speaker off its hook, or make it shiver */
export function speakerField(w: World, posts: Spot[], h: number, out: number) {
  const make = (f: (b: Builder) => void, m: THREE.Material) => {
    const b = new Builder();
    f(b);
    const im = new THREE.InstancedMesh(b.merged(), m, posts.length);
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    w.scene.add(im);
    return im;
  };
  const M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = V(0, 1, 0),
    r = rng(12),
    one = V(1, 1, 1),
    lean = posts.map(() => [r.r(-0.05, 0.05), r.r(-0.07, 0.07), r.r(-0.18, 0.18)]);
  const poles = make((b) => speakerPole(b, h, out), mat(null, { rough: 0.7, metal: 0.25 })),
    boxes = make((b) => speakerBox(b), mat(null, { rough: 0.5, metal: 0.45 })),
    faces = make(
      (b) => (b.use(mat(null, { map: dialFace(), rough: 0.4 })), b.pic(0, 0.045, 0.0535, 0.1, 0.1)),
      mat(null, { map: dialFace(), rough: 0.4, color: '#8a9a8c', key: 'whisperdial' }),
    );
  const e = new THREE.Euler();
  const set = (i: number, gone = false, shake = 0) => {
    const p = posts[i];
    q.setFromEuler(e.set(shake * Math.sin(E.t * 47), p.yaw + lean[i][2] * 0.4, lean[i][1] + shake * Math.sin(E.t * 39), 'YXZ'));
    M.compose(p.p, q, gone ? V(0, 0, 0) : one);
    boxes.setMatrixAt(i, M);
    faces.setMatrixAt(i, M);
    boxes.instanceMatrix.needsUpdate = faces.instanceMatrix.needsUpdate = true;
  };
  posts.forEach((p, i) => {
    q.setFromAxisAngle(up, p.yaw);
    const l = new THREE.Quaternion().setFromEuler(new THREE.Euler(lean[i][0], 0, lean[i][1] * 0.6));
    M.compose(p.foot, q.multiply(l), one);
    poles.setMatrixAt(i, M);
    set(i);
    w.phys.cyl?.(p.foot.x, p.foot.z, 0.09, p.foot.y, p.foot.y + h);
  });
  return { set, off: () => [poles, boxes, faces].forEach((m) => m.removeFromParent()) };
}
export interface Spot {
  /** the middle of the speaker */
  p: THREE.Vector3;
  foot: THREE.Vector3;
  yaw: number;
  row: string;
  n: number;
}
/** posts as a scene writes them down, made ready */
export function spots(s: { w: World }, posts: Post[], h = 1.08, out = 0.16): Spot[] {
  return posts.map((q, i) => {
    const o: any = q instanceof THREE.Vector3 || Array.isArray(q) ? { p: q } : q,
      a = o.p,
      f = Array.isArray(a) ? (a.length > 2 ? V(a[0], a[1], a[2]) : V(a[0], s.w.phys.ground(a[0], a[1], 50), a[1])) : a.clone(),
      yaw = o.yaw ?? 0;
    return {
      foot: f,
      p: V(f.x + Math.sin(yaw) * out, f.y + h, f.z + Math.cos(yaw) * out),
      yaw,
      row: o.row ?? 'ABCDEFGH'[Math.floor(i / 8) % 8],
      n: o.n ?? (i % 8) + 1,
    };
  });
}
/** the dial that is alive: it goes to whichever speaker is nearest */
function dial() {
  const g = new THREE.Group(),
    m = new THREE.MeshBasicMaterial({ map: dialFace(), transparent: true, opacity: 0, depthWrite: false }),
    face = new THREE.Mesh(new THREE.CircleGeometry(0.0505, 28), m),
    nm = new THREE.MeshBasicMaterial({ color: '#c02a16', transparent: true, opacity: 0 }),
    ng = new THREE.BufferGeometry(),
    h = halo('#a8ffc0', 0.42, 0);
  ng.setAttribute('position', new THREE.Float32BufferAttribute([-0.0022, -0.004, 0, 0.0022, -0.004, 0, 0.0009, 0.05, 0, -0.0009, 0.05, 0], 3));
  ng.setIndex([0, 1, 2, 0, 2, 3]);
  const needle = new THREE.Mesh(ng, nm),
    pin = new THREE.Mesh(new THREE.CircleGeometry(0.0055, 12), new THREE.MeshBasicMaterial({ color: '#23201c', transparent: true, opacity: 0 }));
  /* the face is drawn with its middle a little above the pin */
  face.position.set(0, 0.045, 0.0555);
  needle.position.set(0, 0.024, 0.0575);
  pin.position.set(0, 0.024, 0.058);
  h.position.set(0, 0.045, 0.075);
  g.add(face, needle, pin, h);
  return {
    g,
    set(k: number, on: number) {
      needle.rotation.z = -(k - 0.5) * 1.9;
      m.opacity = nm.opacity = (pin.material as THREE.MeshBasicMaterial).opacity = on;
      (h.material as any).opacity = on * (0.16 + 0.3 * k);
      g.visible = on > 0.01;
    },
  };
}
/**
 * The search. `real` is the post that counts, or several, one after the other: each is found by listening to it, and then he goes on further off.
 * Walk up to a post and lift its speaker off the hook. Gives back a handle; wait for `done`.
 */
export function whisperers(s: Dir, posts: Post[], real: number | number[], o: WhisperOpts = {}): Whispers {
  const w = s.w,
    h = o.h ?? 1.08,
    out = o.out ?? 0.16,
    P = spots(s, posts, h, out),
    way = Array.isArray(real) ? real : [real],
    field = o.build ? speakerField(w, P, h, out) : null,
    res: WhisperOut = { found: [], wrong: 0, said: [], secs: 0 },
    talk = [...(o.talk ?? OLD_TALK)],
    heard = new Set<number>(),
    D = dial(),
    N = new Needle(120, 9),
    beacon = halo('#8dffb0', 1.1, 0),
    id = (i: number) => 'post' + i;
  let k = 0,
    now = way[0],
    voice: Counting | null = null,
    /* he goes on where he was when he is heard from another post */
    num = o.from ?? 4006,
    clock = 0,
    level = 0,
    near = -1,
    on = 0,
    busy = false,
    jolt = 0,
    gap = 1.2,
    lost = 0,
    told = 0,
    fin = false,
    crack = 0,
    ended: (v: WhisperOut) => void = () => 0;
  const loud = o.v ?? 0.75,
    /* the words, in the air over the speaker they come from */
    air = make('div', { class: 'heard' }),
    seen = { k: 0, on: 0, text: '', cut: 0 };
  air.style.opacity = '0';
  air.style.color = '#dcffe2';
  ui.root?.append(air);
  /* radium paint: enough to see a face by */
  const lit = w.light(0, 0, 0, '#a6ffb8', 0, 2.4);
  lit.p = lit.p.clone();
  w.scene.add(D.g, beacon);
  D.set(0, 0);
  beacon.visible = false;
  /** how strong the voice is at some place */
  const at = (p: THREE.Vector3) => {
    if (now < 0 || !voice) return 0;
    const d = Math.hypot(p.x - P[now].p.x, p.z - P[now].p.z);
    return 1 / (1 + Math.pow(d / 6.5, 1.7));
  };
  const begin = () => {
    if (now < 0) return;
    voice = new Counting(num, o.voice ?? 'toby', o.say ?? ((n) => (n % 23 === 1 ? '' : spell(n))), o.ref ?? 3, P[now].p);
    voice.vol(loud);
  };
  /** he can be read as well: from nine metres on, and from further away for somebody who has looked for long */
  const caption = (dt: number, p: THREE.Vector3) => {
    const q = hand.g && hand.i === now ? hand.g.position : now >= 0 ? P[now].p : null,
      R = 9 + 0.22 * Math.max(0, lost - 30),
      d = q ? Math.hypot(q.x - p.x, q.z - p.z) : 99;
    if (voice && q && voice.text && voice.t < 0.1 && voice.k < 1) {
      seen.k = hand.g && hand.i === now ? 1 : smooth(R, 2.2, d);
      const t = voice.text,
        u = tail(t[0].toUpperCase() + t.slice(1) + '.', seen.k);
      if (u !== seen.text) air.textContent = seen.text = u;
    }
    const say = seen.cut > 0 || (voice && !voice.crack && seen.k > 0.01 && (voice.k < 1 || voice.amp > 0.02));
    seen.cut -= dt;
    seen.on = damp(seen.on, say ? 0.35 + 0.65 * seen.k : 0, say ? 14 : 7, dt);
    air.style.opacity = seen.on.toFixed(3);
    if (!q || seen.on < 0.01) return;
    /* it stands at the edge when he looks the other way */
    const W = innerWidth,
      H = innerHeight,
      c = pv.set(q.x, q.y + 0.3, q.z).applyMatrix4(E.cam.matrixWorldInverse),
      back = c.z > -0.1,
      side = c.x < 0 ? -W : W * 2,
      v = pv.set(q.x, q.y + 0.3, q.z).project(E.cam),
      size = (15 + 9 * seen.k) * (W > 900 ? 1.15 : 1),
      m = Math.min(W / 2, 14 + air.offsetWidth / 2),
      x = clamp(back ? side : (v.x * 0.5 + 0.5) * W, m, W - m),
      y = clamp(back ? H * 0.42 : (-v.y * 0.5 + 0.5) * H, 50, H * 0.7);
    air.style.fontSize = `calc(${size.toFixed(1)}px * var(--sub))`;
    air.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
  };
  // ---- the speaker in his hand
  const hand = { i: -1, k: 0, q: 0, to: 0, g: null as THREE.Object3D | null, t: V(), y: 0, f: 0, rope: null as { off(): void } | null };
  const lift = (i: number) => {
    const a = E.player.a!,
      b = new Builder();
    speakerBox(b);
    b.use(mat(null, { map: dialFace(), rough: 0.4 }));
    b.pic(0, 0.045, 0.0535, 0.1, 0.1);
    hand.g = b.build(w.scene);
    hand.i = i;
    hand.k = 0;
    hand.to = 1;
    /* he holds it up on the left, where he, and we over his shoulder, can see the dial */
    const f = Math.atan2(P[i].p.x - a.pos.x, P[i].p.z - a.pos.z),
      H = a.look.h;
    hand.t.set(
      a.pos.x + Math.sin(f) * 0.4 * (H / 1.8) + Math.cos(f) * 0.27,
      a.pos.y + H * 0.82,
      a.pos.z + Math.cos(f) * 0.4 * (H / 1.8) - Math.sin(f) * 0.27,
    );
    hand.f = f;
    hand.y = f + PI - 0.12;
    E.player.yaw = a.yaw = f;
    field?.set(i, true);
    o.hide?.(i, true);
    const top = P[i].foot.clone().setY(P[i].foot.y + h + 0.05),
      held = hand.g;
    hand.rope = cable(
      s,
      () => top,
      () => held.position.clone().setY(held.position.y - 0.12),
      { r: 0.008, sag: 2.4, c: '#26221e' },
    );
    snd.clunk({ v: 0.55, r: 1.35 });
  };
  const pose = (dt: number) => {
    if (!hand.g) return;
    hand.k = clamp(hand.k + (dt / 0.42) * (hand.to ? 1 : -1));
    const q = (hand.q = hand.k * hand.k * (3 - 2 * hand.k)),
      p = P[hand.i];
    hand.g.position.lerpVectors(p.p, hand.t, q);
    hand.g.position.y += 0.07 * Math.sin(q * PI);
    hand.g.rotation.set(-0.42 * q, p.yaw + wrapA(hand.y - p.yaw) * q, 0.05 * q * Math.sin(E.t * 1.7), 'YXZ');
    const Pl = E.player,
      a = Pl.a;
    if (hand.to) Pl.cp = damp(Pl.cp, 0.08, 4, dt);
    if (a) {
      a.an.reach.L = hand.g.position.clone().add(V(0, -0.11, 0));
      a.lookAt(hand.g.position);
    }
    if (!hand.to && hand.k <= 0) {
      hand.g.removeFromParent();
      hand.g = null;
      hand.rope?.off();
      if (a) {
        delete a.an.reach.L;
        a.lookAt(null);
      }
      field?.set(hand.i);
      o.hide?.(hand.i, false);
      snd.clunk({ v: 0.5, r: 1.1 });
      hand.i = -1;
    }
  };
  /** the camera steps over to his left shoulder, where the dial is, and back again. On an upright phone the dial comes into the middle */
  const step = () => {
    const Pl = E.player,
      a = Pl.a;
    /* a shot of the scene is left alone */
    if (!hand.g || !a || (E.cine && E.shot)) return;
    const x = -Math.cos(Pl.cy),
      z = Math.sin(Pl.cy),
      c = E.cam.position,
      have = (c.x - Pl.pos.x) * x + (c.z - Pl.pos.z) * z,
      want = E.cam.aspect < 1 ? 0.27 : 0.42,
      room = w.phys.ray(pv.set(Pl.pos.x, Pl.pos.y + a.look.h * 0.9, Pl.pos.z), rv.set(-x, 0, -z), want + 0.18, true) - 0.18,
      d = (-Math.min(want, Math.max(0, room)) - have) * hand.q;
    c.x += x * d;
    c.z += z * d;
  };
  const late = (dt: number) => {
    step();
    E.cam.updateMatrixWorld();
    caption(dt, E.player.pos);
  };
  E.late.push(late);
  const pickLine = (i: number) => {
    let j = talk.findIndex((t) => typeof t !== 'string' && t.row === P[i].row);
    if (j < 0) j = talk.findIndex((t) => typeof t === 'string' || !t.row);
    if (j < 0) return '';
    const t = talk.splice(j, 1)[0];
    return typeof t === 'string' ? t : t.t;
  };
  const listen = async (i: number) => {
    if (busy || fin) return;
    busy = true;
    s.modal++;
    E.player.frozen = true;
    const Pl = E.player,
      z = Pl.zoom,
      right = i === now;
    try {
      lift(i);
      Pl.camLock = P[i].p.clone().add(V(Math.sin(hand.f) * 9, 0, Math.cos(hand.f) * 9));
      Pl.zoom = z * (E.cam.aspect < 1 ? 0.54 : 0.66);
      await s.wait(0.55);
      if (right) {
        if (!voice) begin();
        const c = voice!,
          n = c.done;
        c.vol(loud * 1.25, 0.3);
        /* one number to the end, close to his ear */
        if (!s.fast) await s.until(() => c.done > n);
        await s.wait(0.5);
        res.found.push(i);
        /* a little softer while somebody talks */
        c.vol(loud * 0.6, 0.4);
        await o.onFind?.(k, i);
        c.vol(loud * 1.25, 0.2);
        /* and then it breaks off in the middle of a word */
        if (!s.fast) await s.until(() => !c.crack && c.k > 0.4 && c.k < 0.7);
        num = c.n;
        if (seen.text) air.textContent = seen.text = seen.text.slice(0, Math.max(2, Math.round(seen.text.length * c.k))).trim() + '-';
        seen.cut = 0.7;
        c.cut();
        voice = null;
        A.sfx('static', { p: P[i].p, v: 0.35 });
        jolt = 1;
        now = -1;
        lost = told = 0;
        await s.wait(0.6);
        k++;
      } else {
        res.wrong++;
        const t = heard.has(i) ? '' : pickLine(i);
        heard.add(i);
        A.sfx('static', { p: P[i].p, v: 0.5 });
        jolt = 1;
        await s.wait(0.45);
        if (t) {
          res.said.push(t);
          await s.say(o.who ?? 'radio', t, { radio: true, name: (o.name ?? ((r, n) => `Speaker, row ${r}`))(P[i].row, P[i].n), after: 0.15 });
        } else await s.wait(0.9);
        await o.onWrong?.(i, res.wrong);
      }
    } finally {
      hand.to = 0;
      s.modal--;
      Pl.frozen = s.modal > 0;
      Pl.camLock = null;
      Pl.zoom = z;
      busy = false;
    }
    if (right) {
      if (k >= way.length) return finish();
      gap = 1.1;
      now = way[k];
    }
  };
  const finish = () => {
    if (fin) return;
    fin = true;
    res.secs = Math.round(clock);
    ended(res);
  };
  P.forEach((p, i) => w.use(id(i), p.p, o.label ?? 'Listen', () => s.bg(listen(i)), { r: 1.55 }));
  if (o.goal) s.goal(o.goal);
  const stop = s.hook((dt) => {
    clock += dt;
    if (voice) voice.step(dt);
    else if (now >= 0 && !fin && !busy && (gap -= dt) <= 0) begin();
    const p = E.player.pos;
    level = damp(level, at(p), 6, dt);
    pose(dt);
    // ---- the nearest one wakes up
    let b = -1,
      m = 3.4;
    P.forEach((q, i) => {
      const d = Math.hypot(q.p.x - p.x, q.p.z - p.z);
      if (d < m) ((m = d), (b = i));
    });
    if (hand.i >= 0) ((b = hand.i), (m = 0.5));
    if (b !== near) {
      on = damp(on, 0, 16, dt);
      if (on < 0.05 || near < 0) {
        if (near >= 0 && near !== hand.i) field?.set(near);
        near = b;
        crack = 0.25;
      }
    } else on = damp(on, b < 0 ? 0 : smooth(3.4, 2.2, m), 9, dt);
    jolt = damp(jolt, 0, 5, dt);
    if (near >= 0) {
      const q = P[near],
        l = at(q.p),
        /* it nods with every word */
        amp = voice ? voice.amp : 0,
        v = N.step(clamp(l * (0.45 + 0.75 * amp) * 0.94 + jolt * 0.35 * Math.random() + 0.02 * Math.sin(clock * 31)), dt);
      if (hand.g && hand.i === near) {
        D.g.position.copy(hand.g.position);
        D.g.quaternion.copy(hand.g.quaternion);
      } else {
        D.g.position.copy(q.p);
        D.g.rotation.set(0, q.yaw, 0);
        if (field) {
          const sh = near === now && voice ? 0.03 * amp : jolt * 0.03;
          field.set(near, false, sh);
        }
      }
      D.set(v, on);
      lit.p.copy(D.g.position).add(V(Math.sin(D.g.rotation.y) * 0.16, 0.05, Math.cos(D.g.rotation.y) * 0.16));
      lit.i = on * (0.28 + 0.5 * v);
      crack -= dt;
      if (crack < 0 && near !== now && !busy && m < 2.1) {
        crack = 1.6 + 3 * Math.random();
        jolt = Math.max(jolt, 0.4);
        A.sfx('zap', { p: q.p, v: 0.12, r: 0.6 + 0.5 * Math.random() });
      }
    } else {
      D.set(0, on);
      lit.i = 0;
    }
    // ---- nobody is left standing in a field: after a while the dial that is looked for begins to glow
    if (now >= 0 && !busy) {
      lost += dt;
      for (const q of [30, 60, 90])
        if (lost > q && told < q) {
          told = q;
          voice?.vol(loud * (1 + q / 60), 2);
          o.onLost?.(q);
        }
    }
    const g = now >= 0 ? smooth(32, 62, lost) : 0;
    beacon.visible = g > 0.01;
    if (now >= 0) beacon.position.copy(P[now].p).add(V(Math.sin(P[now].yaw) * 0.09, 0.05, Math.cos(P[now].yaw) * 0.09));
    (beacon.material as any).opacity = g * (0.55 + 0.25 * Math.sin(clock * 3));
  });
  let over = false;
  const off = () => {
    if (over) return;
    over = true;
    fin = true;
    stop();
    voice?.cut();
    air.remove();
    P.forEach((_, i) => w.unuse(id(i)));
    if (hand.g) {
      hand.g.removeFromParent();
      hand.rope?.off();
      const a = E.player.a;
      if (a) (delete a.an.reach.L, a.lookAt(null));
      field?.set(hand.i);
      o.hide?.(hand.i, false);
    }
    E.late = E.late.filter((f) => f !== late);
    w.lights = w.lights.filter((l) => l !== lit);
    D.g.removeFromParent();
    beacon.removeFromParent();
  };
  const done = (async () => {
    const all = s.p<WhisperOut>((r) => {
      ended = r;
      if (fin) r(res);
    });
    /* for the hint moth and the test player */
    s.bg(s.until(() => fin, { k: 'use', p: () => P[Math.max(0, now)].p, r: 1.1, id: 'whisper' }));
    try {
      const v = await all;
      /* he hangs up the last one before anything else happens */
      await s.until(() => !hand.g);
      return v;
    } finally {
      off();
    }
  })();
  done.catch(() => 0);
  return {
    done,
    get level() {
      return level;
    },
    get real() {
      return now;
    },
    get number() {
      return voice ? voice.n : num;
    },
    get holding() {
      return hand.i;
    },
    off,
  };
}
