// The people who stand about. Each of them is somebody (see thirtysix.ts). Their bodies are drawn by the street that draws everybody (src/actors/street.ts):
// one draw for all of them, one for all their shadows, and a body of their own only for whoever is close. They cannot walk, but they can turn their heads.
import * as THREE from 'three';
import type { World } from '../../core/world';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { Builder } from '../../gfx/builder';
import { Actor } from '../../actors/actor';
import { BN, type BoneName } from '../../actors/character';
import { geometry, KIND, lump, pack, partId, type Part, type Soup, surf, together } from '../../actors/body';
import type { Reach, Side } from '../../actors/limbs';
import { folk } from '../../actors/cast';
import { clamp, damp, V, wrapA } from '../../core/util';
import { has } from '../../play/state';
import { type Arm, LEFT } from './left';
import { HATS, type Pict, pictsOf, PROPS, tag, tagMat, tagUV } from './wear';
import { keepId, type Soul, soul, thirtySix } from './thirtysix';
/* ---- arms ---- */
/** where a hand is: a place in parts of their height (k is 1 on their left), and how it is turned there. `lap` counts from the hips */
const ARMS: Record<string, (k: number) => [x: number, y: number, z: number, o: Reach]> = {
  // held out, with the palm up. This is what all of them do who are still waiting for what they put down
  open: (k) => [0.085 * k, 0.6, 0.262, { at: 'palm', f: [-0.16 * k, 0.06, 1], n: [-0.06 * k, 1, 0], hand: 'tray', el: [0.35 * k, -1, -0.5] }],
  lap: (k) => [0.055 * k, 0.062, 0.2, { at: 'palm', f: [-0.4 * k, 0.05, 1], n: [-0.05 * k, 1, 0], hand: 'tray', el: [0.7 * k, -0.6, -0.5] }],
  hip: (k) => [0.118 * k, 0.6, 0.012, { at: 'palm', f: [-0.25 * k, -0.5, 0.8], n: [-k, 0.1, -0.1], hand: 'clasp', el: [k, 0, -0.75] }],
  point: (k) => [0.1 * k, 0.79, 0.4, { at: 'tips', f: [0, 0.02, 1], n: [-0.4 * k, -1, 0], hand: 'point' }],
  high: (k) => [0.15 * k, 1.06, 0.3, { at: 'tips', f: [0.12 * k, 0.85, 0.75], n: [-0.3 * k, -0.6, 0.7], hand: 'point' }],
  ear: (k) => [0.062 * k, 0.905, -0.008, { at: 'palm', f: [-0.1 * k, 1, 0.1], n: [-0.5 * k, 0, 1], hand: 'clasp', el: [k, -0.5, 0.2] }],
  mic: (k) => [0.03 * k, 0.8, 0.105, { at: 'grip', h: [-0.12 * k, 0.8, -0.35], f: [-0.8 * k, 0, 0.5], r: 0.015, el: [0.7 * k, -1, 0] }],
  up: (k) => [0.13 * k, 0.69, 0.2, { at: 'grip', h: [0, 1, 0.1], f: [-0.5 * k, 0, 1], r: 0.012 }],
  load: (k) => [0.15 * k, 0.425, 0.02, { at: 'grip', h: [0, 0.05, 1], n: [-k, 0, 0], r: 0.012 }],
  staff: (k) => [0.19 * k, 0.61, 0.16, { at: 'grip', h: [0, 1, 0], f: [-0.5 * k, 0, 1], r: 0.015 }],
};
/** For the sandbox: `all` shows everybody with what they left in their hand */
export const hands = { all: false };
/** Has the player found what this one put down? */
export const holds = (s: Soul) => !!LEFT[s.year] && s.stands !== false && (hands.all || has(keepId(s)));
/** put both arms where they belong, at once */
function arms(a: Actor, s: Soul, got: boolean, seated: boolean) {
  const left = s.stands === false ? undefined : LEFT[s.year],
    L = a.an.limbs,
    H = s.look.h,
    B = a.B.bones;
  L.next();
  for (const [side, k] of [
    ['R', -1],
    ['L', 1],
  ] as [Side, number][]) {
    const mine = side === left?.hand,
      p: Arm | undefined = seated ? (mine ? 'lap' : undefined) : mine ? (got && left!.arm) || s.arms?.[side] || 'open' : s.arms?.[side];
    if (!p || p === 'down') continue;
    const [x, y, z, o] = Array.isArray(p)
      ? [p[0], p[1], p[2], { at: 'grip', r: 0.014, f: [-0.8 * k, 0.1, 0.6], n: [-0.2 * k, 0.4, -1] } as Reach]
      : ARMS[p](k);
    if (p === 'lap') L.hand(side, x * H, B.hips.position.y + y * H, B.hips.position.z + z * H, o);
    else if (p === 'hip') L.hand(side, k * a.B.dim.wide(y * H), y * H, z * H, o);
    else if (p === 'ear') L.hand(side, k * (a.B.dim.ear[0] + 0.012 * H), a.B.J.head.y + a.B.dim.ear[1], a.B.J.head.z + a.B.dim.ear[2] - 0.012 * H, o);
    else L.hand(side, x * H, y * H, z * H, o);
  }
  L.solveArms(9, { L: null, R: null });
}
/* ---- one solid body, with the hat and all ---- */
/** a drawing that hangs on a bone, in the shape somebody has with their arms down. `m` is where it is now, as they stand */
function hang(a: Actor, q: Builder, bone: BoneName, m: THREE.Matrix4, part: Part, picts: [Pict, THREE.Matrix4, number][]): Soup {
  const g = new THREE.Group(),
    c = new THREE.Group(),
    i = BN.indexOf(bone);
  c.matrixAutoUpdate = false;
  c.matrix.copy(a.B.shape.inv[i]).invert().multiply(new THREE.Matrix4().copy(a.B.bones[bone].matrixWorld).invert()).multiply(m);
  g.add(c);
  for (const p of pictsOf(q)) picts.push([p, c.matrix, i]);
  q.build(c);
  const l = lump(g, i);
  l.pt.fill(partId(part));
  c.traverse((o: any) => o.geometry?.dispose());
  return l;
}
/** the small pictures (a stop sign, a newspaper), for close up only */
function pictures(l: [Pict, THREE.Matrix4, number][]) {
  const g = new THREE.BufferGeometry(),
    n = l.length * 4,
    pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    uv = new Float32Array(n * 2),
    si = new Uint8Array(n * 4),
    sw = new Float32Array(n * 4),
    ix: number[] = [],
    v = V(),
    nm = new THREE.Matrix3();
  l.forEach(([p, m, bone], i) => {
    const u = tagUV(p.t);
    nm.getNormalMatrix(m);
    for (let j = 0; j < 4; j++) {
      const o = i * 4 + j;
      v.copy(p.p[j])
        .applyMatrix4(m)
        .toArray(pos, o * 3);
      v.copy(p.n)
        .applyMatrix3(nm)
        .normalize()
        .toArray(nor, o * 3);
      uv.set([j % 2 ? u[2] : u[0], j > 1 ? u[3] : u[1]], o * 2);
      si[o * 4] = bone;
      sw[o * 4] = 1;
    }
    ix.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2);
  });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setIndex(ix);
  return g;
}
/** Sew the hat, what they carry and what they got back into the body itself. A look needs this once */
function sew(a: Actor, s: Soul, got: boolean, seated: boolean) {
  const S = a.B.shape,
    B = a.B.bones,
    H = s.look.h,
    hs = a.B.dim.hand,
    hh = a.B.hh,
    ear = a.B.dim.ear,
    left = s.stands === false ? undefined : LEFT[s.year],
    all: Soup[] = [S.soup!],
    picts: [Pict, THREE.Matrix4, number][] = [],
    m = new THREE.Matrix4(),
    sc = H / 1.75,
    big = new THREE.Matrix4().makeScale(sc, sc, sc);
  a.root.updateMatrixWorld(true);
  if (s.bare) {
    // a shoe that is only as much shoe as a foot is
    const o = S.soup!,
      id = partId(`shoe${s.bare}`),
      c = new THREE.Color(s.look.skin),
      t = surf(0.56, 0.9, 0, KIND.skin);
    for (let i = 0; i < o.n; i++)
      if (o.pt[i] === id) {
        c.toArray(o.col, i * 3);
        o.mt.set(t, i * 4);
      }
  }
  if (s.hat) {
    const q = new Builder();
    HATS[s.hat[0]](q, s.hat[1], s.hat[2] || s.hat[1]);
    m.makeScale(hh, hh, hh).setPosition(0, ear[1] + 0.015 * hh, ear[2] + 0.035 * hh);
    all.push(hang(a, q, 'head', m.premultiply(B.head.matrixWorld), 'hat', picts));
  }
  /** the open palm: x to their left, y out of it, z to the finger tips */
  const palm = (side: Side) => {
      const k = side === 'L' ? 1 : -1;
      return new THREE.Matrix4()
        .makeBasis(V(0, 0, k), V(-k, 0, 0), V(0, -1, 0))
        .setPosition(-k * 0.0125 * hs, -0.036 * hs, 0)
        .premultiply(B[`ha${side}`].matrixWorld);
    },
    /** what is in the fist, standing or hanging straight, however the hand is turned */
    fist = (side: Side) => {
      const k = side === 'L' ? 1 : -1,
        p = V(-k * 0.022 * hs, -0.046 * hs, 0.002 * hs).applyMatrix4(B[`ha${side}`].matrixWorld);
      return new THREE.Matrix4()
        .makeRotationY(Math.atan2(B.chest.matrixWorld.elements[8], B.chest.matrixWorld.elements[10]))
        .scale(V(sc, sc, sc))
        .setPosition(p);
    };
  for (const [k, at, c] of s.has || []) {
    if (k === 'lantern' || (seated && (at === 'back' || at === 'foot' || at.endsWith('!')))) continue;
    const q = new Builder(),
      side = at[0] as Side;
    PROPS[k](q, c || '#8a5a34');
    if (at === 'foot') all.push(hang(a, q, 'hips', m.makeTranslation(0.52, 0, 0.16), 'pack', picts));
    else if (at === 'open') all.push(hang(a, q, `ha${left?.hand || 'R'}`, palm(left?.hand || 'R'), 'gear', picts));
    else if (at === 'R!' || at === 'L!') all.push(hang(a, q, `ha${side}`, fist(side), 'pack', picts));
    else if (at === 'R' || at === 'L') all.push(hang(a, q, `ha${side}`, fist(side), 'pack', picts));
    else {
      const bone = at === 'hip' ? 'hips' : 'chest';
      all.push(hang(a, q, bone, m.copy(big).premultiply(B[bone].matrixWorld), at === 'back' ? 'pack' : 'gear', picts));
    }
  }
  if (left && got) {
    const q = new Builder(),
      hang_ = left.how === 'hang' && !seated,
      bone: BoneName = left.how === 'chest' ? 'chest' : `ha${left.hand}`,
      p = hang_ ? fist(left.hand) : left.how === 'chest' ? m.copy(big).premultiply(B.chest.matrixWorld).clone() : palm(left.hand);
    left.draw(q, (t, x, y, z, w, h) => tag(q, t, x, y, z, w, h), p.elements[13] / p.getMaxScaleOnAxis());
    all.push(hang(a, q, bone, p, 'gear', picts));
  }
  S.soup = together(all);
  S.soup.thin = all[0].thin;
  S.geo.dispose();
  S.geo = geometry(pack(S.soup));
  S.geo.userData = { soul: true, picts: picts.length ? pictures(picts) : null };
}
/** a look of their own for each way they can stand here: with empty hands, with their thing, in a pew */
const looks = new Map<string, Soul['look']>();
function body(w: World, s: Soul, pose?: (a: Actor) => void): Actor {
  const got = holds(s),
    id = `${s.year}${s.name}${pose ? '!' : ''}${got ? '+' : ''}`;
  let L = looks.get(id);
  if (!L) looks.set(id, (L = { ...s.look }));
  const a = new Actor('soul' + id, L);
  a.an.mode = 'still';
  a.expr('still');
  pose?.(a);
  const seated = (a.an.mode as string) === 'sit',
    S = a.B.shape;
  if (!S.geo.userData.soul) {
    for (let i = 0; i < 3; i++) a.an.update(0.4, a.root);
    arms(a, s, got, seated);
    sew(a, s, got, seated);
  }
  a.B.meshes[0].geometry = S.geo;
  if (S.geo.userData.picts) {
    const o = new THREE.SkinnedMesh(S.geo.userData.picts, tagMat());
    o.boundingSphere = a.B.meshes[0].boundingSphere;
    o.receiveShadow = true;
    a.root.add(o);
    o.bind(a.B.meshes[0].skeleton, new THREE.Matrix4());
    a.B.meshes.push(o);
  }
  a.w = w;
  a.freeze(w);
  arms(a, s, got, seated);
  for (const b of Object.values(a.B.bones)) b.updateMatrix();
  return a;
}
/** a group that stands somewhere, with a head that turns */
export interface Person extends THREE.Group {
  userData: {
    yaw: number;
    head: number;
    col: any;
    who: Soul;
    a: Actor;
    /** how the neck and the head are by themselves */
    rest: [THREE.Euler, THREE.Euler];
    /** how far the head has turned, and where it wants to be: left and right, up and down */
    y: number;
    x: number;
    ty: number;
    tx: number;
    /** how fast it gets there */
    k: number;
    wait: number;
    /** the body turns as well when the head alone cannot */
    by: number | null;
    /** they have what they left, and how they were told to stand */
    got: boolean;
    pose?: (a: Actor) => void;
  };
}
/** Put one of the thirty-six somewhere: `person(w, 1971, x, z, yaw)`. Finds the ground by itself */
export function person(w: World, who: number | Soul, x: number, z: number, yaw: number, pose?: (a: Actor) => void): Person {
  const s = typeof who === 'number' ? soul(who)! : who,
    a = body(w, s, pose),
    g = a.root.parent as Person;
  g.position.set(x, w.phys.ground(x, z, 4), z);
  g.rotation.y = yaw;
  (w.obj.stills ||= []).push(g);
  (w.obj.who ||= new Set()).add(s);
  g.userData = {
    yaw,
    head: 1.5,
    col: w.phys.cyl(x, z, 0.26, g.position.y, g.position.y + 1.7, { nocam: true } as any),
    who: s,
    a,
    rest: [a.B.bones.neck.rotation.clone(), a.B.bones.head.rotation.clone()],
    y: 0,
    x: 0,
    ty: 0,
    tx: 0,
    k: 1.6,
    wait: 0,
    by: null,
    got: holds(s),
    pose,
  };
  if (!w.obj.gazing) {
    w.obj.gazing = true;
    w.ups.push((dt) => heads(w, dt));
  }
  return g;
}
/** Somebody gets back what they put down, now: their thing is in their hand. False if they are not here or already have it */
export function give(w: World, year: number) {
  const g = people(w).find((q) => q.userData.who.year === year),
    u = g?.userData;
  if (!g || !u || u.got || !LEFT[year] || u.who.stands === false) return false;
  const was = hands.all;
  hands.all = true;
  const a = body(w, u.who, u.pose),
    own = a.root.parent!;
  hands.all = was;
  g.add(a.root);
  own.removeFromParent();
  u.a.remove();
  u.a = a;
  u.got = true;
  turnHead(u);
  return true;
}
const people = (w: World) => ((w.obj.stills || []) as Person[]).filter((g) => g.userData.who);
function turnHead(u: Person['userData']) {
  const B = u.a.B.bones,
    [n, h] = u.rest;
  B.neck.rotation.set(n.x + u.x * 0.35, n.y + u.y * 0.4, n.z);
  B.head.rotation.set(h.x + u.x * 0.65, h.y + u.y * 0.6, h.z);
  B.neck.updateMatrix();
  B.head.updateMatrix();
}
function heads(w: World, dt: number) {
  for (const g of people(w)) {
    if (!g.visible) continue;
    const u = g.userData;
    if ((u.wait -= dt) > 0) continue;
    if (Math.abs(u.y - u.ty) + Math.abs(u.x - u.tx) > 0.002) {
      u.y = damp(u.y, u.ty, u.k, dt);
      u.x = damp(u.x, u.tx, u.k, dt);
      turnHead(u);
    }
    if (u.by !== null) {
      g.rotation.y += wrapA(u.by - g.rotation.y) * (1 - Math.exp(-u.k * 0.7 * dt));
      if (Math.abs(wrapA(u.by - g.rotation.y)) < 0.01) u.by = null;
    }
  }
}
/**
 * They all look at one place, slowly and together, and that is all they do. `null` lets them look straight ahead again.
 * `body: true` turns the shoulders too when the place is behind somebody; `k` is how fast (1.6 is slow); `quiet` leaves out the sound.
 */
