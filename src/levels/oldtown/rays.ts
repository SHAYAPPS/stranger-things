// The low sun, coming in at a window where you can see it: soft planes along the beam. They follow the evening down.
import * as THREE from 'three';
import { glow } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import type { World } from '../../core/world';
import { clamp, rng } from '../../core/util';
import { artGlow, uv } from './art';
import { Builder } from '../../gfx/builder';
let beam: THREE.Texture | null = null;
const beamTex = () => {
  if (beam) return beam;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d')!,
    r = rng(17);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 128, 256);
  // streaks along the beam, strongest in the middle, gone before the end
  for (let i = 0; i < 46; i++) {
    const x = 16 + r() * 96,
      k = Math.sin(((x - 16) / 96) * Math.PI),
      q = g.createLinearGradient(0, 0, 0, 256),
      a = k * r.r(0.05, 0.22);
    q.addColorStop(0, `rgba(255,255,255,${a * 0.5})`);
    q.addColorStop(0.06, `rgba(255,255,255,${a})`);
    q.addColorStop(r.r(0.45, 0.7), `rgba(255,255,255,${a * 0.42})`);
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = q;
    const w = r.r(4, 22);
    g.fillRect(x - w / 2, 0, w, 256);
  }
  beam = canvasTex(c);
  beam.wrapS = beam.wrapT = THREE.ClampToEdgeWrapping;
  return beam;
};
export interface Win {
  /** the middle of the opening, and how far it reaches along the wall and up */
  p: [number, number, number];
  along: [number, number];
  half: [number, number];
  len: number;
}
export interface Rays {
  /** where the sun stands (as in `env.sun.dir`), and how much of it is left, 0 to 1 */
  aim(sun: number[], k: number): void;
  mesh: THREE.Mesh;
}
/** one mesh for all the windows of a building */
export function rays(w: World, wins: Win[], col = '#ffb765', i = 0.16): Rays {
  const F = [-0.78, -0.4, 0, 0.4, 0.78],
    V = [-0.6, 0, 0.6],
    n = wins.length * (F.length + V.length),
    P = new Float32Array(n * 12),
    U: number[] = [],
    I: number[] = [],
    g = new THREE.BufferGeometry(),
    m = glow(col, i, { map: beamTex(), add: true, side: THREE.DoubleSide }),
    base = m.color.clone();
  for (let q = 0; q < n; q++) {
    U.push(0, 1, 1, 1, 1, 0, 0, 0);
    I.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.name = 'rays';
  w.scene.add(mesh);
  const R: Rays = {
    mesh,
    aim(sun, k) {
      mesh.visible = k > 0.01;
      m.color.copy(base).multiplyScalar(clamp(k));
      const L = Math.hypot(sun[0], sun[1], sun[2]) || 1,
        d = [-sun[0] / L, -sun[1] / L, -sun[2] / L];
      let o = 0;
      for (const q of wins) {
        const [ax, az] = q.along,
          [hw, hh] = q.half,
          quad = (cx: number, cy: number, cz: number, ex: number, ey: number, ez: number) => {
            for (const [s, t] of [
              [-1, 0],
              [1, 0],
              [1, 1],
              [-1, 1],
            ]) {
              P[o++] = cx + ex * s + d[0] * q.len * t;
              P[o++] = cy + ey * s + d[1] * q.len * t;
              P[o++] = cz + ez * s + d[2] * q.len * t;
            }
          };
        for (const f of F) quad(q.p[0] + ax * hw * f, q.p[1], q.p[2] + az * hw * f, 0, hh, 0);
        for (const f of V) quad(q.p[0], q.p[1] + hh * f, q.p[2], ax * hw, 0, az * hw);
      }
      g.attributes.position.needsUpdate = true;
    },
  };
  return R;
}
/** a picture in a window thrown on a wall that stands across x: what the glass behind the altar does at five o'clock */
export function thrown(w: World, k: string, win: { x: number; y: number; z: number; w: number; h: number }, wall: number, i = 0.5) {
  const b = new Builder(),
    u = uv(k);
  b.use(artGlow(k), '#ffffff');
  b.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]);
  const m = b.build(w.scene).children[0] as THREE.Mesh,
    mt = (m.material as THREE.MeshBasicMaterial).clone();
  mt.blending = THREE.AdditiveBlending;
  mt.transparent = true;
  mt.depthWrite = false;
  mt.polygonOffset = true;
  mt.polygonOffsetFactor = -3;
  mt.polygonOffsetUnits = -6;
  mt.side = THREE.DoubleSide;
  m.material = mt;
  m.renderOrder = 3;
  m.frustumCulled = false;
  const P = m.geometry.attributes.position as THREE.BufferAttribute;
  return {
    mesh: m,
    aim(sun: number[], q: number) {
      m.visible = q > 0.01;
      mt.color.setScalar(i * clamp(q));
      const cs = [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ];
      for (let j = 0; j < 4; j++) {
        const x = win.x + (cs[j][0] * win.w) / 2,
          y = win.y + cs[j][1] * win.h,
          t = (wall - x) / -sun[0];
        P.setXYZ(j, wall, y - sun[1] * t, win.z - sun[2] * t);
      }
      P.needsUpdate = true;
    },
  };
}
