// The album: pictures of the player's own game. Three kinds of them, and they come back as "previously", in the credits and in June's shoebox.
//   3.wren-at-the-door    a scene asked for it: `s.snap('wren-at-the-door')`
//   3.~three-bearings.1   the photographer took it, quietly: one to three a scene, while the cutscene cameras hold still on somebody
//   own.17                the player took it with the camera (src/play/camera.ts, from the pause menu or with V)
// There is room for 24 at 640 x 480, about 60 kB each. The quiet ones are forgotten first, the player's own ones last.
// Every picture is a line of its own in the browser's storage, so keeping one more never writes the other 23 again, and nothing in here ever touches another key.
import * as THREE from 'three';
import { E, settings, store } from '../core/engine';
import { Post } from '../core/post';
import { ui } from '../ui/ui';
import { Dir, progress } from '../story/director';
import type { Actor } from '../actors/actor';
import { clamp, lerp, smooth } from '../core/util';
export interface Picture {
  id: string;
  ep: number;
  /** a JPEG as a data URL */
  readonly src: string;
  /** what June has written on the tape, 40 letters at most */
  cap?: string;
  /** where in the season it was taken: this is what the album is sorted by */
  n: number;
  /** the scene it was taken in */
  sc?: string;
  /** how good the photographer thinks it is, 0 to 1 */
  worth?: number;
  /** whose album, when several people play on this computer */
  by?: string;
  /** the browser had no room for it: it is there until the page is closed */
  loose?: boolean;
}
export const SIZE = { w: 640, h: 480, room: 24, cap: 40 };
const KEY = 'porchlight.album.',
  /** letters of storage that have to stay free for the saved place and everything else */
  SPARE = 160000,
  /** what a picture may weigh, in bytes */
  HEAVY = 88000;
const mem = new Map<string, string>();
/** true in the sandbox: nothing is read, written or wiped */
let dry = false;
const read = (id: string) => {
  if (dry) return '';
  try {
    return localStorage.getItem(KEY + id) || '';
  } catch {
    return '';
  }
};
const write = (id: string, s: string) => {
  if (dry) return true;
  try {
    localStorage.setItem(KEY + id, s);
    return true;
  } catch {
    return false;
  }
};
const wipe = (id: string) => {
  if (dry) return;
  try {
    localStorage.removeItem(KEY + id);
  } catch {
    /* nothing there to wipe */
  }
};
class Pic implements Picture {
  id = '';
  ep = 0;
  n = 0;
  cap?: string;
  sc?: string;
  worth?: number;
  by?: string;
  loose?: boolean;
  constructor(o: Partial<Pic>) {
    const { id, ep, n, cap, sc, worth, by } = o;
    Object.assign(this, { id, ep, n: n ?? (ep || 0) * 1000, cap, sc, worth, by });
  }
  /** its line in the storage: two people can have a picture of the same moment */
  get key() {
    return (this.by ? this.by + '@' : '') + this.id;
  }
  get src() {
    const k = this.key;
    let s = mem.get(k);
    if (s === undefined) mem.set(k, (s = read(k)));
    return s;
  }
}
/** did the player take it? */
export const isOwn = (p: Picture) => p.id.startsWith('own.');
const isQuiet = (p: Picture) => p.id.includes('.~');
let all: Pic[] = [],
  whose = '';
