import * as THREE from 'three';
export const PI = Math.PI,
  TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const inv = (a: number, b: number, v: number) => clamp((v - a) / (b - a));
export const smooth = (a: number, b: number, v: number) => {
  const t = inv(a, b, v);
  return t * t * (3 - 2 * t);
};
/** frame-rate independent approach */
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapA = (a: number) => {
  a = (a + PI) % TAU;
  if (a < 0) a += TAU;
  return a - PI;
};
export const dampA = (a: number, b: number, k: number, dt: number) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
export const ease = {
  lin: (t: number) => t,
  io: (t: number) => t * t * (3 - 2 * t),
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  in: (t: number) => t * t * t,
};
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = (c: any) => new THREE.Color(c);
export type RNG = (() => number) & { r(a: number, b: number): number; pick<T>(a: T[]): T; i(a: number, b: number): number; s(): number };
export function rng(seed: number): RNG {
  let a = seed >>> 0 || 1;
  const f: any = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.r = (x: number, y: number) => x + (y - x) * f();
  f.i = (x: number, y: number) => Math.floor(f.r(x, y + 0.9999));
  f.pick = (arr: any[]) => arr[Math.floor(f() * arr.length)];
  f.s = () => (f() < 0.5 ? -1 : 1);
  return f;
}
const h2 = (x: number, y: number) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export function noise2(x: number, y: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    xf = x - xi,
    yf = y - yi;
  const u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v);
}
export function fbm(x: number, y: number, o = 4) {
  let a = 0.5,
    s = 0,
    n = 0;
  for (let i = 0; i < o; i++) {
    s += a * noise2(x, y);
    n += a;
    a *= 0.5;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
  }
  return s / n;
}
/** catmull-rom through scalar keys [[x,y],...] sorted by x */
export function curve(keys: number[][], k = 1) {
  return (x: number) => {
    const n = keys.length;
    if (x <= keys[0][0]) return keys[0][k];
    if (x >= keys[n - 1][0]) return keys[n - 1][k];
    let i = 0;
    while (i < n - 2 && x > keys[i + 1][0]) i++;
    const p1 = keys[i],
      p2 = keys[i + 1],
      p0 = keys[Math.max(0, i - 1)],
      p3 = keys[Math.min(n - 1, i + 2)];
    const d = p2[0] - p1[0] || 1e-6,
      t = (x - p1[0]) / d;
    let m1 = ((p2[k] - p0[k]) / (p2[0] - p0[0] || 1e-6)) * d,
      m2 = ((p3[k] - p1[k]) / (p3[0] - p1[0] || 1e-6)) * d;
    const dl = p2[k] - p1[k];
    if (Math.abs(dl) < 1e-9) {
      m1 = m2 = 0;
    } else {
      m1 = clamp(m1 / dl, 0, 3) * dl;
      m2 = clamp(m2 / dl, 0, 3) * dl;
    }
    const t2 = t * t,
      t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2;
  };
}
export const isTouch = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
export const nextFrame = () => new Promise<void>((r) => setTimeout(r, 0));
export function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}
