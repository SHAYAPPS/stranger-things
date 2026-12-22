import * as THREE from 'three';
import { E } from '../core/engine';
import { World, LightDef } from '../core/world';
import { Actor, Bike } from '../actors/actor';
import type { Dir } from './director';
import { clamp, damp, dampA, PI, wrapA, V } from '../core/util';
import { halo } from '../gfx/fx';
type At = string | number[] | THREE.Vector3;
/** seat somebody on a chair mark */
export const sit = (s: Dir, a: Actor, at: At, yaw?: number) => { const p = s.pt(at); a.put(p.x, p.y, p.z, yaw ?? s.yawOf(at)); a.an.mode = 'sit'; return a; };
export const stand = (a: Actor) => { a.an.mode = 'loco'; a.an.hipDrop = 0; return a; };
/** walk behind somebody, a little to one side */
export const tag = (a: Actor, b: { root: THREE.Object3D }, d = 1.5, off = 0.5) => { a.follow = { a: b, d, off }; return a; };
/** a light at an absolute place, with a glow you can see */
export function lampAt(w: World, p: THREE.Vector3 | number[], c = '#ffb060', i = 20, r = 9, size = 1, pri = 1.4): LightDef & { h: THREE.Sprite; to: (q: THREE.Vector3) => void } { const q = Array.isArray(p) ? V(p[0], p[1], p[2]) : p.clone(); const h = halo(c, size, 0.9) as any; h.position.copy(q); if (size > 0) w.scene.add(h); const l = w.light(q.x, q.y, q.z, c, i, r, { pri, halo: size > 0 ? h : undefined }) as any; l.h = h; l.to = (n: THREE.Vector3) => { l.p.copy(n); h.position.copy(n); }; return l; }
/** a friend on another bike who keeps up without ever quite overtaking */
export function rideAlong(s: Dir, b: Bike, side = 1.3, back = 1.6) { let on = true; const off = s.hook((dt) => { if (!on || !E.player.bike) return; const L = E.player.bike, p = b.g.position, q = L.g.position, sx = Math.sin(L.yaw), cz = Math.cos(L.yaw); const tx = q.x - sx * back + cz * side, tz = q.z - cz * back - sx * side; const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), fwd = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw); b.v = damp(b.v, clamp(L.v + fwd * 0.9, 0, 9), 3, dt); const want = d > 0.8 ? Math.atan2(dx + sx * 5, dz + cz * 5) : L.yaw, y0 = b.yaw; b.yaw = dampA(b.yaw, want, 3, dt); b.steer = damp(b.steer, clamp(wrapA(want - y0) * 1.2, -0.4, 0.4), 6, dt); b.lean = damp(b.lean, clamp(-wrapA(b.yaw - y0) * 3, -0.3, 0.3), 5, dt); p.x += Math.sin(b.yaw) * b.v * dt; p.z += Math.cos(b.yaw) * b.v * dt; s.w.phys.resolve(p, 0.34, 1.2); p.y = damp(p.y, s.w.phys.ground(p.x, p.z, p.y + 0.2), 14, dt); b.sync(dt); }); return () => { on = false; off(); b.v = 0; }; }
/** roll a bike and rider in a straight line during a cutscene */
export function rideOff(s: Dir, b: Bike, v = 3.4, turn = 0) { b.v = 0.4; return s.hook((dt) => { b.v = damp(b.v, v, 1.4, dt); b.yaw += turn * dt; const p = b.g.position; p.x += Math.sin(b.yaw) * b.v * dt; p.z += Math.cos(b.yaw) * b.v * dt; p.y = damp(p.y, s.w.phys.ground(p.x, p.z, p.y + 0.3), 12, dt); b.sync(dt); }); }
/** fire a callback once when the player gets near (or past) somewhere */
export function when(s: Dir, f: () => boolean, cb: () => void) { const off = s.hook(() => { if (!E.cine && f()) { off(); cb(); } }); return off; }
export const near = (p: THREE.Vector3, r: number) => () => Math.hypot(E.player.pos.x - p.x, E.player.pos.z - p.z) < r;
/** say things in order, in the background, while the player is moving */
export function chat(s: Dir, ls: [string, string, any?][], gap = 0.7) { s.bg((async () => { for (const [i, t, o] of ls) { await s.until(() => !E.cine); await s.say(i, t, o || {}); await s.wait(gap); } })()); }
/** ease a number over time without blocking */
export function glide(s: Dir, d: number, f: (k: number) => void) { let t = 0; return s.p<void>((res) => s.hook((dt) => { t += dt; const k = s.skipping || s.fast ? 1 : clamp(t / d); f(k * k * (3 - 2 * k)); if (k >= 1) res(); })); }
export const yawTo = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(b.x - a.x, b.z - a.z);
import { Builder } from '../gfx/builder';
import { parkedCar, CarKind } from '../kit/cars';
import { CAST } from '../actors/cast';
const rc = new THREE.Raycaster();
/** the highest thing you can actually see at x,z */
export function top(w: World, x: number, z: number) { w.scene.updateMatrixWorld(true); rc.set(V(x, w.phys.height(x, z) + 1.2, z), V(0, -1, 0)); rc.far = 3; rc.camera = E.cam; const h = rc.intersectObject(w.scene, true).find((q) => (q.object as any).isMesh && !(q.object as any).isSkinnedMesh && q.object.visible && !((q.object as any).material?.transparent)); return h ? h.point.y : w.phys.height(x, z); }
/** something flat on the ground, drawn by hand: tyre tracks, wet footprints */
export function decal(w: World, p: number[], s: [number, number], yaw: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, o: { color?: string; op?: number; y?: number } = {}) { const c = document.createElement('canvas'), k = 256 / Math.max(s[0], s[1]); c.width = Math.max(8, s[0] * k); c.height = Math.max(8, s[1] * k); draw(c.getContext('2d')!, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(s[0], s[1]).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: o.op ?? 0.8, roughness: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.position.set(p[0], (p.length > 2 ? p[1] : top(w, p[0], p[1])) + 0.012 + (o.y || 0), p.length > 2 ? p[2] : p[1]); m.rotation.y = yaw; m.receiveShadow = true; w.scene.add(m); return m; }
/** park a car after the level has been built */
export function car(w: World, kind: CarKind, color: string, x: number, z: number, yaw: number, o: any = {}) { const b = new Builder(w.phys as any), y = w.phys.height(x, z); parkedCar(b, kind, color, x, y, z, yaw, o); return b.build(w.scene); }
/** a second guard, a second anybody: same clothes, different face */
export const twin = (id: string, seed: number, o: any = {}) => ({ ...CAST[id], seed, ...o });
/** a look at something: a short, skippable shot and a line or two */
export async function inspect(s: Dir, p: THREE.Vector3, ls: [string, string, any?][], o: { d?: number; h?: number; ang?: number; fov?: number } = {}) { const a = E.player.pos, y = Math.atan2(a.x - p.x, a.z - p.z) + (o.ang ?? 0.35), d = o.d ?? 0.9; await s.cut(async () => { s.shot({ from: V(p.x + Math.sin(y) * d, p.y + (o.h ?? 0.55), p.z + Math.cos(y) * d), to: V(p.x + Math.sin(y - 0.12) * d * 0.86, p.y + (o.h ?? 0.55) * 0.9, p.z + Math.cos(y - 0.12) * d * 0.86), look: p, fov: o.fov ?? 34, dur: 9, dof: 0.9, range: 0.7 }); for (const [i, t, q] of ls) await s.say(i, t, q || {}); await s.wait(0.25); }); }
/** a small object in the world */
export function thing(w: World, p: THREE.Vector3 | number[], f: (b: Builder) => void, yaw = 0) { const b = new Builder(); f(b); const g = b.build(w.scene); const q = Array.isArray(p) ? V(p[0], p[1], p[2]) : p; g.position.copy(q); g.rotation.y = yaw; return g; }
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import type { Lamplighter } from '../actors/creatures';
/** a visible ring of sound running out along the ground */
export function wave(w: World, p: THREE.Vector3, col = '#ffd890', R = 11, d = 1.5, y = 0.12) { for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(p.x, p.y + y, p.z); let t = -i * 0.16; w.scene.add(m); const f = (dt: number) => { t += dt; const k = clamp(t / d); m.scale.setScalar(0.3 + R * (1 - (1 - k) * (1 - k))); (m.material as any).opacity = t < 0 ? 0 : (1 - k) * 0.7; if (k >= 1) { m.removeFromParent(); m.geometry.dispose(); (m.material as any).dispose(); w.ups = w.ups.filter((u) => u !== f); } }; w.ups.push(f); } }
/** a hand bell: staggers the Lamplighter if it is close, calls it if it is not */
export function bellTool(s: Dir, a: Actor, o: { R?: number; hint?: boolean } = {}) { a.hold('bell', 'R', 'bell'); let cd = 0; if (o.hint !== false) ui.hint([['act', 'Ring the bell'], ['crouch', 'Keep low'], ['use', 'Hide']], 11); return s.hook((dt) => { cd = Math.max(0, cd - dt); if (E.cine || E.player.frozen || cd > 0 || E.player.hidden || !E.input.hit.has('act')) return; cd = 4.6; a.do('ring'); A.sfx('handbell', { p: a.headPos(), v: 1, rev: 0.6 }); wave(s.w, a.pos, '#ffd890', o.R ?? 10); E.shake = Math.max(E.shake, 0.15); const L = s.lamp; if (L && L.w === s.w && !L.ring(a.pos, o.R ?? 10, 3.9)) L.hear(a.pos, 1.8); }); }
/** the Stills only move when nobody is watching */
export function turners(s: Dir, gs: THREE.Object3D[], k = 0.9) { const f = new THREE.Vector3(), d = new THREE.Vector3(); s.hook((dt) => { E.cam.getWorldDirection(f); for (const g of gs) { d.copy(g.position).setY(g.position.y + 1.2).sub(E.cam.position); const L = d.length(); if (f.dot(d.normalize()) > 0.42 && L < 40) continue; const P = E.player.pos, y = Math.atan2(P.x - g.position.x, P.z - g.position.z); g.rotation.y = dampA(g.rotation.y, y, k, dt); } }); }
/** get into the nearest hiding place and stay there */
export async function hideNow(s: Dir, goal: string) { s.goal(goal); s.stealth = true; const P = E.player, h = () => [...s.w.hides].sort((a, b) => a.p.distanceToSquared(P.pos) - b.p.distanceToSquared(P.pos))[0]; await s.until(() => !!P.hidden, { k: 'reach', p: () => h().p, r: 0.6, auto: () => { const q = h(); if (q.p.distanceTo(P.pos) < 1.4) P.hide(q); } } as any); }
/** its light leans past the windows while you hold your breath */
export async function searchlight(s: Dir, L: Lamplighter, from: THREE.Vector3, to: THREE.Vector3, look: THREE.Vector3, d = 7, danger: [number, number] = [0.25, 0.75]) { L.show(true); L.target = null; L.state = 'script'; L.put(from.x, from.z, Math.atan2(to.x - from.x, to.z - from.z), from.y); let k = 0, st = 0; A.tension = 0.5; await s.p<void>((res) => s.hook((dt) => { k += dt / (s.fast ? d * 0.2 : d); L.pos.lerpVectors(from, to, clamp(k)); L.speed = from.distanceTo(to) / d; const mid = k > danger[0] && k < danger[1]; L.look.copy(mid ? look : to).setY(mid ? look.y : to.y + 1.5); L.openT = mid ? 1 : 0.4; L.hotT = mid ? 0.6 : 0.15; st -= dt; if (st < 0) { st = 1.15; A.sfx('lampstep', { p: L.pos, v: 1, ref: 5 }); E.shake = Math.max(E.shake, 0.18); } A.tension = mid ? 0.95 : 0.45; if (mid && !E.player.hidden && !s.fast) { s.fail('lamp'); } if (k >= 1) res(); })); A.tension = 0; }