/** the pictures of whoever is playing, in the order of the story */
export const album: Picture[] = [];
const sort = () => {
  all.sort((a, b) => a.n - b.n);
  album.splice(0, 1e9, ...all.filter((p) => (p.by || '') === whose));
};
const list = () => {
  /* in a full storage, writing the list can itself throw a picture out: then it has to be written again */
  for (let n = -1; n !== all.length;) {
    n = all.length;
    store.set('album', { v: 2, p: all.filter((p) => !p.loose) });
  }
};
/** several people play on this computer: from now on, the album is this one's (0 and '' are the same one). All albums share the 24 places */
export function openAlbum(who: string | number = '') {
  whose = who ? String(who) : '';
  sort();
}
/** somebody starts again with an empty album: all pictures of theirs go */
export function emptyAlbum(who: string | number = '') {
  const w = who ? String(who) : '';
  for (const p of all.filter((p) => (p.by || '') === w)) forget(p);
  sort();
  list();
}
/** for the sandbox: an album with nothing but these in it. It is forgotten when the page is closed, and leaves the real one alone */
export function playAlbum(l: { id: string; ep: number; n?: number; cap?: string; src: string }[] = []) {
  dry = true;
  mem.clear();
  all = l.map((o) => new Pic(o));
  all.forEach((p, i) => mem.set(p.key, l[i].src));
  sort();
}
function load() {
  let s: any = null;
  try {
    s = JSON.parse(localStorage.getItem('porchlight.album') || 'null');
  } catch {
    /* no storage, or something in it that is not ours */
  }
  const p: any[] = Array.isArray(s?.p) ? s.p : [];
  all = p.filter((x) => x?.id).map((x) => new Pic(x));
  if (p.some((x) => x?.src)) {
    /* the first album kept everything in one line. Make the line short first, so that there is room for the pictures */
    for (const x of p) if (x?.id && x.src) mem.set(new Pic(x).key, x.src);
    list();
    for (const q of all) if (mem.get(q.key) && !write(q.key, mem.get(q.key)!)) q.loose = true;
  }
  try {
    const have = new Set<string>();
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (k.startsWith(KEY)) have.add(k.slice(KEY.length));
    }
    have.delete('~');
    all = all.filter((q) => have.has(q.key) || mem.get(q.key));
    /* a picture nobody has written down: what its name says is enough to put it back in its place */
    for (const k of have) {
      if (all.some((q) => q.key === k)) continue;
      const [, by, id] = /^(?:([^@]+)@)?(.+)$/.exec(k)!;
      all.push(new Pic({ id, by, ep: parseInt(id) || 0, sc: /^\d+\.~(.+)\.\d+$/.exec(id)?.[1] }));
    }
    const n = all.length;
    while (all.length > SIZE.room) forget(first());
    if ((n || p.length) && (s?.v !== 2 || n !== p.length || n !== all.length)) list();
  } catch {
    /* a frame without storage */
  }
  sort();
}
load();
/** who has to go when there is no room: quiet ones with a neighbor from the same scene, then quiet ones, the oldest of the story, and only then the player's */
function first(but?: Pic) {
  const o = all.filter((p) => p !== but),
    q = o.filter(isQuiet),
    of = (k: 'sc' | 'ep', p: Pic) => q.filter((x) => x[k] === p[k]).length,
    rank = (p: Pic) => (of('sc', p) > 1 ? 0 : of('ep', p) > 2 ? 1 : 2) + (p.worth ?? 0.5) * 0.9 + p.n * 1e-6;
  if (q.length) return q.reduce((a, b) => (rank(b) < rank(a) ? b : a));
  const story = o.filter((p) => !isOwn(p));
  return story[0] || o.reduce((a, b) => (+b.id.slice(4) < +a.id.slice(4) ? b : a), o[0]);
}
function forget(p: Pic) {
  all = all.filter((x) => x !== p);
  wipe(p.key);
  mem.delete(p.key);
}
/** make room in a full storage: true if a picture could go. Never one of the player's own (`store.room` calls it before a saved place would be lost) */
export function makeRoom() {
  const p = first();
  if (!p || isOwn(p)) return false;
  forget(p);
  sort();
  list();
  return true;
}
store.room ??= makeRoom;
/** the next picture of the player's own would push out the oldest of them */
export const full = () => all.length >= SIZE.room && all.every(isOwn);
function add(p: Pic, src: string) {
  all = all.filter((q) => q.key !== p.key);
  /* the player has filled the album: nothing of theirs goes for something they have not asked for */
  if (!isOwn(p) && full()) return p;
  all.push(p);
  mem.set(p.key, src);
  while (all.length > SIZE.room) forget(first(p));
  const more = () => {
    const q = first(p);
    if (!q || isOwn(q)) return false;
    forget(q);
    return true;
  };
  p.loose = false;
  while (!write(p.key, src))
    if (!more()) {
      p.loose = true;
      break;
    }
  /* and leave some air for the rest of the game: rather a picture that is gone tomorrow than a place that is */
  if (!p.loose) {
    let air = write('~', 'x'.repeat(SPARE));
    while (!air && more()) air = write('~', 'x'.repeat(SPARE));
    if (!air) {
      wipe(p.key);
      p.loose = true;
    }
  }
  wipe('~');
  sort();
  list();
  return p;
}
/** a canvas as a file. A browser that is busy may never get round to it, and nobody waits for that longer than six seconds: then it is null */
export const file = (c: HTMLCanvasElement, q: number) =>
  new Promise<Blob | null>((r) => {
    c.toBlob(r, 'image/jpeg', q);
    setTimeout(() => r(null), 6000);
  });