export function gaze(
  w: World,
  to: THREE.Vector3 | [number, number, number] | 'me' | null,
  o: { k?: number; body?: boolean; quiet?: boolean; only?: (p: Person) => boolean } = {},
) {
  const q = to === 'me' ? E.player.pos.clone().setY(E.player.pos.y + 1.2) : Array.isArray(to) ? V(...to) : to,
    l = people(w).filter((p) => p.visible && (!o.only || o.only(p)));
  l.forEach((g, i) => {
    const u = g.userData;
    u.k = o.k ?? 1.6;
    u.wait = ((i * 7) % 5) * 0.03;
    if (!q) {
      u.ty = u.tx = 0;
      return;
    }
    const dx = q.x - g.position.x,
      dz = q.z - g.position.z,
      d = Math.hypot(dx, dz),
      a = wrapA(Math.atan2(dx, dz) - g.rotation.y),
      turn = o.body && Math.abs(a) > 1.1 ? a - Math.sign(a) * 0.5 : 0;
    u.by = turn ? g.rotation.y + turn : null;
    u.ty = clamp(a - turn, -1.25, 1.25);
    u.tx = clamp(-Math.atan2(q.y - (g.position.y + u.a.B.J.head.y), Math.max(0.5, d)), -0.5, 0.4);
  });
  if (!o.quiet && l.length > 2) A.sfx('creak', { v: 0.16, r: 0.42, rev: 1.6 });
  return l.length;
}
/** The other way: every head goes as far round as it was, on the other side */
export const otherWay = (w: World, k = 1.6) => people(w).forEach((g) => ((g.userData.ty *= -1), (g.userData.k = k)));
/**
 * Stand everybody who is not here yet where they stopped (thirtysix.ts, `at`), a few on every frame. Gives back a promise.
 * `keep` false leaves somebody out. Not used by any scene by itself: they would be in the way of people who have to hide.
 */
