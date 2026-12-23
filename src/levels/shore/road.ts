// What one sees of a road lies above the ground it was draped on: a crown, a finger of gravel, straight lines where the ground is not straight.
// Up to ten centimetres, and that is a whole shoe. So everybody walks on what they see.
import type { World } from '../../core/world';
import { clamp, lerp } from '../../core/util';
/** the numbers a strip was built with (`X.strip` in src/kit/ext.ts): straight, from one end to the other */
export interface Strip {
  from: [x: number, z: number];
  to: [x: number, z: number];
  wd: number;
  y?: number;
  crown?: number;
  step?: number;
}
type H = (x: number, z: number) => number;
/** the height of a strip's surface at x, z, or minus infinity beside it. Beyond its edge there are a few centimetres of slope */
export function top(raw: H, s: Strip): H {
  const dx = s.to[0] - s.from[0],
    dz = s.to[1] - s.from[1],
    L = Math.hypot(dx, dz),
    n = Math.max(1, Math.round(L / (s.step ?? 2))),
    ex = dx / L,
    ez = dz / L,
    // the same five points across that `X.strip` has
    N = 4,
    g = new Float32Array((n + 1) * (N + 1));
  for (let i = 0; i <= n; i++)
    for (let k = 0; k <= N; k++) {
      const u = (k / N - 0.5) * s.wd,
        d = (i / n) * L;
      g[i * (N + 1) + k] =
        raw(s.from[0] + ex * d - ez * u, s.from[1] + ez * d + ex * u) + (s.y ?? 0.03) + (s.crown ?? 0.05) * (1 - ((2 * k) / N - 1) ** 2);
    }
  const EDGE = 0.14;
  return (x, z) => {
    const px = x - s.from[0],
      pz = z - s.from[1],
      u = -px * ez + pz * ex;
    if (Math.abs(u) > s.wd / 2 + EDGE) return -Infinity;
    const d = px * ex + pz * ez;
    if (d < 0 || d > L) return -Infinity;
    const a = Math.min((d / L) * n, n - 1e-6),
      i = Math.floor(a),
      b = clamp((u / s.wd + 0.5) * N, 0, N - 1e-6),
      k = Math.floor(b),
      at = (p: number, q: number) => g[p * (N + 1) + q],
      h = lerp(lerp(at(i, k), at(i, k + 1), b - k), lerp(at(i + 1, k), at(i + 1, k + 1), b - k), a - i),
      out = Math.abs(u) - s.wd / 2;
    return out > 0 ? lerp(h, raw(x, z), out / EDGE) : h;
  };
}
/** Call it right after the strips were built, with the same numbers. Feet, wheels, finds and marks stand on the road from then on, not in it */
export function walked(w: World, strips: Strip[]) {
  const raw = w.phys.height,
    tops = strips.map((s) => top(raw, s));
  w.phys.height = (x, z) => {
    let h = raw(x, z);
    for (const t of tops) h = Math.max(h, t(x, z));
    return h;
  };
  // marks that were put on the ground before
  for (const m of Object.values(w.marks)) if (Math.abs(m[1] - raw(m[0], m[2])) < 0.002) m[1] = w.phys.height(m[0], m[2]);
}