/** a canvas as a JPEG that is not too heavy */
export async function jpeg(c: HTMLCanvasElement, heavy = HEAVY, q0 = 0.84): Promise<Blob | null> {
  let b: Blob | null = null;
  for (const q of [q0, q0 - 0.12, q0 - 0.24]) {
    b = await file(c, q);
    if (!b || b.size <= heavy) break;
  }
  return b;
}
export const dataURL = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const f = new FileReader();
    f.onload = () => res(f.result as string);
    f.onerror = () => rej(f.error);
    f.readAsDataURL(b);
  });
/** the middle of any picture, 4 by 3. `cx`, `cy`: what should be near the middle, 0 to 1 */
function crop(from: CanvasImageSource & { width: number; height: number }, cx = 0.5, cy = 0.5, to?: HTMLCanvasElement) {
  const c = to ?? Object.assign(document.createElement('canvas'), { width: SIZE.w, height: SIZE.h }),
    g = c.getContext('2d')!,
    k = Math.min(from.width / c.width, from.height / c.height),
    w = c.width * k,
    h = c.height * k;
  g.imageSmoothingQuality = 'high';
  g.drawImage(
    from,
    clamp(cx * from.width - w / 2, 0, from.width - w),
    clamp(cy * from.height - h / 2, 0, from.height - h),
    w,
    h,
    0,
    0,
    c.width,
    c.height,
  );
  return c;
}
/** where in the season we are, as a number to sort by */
const now = (k = 5) => {
  const m = /^(\d+)\.(\d+)/.exec(dir?.label || '');
  return m ? +m[1] * 1000 + +m[2] * 10 + k : (progress.ep || 0) * 1000 + (progress.sc || 0) * 10 + k;
};
const sceneName = () => (dir?.label || '').replace(/^[\d.]+\s*/, '');
/** the scene that is running: its id, and its name for a caption */
export const scene = () => ({ id: dir?.id || undefined, name: dir?.id ? sceneName() : undefined });
/** one of the player's own, from the camera or a photo booth. The first 40 letters of `cap` are what June writes on it */
export async function own(c: HTMLCanvasElement, cap = ''): Promise<Picture> {
  const q = c.width === SIZE.w && c.height === SIZE.h ? c : crop(c),
    b = await jpeg(q),
    src = b ? await dataURL(b) : q.toDataURL('image/jpeg', 0.7),
    id = 'own.' + (1 + all.filter(isOwn).reduce((m, p) => Math.max(m, +p.id.slice(4) || 0), 0));
  return add(new Pic({ id, ep: Math.floor(now() / 1000), n: now(6), cap: cap.slice(0, SIZE.cap), sc: dir?.id, by: whose || undefined }), src);
}
/** take one out. What comes back puts it in again, for somebody who did not mean it */
export function lose(p: Picture) {
  const src = p.src;
  forget(p as Pic);
  sort();
  list();
  return () => void add(p as Pic, src);
}
/** write something else on the tape */
export function rename(p: Picture, cap: string) {
  p.cap = cap.slice(0, SIZE.cap);
  list();
}
/** the pictures of an episode that are not the player's own, in the order they happened */
export const from = (ep: number) => album.filter((p) => p.ep === ep && !isOwn(p));
/** the picture a scene has asked for, by its name */
export const named = (id: string) => album.find((p) => p.id === id);

// ---------------------------------------------------------------- developing a picture of any size
let lab: Post | null = null;
/**
 * The world as it stands, `w` by `h`, whatever the size of the window. Call it when a picture has just been drawn. Null if it cannot be done here.
 * `cam`: another eye than the game's. `p`: other effects than the game's. `fine`: smooth edges, also where the game does without. `keep`: another one follows soon
 */