export function standAll(w: World, keep: (s: Soul) => boolean = () => true): Promise<Person[]> {
  const todo = thirtySix.filter((s) => s.stands !== false && !w.obj.who?.has(s) && keep(s)),
    out: Person[] = [];
  return new Promise((res) => {
    const f = () => {
      const s = todo.shift();
      if (!s) {
        w.ups = w.ups.filter((u) => u !== f);
        return res(out);
      }
      out.push(person(w, s, ...s.at));
    };
    w.ups.push(f);
    if (!todo.length) f();
  });
}
/** Somebody of a year, if they are standing in this world */
export const find = (w: World, year: number) => people(w).find((g) => g.userData.who.year === year) || null;
/**
 * They stand, and now and then something makes them look: the boat overhead, the bell, you. Then the other way. Returns a function that ends it.
 */
export function restless(w: World, o: { every?: number; at?: [number, number, number][] } = {}) {
  const at = o.at || [
    [0, 9, 31],
    [0, 5, -80],
  ];
  let t = 6,
    i = 0,
    up = false;
  const f = (dt: number) => {
    const bo = w.obj.boat;
    // a boat goes over, and thirty-six faces go with it
    if (bo && bo.state && bo.state !== 'away' && bo.group) {
      up = true;
      gaze(w, bo.group.position, { quiet: true, k: 1.2 });
      t = 5;
      return;
    }
    if (up) {
      up = false;
      gaze(w, null, { quiet: true });
    }
    if ((t -= dt) > 0) return;
    t = (o.every ?? 14) * (0.8 + 0.4 * Math.random());
    const k = i++ % 4;
    if (k === 0) gaze(w, at[0]);
    else if (k === 1) gaze(w, at[1]);
    else if (k === 2) gaze(w, 'me');
    else gaze(w, null, { quiet: true });
  };
  w.ups.push(f);
  return () => {
    w.ups = w.ups.filter((u) => u !== f);
    gaze(w, null, { quiet: true });
  };
}
/** Dressed people who stopped. `era` is the year without its century, and picks the person: 71 is Dorothy Voss. With a `look`, or for 1986, it is a stranger from a seed */
export function still(w: World, x: number, z: number, yaw: number, seed: number, era: number, look?: any, pose?: (a: Actor) => void): THREE.Group {
  if (!look && era <= 85 && era >= 51) {
    // the same person cannot be in two places. The next year stands in
    for (let k = 0; k < 35; k++) {
      const s = soul(1951 + ((era - 51 + k) % 35));
      if (!s || s.stands === false || s.year === 1951 || s.year === 1984 || w.obj.who?.has(s)) continue;
      return person(w, s, x, z, yaw, pose);
    }
  }
  return stranger(w, x, z, yaw, seed, era, look, pose);
}
function stranger(w: World, x: number, z: number, yaw: number, seed: number, era: number, look?: any, pose?: (a: Actor) => void): THREE.Group {
  const a = new Actor((pose ? 'folk' : 'still') + seed, look || folk(seed, era, 0.42));
  a.an.mode = 'still';
  a.expr('still');
  pose?.(a);
  const g = a.freeze(w);
  g.position.set(x, w.phys.ground(x, z, 4), z);
  g.rotation.y = yaw;
  (w.obj.stills ||= []).push(g);
  g.userData.yaw = yaw;
  g.userData.head = 1.5;
  g.userData.col = w.phys.cyl(x, z, 0.26, g.position.y, g.position.y + 1.7, { nocam: true } as any);
  return g;
}
