import * as THREE from 'three';
import { E } from '../core/engine';
import { World, LightDef } from '../core/world';
import { Actor, Bike } from '../actors/actor';
import type { Dir } from './director';
import { clamp, damp, dampA, wrapA, V } from '../core/util';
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