export async function expose(
  w: number,
  h: number,
  o: { cam?: THREE.PerspectiveCamera; keep?: boolean; fine?: boolean; p?: Partial<Post['p']> } = {},
): Promise<HTMLCanvasElement | null> {
  const W = E.world,
    R = E.r;
  if (!W || !R || !E.post) return null;
  const cam = (o.cam ?? E.cam).clone();
  if (!o.cam) {
    /* on an upright phone the view is widened; a print is not upright */
    const s = E.shot && E.cine ? E.shot : null;
    if (cam.aspect < 1) cam.fov = s ? lerp(s.f0, s.f1, s.ease(clamp(s.t / s.dur))) : cam.fov / 1.3;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  cam.updateMatrixWorld();
  const out = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }),
    set = R.setRenderTarget;
  let buf: Uint8Array;
  try {
    const P = (lab ??= new Post(R));
    P.useAO = o.fine || E.post.useAO;
    P.msaa = o.fine ? Math.max(4, E.post.msaa) : E.post.msaa;
    P.bright = E.post.bright;
    P.zone = E.post.zone;
    P.size(w, h);
    P.p = { ...E.post.p, grain: E.post.p.grain * 0.35, ...o.p };
    /* the last pass goes to the screen; here it goes on paper */
    try {
      R.setRenderTarget = (t: any, ...a: any[]) => (set as any).call(R, t ?? out, ...a);
      P.render(W.scene, cam, E.t);
    } finally {
      R.setRenderTarget = set;
      R.setRenderTarget(null);
    }
    buf = new Uint8Array(w * h * 4);
    await R.readRenderTargetPixelsAsync(out, 0, 0, w, h, buf);
  } catch (e) {
    console.warn('the picture could not be developed', e);
    return null;
  } finally {
    out.dispose();
    if (!o.keep) dryLab();
  }
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
    d = new ImageData(w, h);
  for (let y = 0; y < h; y++) d.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255;
  c.getContext('2d')!.putImageData(d, 0, 0);
  return c;
}
/** give the graphics memory back */
export function dryLab() {
  if (!lab) return;
  for (const t of [lab.rt, lab.ao, lab.ao2, ...lab.mips, ...lab.ups]) t?.dispose();
  lab = null;
}
/** an upright window shows too little of the scene for a print that lies on its side */
const upright = () => E.r.domElement.width / E.r.domElement.height < 1.2;

// ---------------------------------------------------------------- what a scene asks for
/** keep the next picture that is drawn. The same id again replaces the old one */
export function take(id: string, ep: number, cap?: string) {
  if (!E.draw || E.ff > 1 || dir?.skipping) return;
  const n = now(4),
    sc = dir?.id;
  E.shots.push((c) => {
    const keep = async (q: HTMLCanvasElement) => {
      const b = await jpeg(q);
      if (b) add(new Pic({ id, ep, n, sc, cap: (cap ?? sceneName()).slice(0, SIZE.cap), by: whose || undefined }), await dataURL(b));
    };
    if (upright()) expose(SIZE.w, SIZE.h).then((q) => keep(q ?? crop(c)));
    else keep(crop(c, look().cx));
  });
}

// ---------------------------------------------------------------- the photographer
interface Try {
  c: HTMLCanvasElement;
  v: number;
  /** when in the scene */
  at: number;
  /** the camera it was taken with */
  shot: unknown;
  /** while people talk, or while the player walks about */
  walk: boolean;
}
let dir: Dir | null = null,
  roll: Try[] = [],
  shot: unknown = null,
  held = 0,
  next = 0,
  best = 0,
  tries = 0;
const spare: HTMLCanvasElement[] = [],
  H = new THREE.Vector3(),
  D = new THREE.Vector3(),
  P0 = new THREE.Vector3(),
  Q0 = new THREE.Quaternion();
const seen = (a: Actor) => {
  for (let o: THREE.Object3D | null = a.root; o; o = o.parent) if (!o.visible) return false;
  return true;
};
/** how good would a picture be right now, and where is the middle of it? */
function look() {
  const c = E.cam,
    w = E.world,
    asp = clamp((SIZE.w / SIZE.h) * (1 / c.aspect), 0, 1),
    t = Math.tan((c.fov * Math.PI) / 360);
  let no = 1,
    sx = 0,
    sk = 0,
    faces = 0;
  for (const a of (w?.actors || []) as Actor[]) {
    if (!a.B?.bones?.head || !a.an || !seen(a)) continue;
    a.headPos(H);
    const d = H.distanceTo(c.position),
      size = a.B.hh / (2 * d * t);
    D.copy(H).project(c);
    if (D.z > 1 || Math.abs(D.y) > 0.86 || Math.abs(D.x) > 0.94 || size < 0.02) continue;
    const x = D.x;
    D.copy(H).sub(c.position).divideScalar(d);
    if (w!.phys.ray(c.position, D, d) < d - 0.35) continue;
    const y = dir && !dir.dead ? dir.gaze(a) : a.yaw,
      face = -(Math.sin(y) * D.x + Math.cos(y) * D.z),
      open = a.an.blink > 0.15 && a.an.expr !== 'asleep' ? 0.45 : 1,
      s =
        smooth(0.02, 0.13, size) *
        (1 - smooth(0.5, 0.85, size)) *
        (0.2 + 0.8 * smooth(-0.35, 0.6, face)) *
        open *
        lerp(1, 0.8, clamp(a.an.face.open));
    no *= 1 - 0.8 * s;
    sx += x * s;
    sk += s;
    if (s > 0.25) faces++;
  }
  const cx = sk > 0.05 ? sx / sk : 0;
  /* nobody there: a view is a picture too, but a face is a better one */
  return { v: Math.max(faces ? 0 : 0.3, 1 - no), faces, cx: 0.5 + clamp(cx / 2, asp / 2 - 0.5, 0.5 - asp / 2) };
}
/** is this a moment in which nobody should press a button? */
const no = () =>
  !dir ||
  dir.dead ||
  dir.fast ||
  dir.skipping ||
  !E.draw ||
  E.ff !== 1 ||
  E.paused ||
  !!ui.menu ||
  ui.blockPause ||
  ui.fadeV > 0.01 ||
  E.post.p.flash > 0.02 ||
  E.shake > 0.15 ||
  ui.docOpen;
function press(v: number, cx: number, walk: boolean) {
  const d = dir,
    s = shot,
    at = d!.t;
  E.shots.push((c) => {
    const keep = (q: HTMLCanvasElement) => {
      if (d !== dir) return;
      /* one of each camera; six in all */
      const old = roll.find((r) => r.shot === s && r.walk === walk);
      if (old) {
        if (spare.length < 3) spare.push(old.c);
        roll.splice(roll.indexOf(old), 1);
      }
      roll.push({ c: q, v, at, shot: s, walk });
      if (roll.length > 6) roll.splice(roll.indexOf(roll.reduce((a, b) => (b.v < a.v ? b : a))), 1);
    };
    if (upright()) expose(SIZE.w, SIZE.h, { keep: true }).then((q) => keep(q ?? crop(c)));
    else keep(crop(c, cx, 0.5, spare.pop()));
  });
}
function watch(dt: number) {
  if (!dir) return;
  if (dir.dead) return void develop();
  if (no()) {
    held = 0;
    return;
  }
  const c = E.cam,
    turn = 2 * Math.acos(clamp(Math.abs(Q0.dot(c.quaternion)))),
    go = P0.distanceTo(c.position),
    still = 1 - smooth(0.05, 0.4, turn / dt) * 0.9 - smooth(0.7, 2.5, go / dt) * 0.4;
  Q0.copy(c.quaternion);
  P0.copy(c.position);
  const s = E.cine ? E.shot : null;
  if (s !== shot) {
    shot = s;
    held = best = tries = 0;
    /* the lens needs a second to find its focus */
    next = 1.05;
  }
  held += dt;
  if ((next -= dt) > 0) return;
  if (s) {
    next = 0.22;
    if (tries >= (upright() ? 2 : 4)) return;
    const l = look(),
      v = l.v * still * (l.faces || held > 1.6 ? 1 : 0.4);
    if (v < 0.22 || v < best + (upright() ? 0.16 : 0.07)) return;
    best = v;
    tries++;
    press(v, l.cx, false);
  } else if (!E.cine && E.player.mode !== 'none' && !dir.modal && !E.player.hidden && dir.want?.k !== 'mini') {
    /* walking about: only for scenes in which nobody ever holds still for a camera */
    next = 5;
    if (tries >= 2 || roll.length > 1 || dir.t < 12) return;
    const l = look(),
      v = (0.12 + 0.2 * l.v) * still;
    if (v < best + 0.02) return;
    best = v;
    tries++;
    press(v, l.cx, true);
  }
}
/** what has been kept from the scene that is running (it can happen in two goes, when somebody looks away in the middle) */
let kept: { d: Dir | null; p: Pic[] } = { d: null, p: [] };
/** the scene is over: keep the best one, and a second and a third if they are good and show something else */
async function develop() {
  const d = dir!,
    r = roll;
  dir = null;
  roll = [];
  shot = null;
  held = best = tries = 0;
  if (!r.length || !d.id) return;
  const ep = +d.label.split('.')[0] || 0,
    sc = d.id,
    n0 = Math.floor(ep * 1000 + (+(/^\d+\.(\d+)/.exec(d.label)?.[1] ?? 0) || 0) * 10),
    cap = d.label.replace(/^[\d.]+\s*/, '').slice(0, SIZE.cap),
    s = Object.assign(document.createElement('canvas'), { width: 24, height: 18 }),
    g = s.getContext('2d', { willReadFrequently: true })!;
  await rest();
  const cand = r
    .map((t) => {
      g.drawImage(t.c, 0, 0, 24, 18);
      const px = g.getImageData(0, 0, 24, 18).data,
        l = new Float32Array(24 * 18);
      let m = 0,
        q = 0;
      for (let i = 0; i < l.length; i++) {
        l[i] = (0.3 * px[i * 4] + 0.6 * px[i * 4 + 1] + 0.1 * px[i * 4 + 2]) / 255;
        m += l[i] / l.length;
      }
      for (const x of l) q += ((x - m) * (x - m)) / l.length;
      /* a black picture is no picture, and neither is a grey one */
      return { ...t, l, v: t.v * smooth(0.02, 0.09, m) * smooth(0.012, 0.06, Math.sqrt(q)) * (1 - 0.6 * smooth(0.75, 0.92, m)) };
    })
    .filter((t) => t.v > 0.1)
    .sort((a, b) => (a.walk === b.walk ? b.v - a.v : a.walk ? 1 : -1));
  const pick: typeof cand = [];
  for (const t of cand) {
    if (pick.length > 2 || (pick.length && (t.walk || t.v < pick[0].v * (pick.length > 1 ? 0.8 : 0.62)))) break;
    if (pick.every((q) => q.l.reduce((a, x, i) => a + Math.abs(x - t.l[i]), 0) / t.l.length > 0.05)) pick.push(t);
  }
  if (kept.d !== d) kept = { d, p: [] };
  const k = kept.p;
  pick.length = Math.min(pick.length, 3 - k.length);
  if (!pick.length) return dryLab();
  /* the scene was played again: the new pictures take the place of the old ones */
  for (const p of all.filter((p) => isQuiet(p) && p.sc === sc && (p.by || '') === whose && !k.includes(p))) forget(p);
  pick.sort((a, b) => a.at - b.at);
  for (const t of pick) {
    await rest();
    const b = await jpeg(t.c),
      i = k.length + 1;
    if (!b) continue;
    const src = await dataURL(b);
    k.push(add(new Pic({ id: `${ep}.~${sc}.${i}`, ep, sc, n: n0 + i, cap, worth: Math.round(t.v * 100) / 100, by: whose || undefined }), src));
  }
  dryLab();
}
/** wait until the browser has nothing better to do */
const rest = () =>
  new Promise<void>((r) =>
    (window as any).requestIdleCallback ? (window as any).requestIdleCallback(() => r(), { timeout: 1500 }) : setTimeout(r, 200),
  );
/* the director is not there yet while this file is being read */
queueMicrotask(() => {
  Dir.opened.push((s) => {
    if (s === dir) return;
    if (dir) develop();
    dir = s;
    held = best = tries = 0;
    shot = null;
  });
  E.late.push(watch);
  /* somebody closes the game in the middle of a scene: what has been taken so far is kept */
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !dir || !roll.length) return;
    const d = dir;
    develop();
    dir = d;
  });
  /* June's map: a house is drawn once you have been there. It needs the neighbors, and they need the director */
  void import('./places').then((m) => E.late.push(m.watchPlaces));
});
/** V: the camera (src/play/camera.ts), whenever somebody could also open the pause menu */
addEventListener('keydown', (e) => {
  if (e.code !== 'KeyV' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest?.('input, textarea')) return;
  if (!dir || dir.dead || dir.fast || !E.world || E.paused || ui.menu || ui.blockPause || ui.docOpen || ui.fadeV > 0.4) return;
  if (Object.values(settings.keys).some((k) => k.includes('KeyV'))) return;
  void import('./camera').then((m) => m.openCamera());
});
