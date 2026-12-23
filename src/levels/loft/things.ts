// The five things that beep, the crystal set, the hole you can spy through, the hoist: small things that do something. What they do in a scene is up to the scene.
import * as THREE from 'three';
import * as N from '../../kit/int';
import { Builder } from '../../gfx/builder';
import { halo } from '../../gfx/fx';
import { glow, mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas, damp, PI, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import { F, LoftV, RAFTERS, roofAt } from './plan';
import { M } from './mats';
import { stick } from './paper';
import { onSlope } from './attic';
/** something that can beep: where it is, where you stand to reach it, and a light that says so */
export interface Beep {
  id: 'watch' | 'phone' | 'radio' | 'toy' | 'smoke';
  /** as somebody who does not know the word would hear it called */
  name: string;
  /** where the sound comes from */
  p: THREE.Vector3;
  /** the mark to stand on */
  stand: string;
  on: boolean;
  /** its light, on or off. The rhythm is yours */
  blink(on: boolean): void;
}
/** seven strokes: a, b, c, d, e, f, g */
const SEG: Record<string, string> = {
  0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', '=': 'gd', E: 'afged', ' ': '',
}; // prettier-ignore
function digits(g: CanvasRenderingContext2D, t: string, x: number, y: number, h: number) {
  const w = h * 0.52,
    k = h * 0.1;
  g.fillStyle = '#fff';
  for (const c of t) {
    if (c === ':') {
      g.fillRect(x + k * 0.4, y + h * 0.28, k * 1.3, k * 1.3);
      g.fillRect(x + k * 0.4, y + h * 0.62, k * 1.3, k * 1.3);
      x += k * 3;
      continue;
    }
    if (c === '+') {
      g.fillRect(x + w * 0.1, y + h / 2 - k / 2, w * 0.8, k);
      g.fillRect(x + w / 2 - k / 2, y + h * 0.27, k, h * 0.46);
      x += w + k * 1.8;
      continue;
    }
    const q: Record<string, number[]> = {
      a: [x + k, y, w - 2 * k, k],
      g: [x + k, y + h / 2 - k / 2, w - 2 * k, k],
      d: [x + k, y + h - k, w - 2 * k, k],
      f: [x, y + k, k, h / 2 - 1.5 * k],
      e: [x, y + h / 2 + k / 2, k, h / 2 - 1.5 * k],
      b: [x + w - k, y + k, k, h / 2 - 1.5 * k],
      c: [x + w - k, y + h / 2 + k / 2, k, h / 2 - 1.5 * k],
    };
    for (const s of SEG[c] ?? '') g.fillRect(q[s][0], q[s][1], q[s][2], q[s][3]);
    x += w + k * 1.8;
  }
}
const TIME: Record<LoftV, string> = { mon: '4:04', tue: '3:20', sat: '9:40', week: '6:10', night: '1:25' };
export interface Things {
  beeps: Record<Beep['id'], Beep>;
  /** what the red numbers on the clock radio say */
  setTime(t: string): void;
  /** the knot-hole over the garage, under a jar lid on one nail */
  spy: { p: THREE.Vector3; open(k?: number): void; k: number };
  /** the crystal set: where it is, and where its slider sits on the coil, 0 to 1 */
  crystal: { p: THREE.Vector3; set(u: number): void };
  binoculars: THREE.Vector3;
  /** the loft end of the tin-can line */
  tin: THREE.Vector3;
}
export function things(w: World, v: LoftV): Things {
  const b = w.b;
  // ---------- red numbers: one small picture for both of them
  const [cv, g] = canvas(256, 128),
    draw = (t: string) => {
      g.clearRect(0, 0, 256, 128);
      const W = [...t].reduce((a, c) => a + (c === ':' ? 0.3 : 0.7) * 44, 0);
      digits(g, t, (256 - W) / 2, 10, 44);
      digits(g, v === 'week' ? '7+8=15' : '7+8=', v === 'week' ? 22 : 54, 76, 40);
      tex.needsUpdate = true;
    },
    tex = canvasTex(cv);
  draw(TIME[v]);
  const red = glow('#ff3a1e', 3.4, { map: tex, transparent: true }),
    dim = glow('#ff3a1e', 1.1, { map: tex, transparent: true }),
    face = (row: number, W: number, H: number) => {
      const q = new THREE.PlaneGeometry(W, H),
        uv = q.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setY(i, (row ? 0 : 0.5) + uv.getY(i) * 0.5);
      return new THREE.Mesh(q, dim);
    };
  const beeps = {} as Things['beeps'],
    add = (id: Beep['id'], name: string, p: THREE.Vector3, stand: string, light: (on: boolean) => void) => {
      beeps[id] = {
        id,
        name,
        p,
        stand,
        on: false,
        blink(on) {
          if (on === this.on) return;
          this.on = on;
          light(on);
        },
      };
      light(false);
    };
  /** a little light of its own: a bead and a glow, dark until it is wanted */
  const bead = (p: THREE.Vector3, c: string, size: number, r = 0.006) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), glow(c, 6)),
      h = halo(c, size, 0.8);
    m.position.copy(p);
    h.position.copy(p);
    w.scene.add(m, h);
    return (on: boolean) => {
      m.visible = h.visible = on;
    };
  };
  // ---------- the clock radio: the one with the red numbers
  {
    const x = 3.98,
      y = F + 0.418,
      z = 3.7,
      yaw = -PI / 2 - 0.35;
    b.push().t(x, y, z).ry(yaw);
    b.use(mat(null, { rough: 0.5, key: 'canoe' }), '#7a4a2c');
    b.box(0, 0, 0, 0.27, 0.085, 0.15, { r: 0.008 });
    b.use(M.dark(), '#120d0b');
    b.box(-0.03, 0.012, 0.075, 0.17, 0.06, 0.004);
    b.use(M.chrome(), '#b8b4a8');
    b.push()
      .t(0.1, 0.042, 0.075)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.018, 0.016, 0.014, 14);
    b.pop();
    b.box(0, 0.085, 0.02, 0.12, 0.012, 0.03, { r: 0.004 });
    const p = V().copy(b.world(-0.03, 0.043, 0.0775));
    b.pop();
    const m = face(0, 0.14, 0.05);
    m.position.copy(p);
    m.rotation.y = yaw;
    w.scene.add(m);
    const h = halo('#ff3a1e', 0.42, 0.7);
    h.position.copy(p);
    w.scene.add(h);
    add('radio', 'The clock radio', V(x, y + 0.06, z), 'beep.radio', (on) => {
      m.material = on ? red : dim;
      h.visible = on;
    });
  }
  // ---------- Mr. Sums: the other red numbers. He is a robot, he does arithmetic, and he is never wrong, which nobody likes
  {
    const x = -2.02,
      z = 3.18,
      yaw = PI - 0.5;
    b.push().t(x, F, z).ry(yaw);
    b.use(M.paint(), '#4a7a8c');
    b.box(0, 0.045, 0, 0.17, 0.2, 0.1, { r: 0.012 });
    b.box(0, 0.258, 0, 0.12, 0.085, 0.085, { r: 0.014 });
    b.use(M.chrome(), '#c0c0b8');
    b.cyl(0, 0.243, 0, 0.022, 0.022, 0.02, 10);
    for (const s of [1, -1]) {
      b.box(s * 0.045, 0, 0.008, 0.06, 0.045, 0.12, { r: 0.012 });
      b.bar(s * 0.085, 0.2, 0, s * 0.118, 0.1, 0.02, 0.009, 6);
      b.sphere(s * 0.12, 0.092, 0.022, 0.016, 0.016, 0.016, 8, 6);
      b.cyl(s * 0.062, 0.29, 0, 0.0, 0.0, 0.001, 3);
    }
    b.bar(0, 0.343, 0, 0, 0.375, 0, 0.003, 5);
    b.use(M.paint(), '#c8502c');
    b.sphere(0, 0.38, 0, 0.009, 0.009, 0.009, 8, 6);
    b.use(M.paint(), '#efe6cf');
    for (const s of [1, -1]) b.sphere(s * 0.026, 0.305, 0.04, 0.014, 0.014, 0.006, 10, 7);
    b.use(M.dark(), '#1a1512');
    for (const s of [1, -1]) b.sphere(s * 0.026, 0.305, 0.0455, 0.006, 0.006, 0.003, 8, 6);
    b.box(0, 0.274, 0.0425, 0.05, 0.004, 0.002);
    b.push().t(0, 0.145, 0.0508);
    stick(b, 'sums', 0, 0, 0, 0.146);
    b.pop();
    const p = V().copy(b.world(0, 0.172, 0.0525)),
      a = V().copy(b.world(0, 0.38, 0));
    b.pop();
    const m = face(1, 0.11, 0.034);
    m.position.copy(p);
    m.rotation.y = yaw;
    w.scene.add(m);
    const tip = bead(a, '#ff5a2a', 0.34, 0.009);
    w.phys.cyl(x, z, 0.1, F, F + 0.36, { nocam: true });
    add('toy', 'Mr. Sums', V(x, F + 0.2, z), 'beep.toy', (on) => {
      m.material = on ? red : dim;
      m.visible = on || v !== 'night';
      tip(on);
    });
  }
  // ---------- a watch, with a strap that used to be somebody's bigger brother's
  {
    const p = V(3.36, F + 0.717, -2.02);
    b.push().t(p.x, p.y, p.z).ry(0.6);
    b.use(M.dark(), '#1c1b1a');
    b.box(0, 0.002, 0, 0.034, 0.011, 0.036, { r: 0.005 });
    b.tube([[0, 0.004, 0.018], [0, 0.012, 0.05], [0.002, 0.008, 0.085]], 0.008, 6); // prettier-ignore
    b.tube([[0, 0.004, -0.018], [0, 0.01, -0.05], [-0.004, 0.006, -0.09]], 0.008, 6); // prettier-ignore
    b.use(M.chrome(), '#a8a8a0');
    b.box(0, 0.0125, 0, 0.027, 0.002, 0.022, { r: 0.001 });
    b.use(M.paint(), '#8a9a80');
    b.box(0, 0.0142, 0.001, 0.022, 0.0006, 0.014);
    b.pop();
    const lit = bead(p.clone().add(V(0, 0.017, 0)), '#9affc0', 0.22, 0.005);
    add('watch', 'A watch', p, 'beep.watch', lit);
  }
  // ---------- the telephone from the garage has a cousin up here, on the post. Only the bell works, and the talking
  {
    const z = RAFTERS[3],
      y = F + 1.16;
    N.wallphone(w, [1.3665, y, z, PI / 2], '#c9b48a');
    const lit = bead(V(1.46, y + 0.13, z + 0.045), '#ff5a3a', 0.4, 0.008);
    add('phone', 'The telephone', V(1.43, y, z), 'beep.phone', lit);
  }
  // ---------- a smoke alarm, over the sofa. Its battery is as old as Toby
  {
    const x = 2.62,
      z = 0.35;
    onSlope(
      b,
      -1,
      x,
      z,
      () => {
        b.push().rx(PI / 2);
        b.use(M.paint(), '#e8dfc4');
        b.lathe(0, 0, 0, [[0.072, 0], [0.074, 0.012], [0.066, 0.03], [0.03, 0.038], [0.001, 0.038]], 22); // prettier-ignore
        b.use(M.dark(), '#4a463c');
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU;
          b.push().ry(a);
          b.box(0, 0.026, 0.052, 0.016, 0.006, 0.004);
          b.pop();
        }
        b.pop();
      },
      0.004,
    );
    const p = V(-x + 0.03, F + roofAt(x) - 0.045, z),
      lit = bead(p.clone().add(V(0.014, -0.012, 0.03)), '#ff3a1e', 0.36, 0.007);
    add('smoke', 'The smoke alarm', p, 'beep.smoke', lit);
  }
  // ---------- the crystal set: a coil, a stone, a wire, and somebody else's ear. No battery. It only listens
  const cr = V(3.7, F + 0.418, 3.46);
  b.push()
    .t(cr.x, cr.y, cr.z)
    .ry(-PI / 2 + 0.2);
  b.use(M.wood(), '#a87c48');
  b.box(0, 0, 0, 0.2, 0.014, 0.13, { r: 0.003 });
  b.use(mat(null, { rough: 0.35, metal: 0.8, key: 'copper' }), '#c07a44');
  b.push()
    .t(-0.05, 0.046, -0.01)
    .rz(PI / 2);
  for (let i = 0; i < 16; i++) b.lathe(0, -0.05 + i * 0.0062, 0, [[0.0285, 0], [0.031, 0.0031], [0.0285, 0.0062]], 14); // prettier-ignore
  b.pop();
  b.use(M.card(), '#c8a878');
  b.push()
    .t(-0.05, 0.046, -0.01)
    .rz(PI / 2);
  b.cyl(0, -0.058, 0, 0.0275, 0.0275, 0.116, 14);
  b.pop();
  b.use(M.chrome(), '#b8a868');
  b.cyl(0.07, 0.014, 0.02, 0.011, 0.011, 0.012, 10);
  b.bar(0.07, 0.026, -0.03, 0.07, 0.05, -0.03, 0.0025, 5);
  b.bar(0.07, 0.05, -0.03, 0.071, 0.03, 0.017, 0.001, 4);
  for (const x of [-0.09, 0.0, 0.09]) b.cyl(x, 0.014, 0.052, 0.005, 0.005, 0.012, 8);
  b.use(mat(null, { rough: 0.25, key: 'china' }), '#8a8a94');
  b.sphere(0.07, 0.029, 0.02, 0.008, 0.006, 0.008, 7, 5);
  const c0 = V().copy(b.world(-0.1, 0.0785, -0.01)),
    c1 = V().copy(b.world(-0.002, 0.0785, -0.01));
  b.pop();
  /* the slider: brass, on the coil, and the only thing on it that moves */
  const sl = new Builder(),
    slider = new THREE.Group();
  sl.use(M.chrome(), '#e0b860');
  sl.box(0, -0.006, 0, 0.011, 0.012, 0.016, { r: 0.002 });
  sl.sphere(0, 0.011, 0, 0.0075, 0.0085, 0.0075, 10, 7);
  sl.build(slider).traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  slider.rotation.y = -PI / 2 + 0.2;
  slider.position.lerpVectors(c0, c1, 0.4);
  w.scene.add(slider);
  /* its aerial goes out of the window, its other wire to the stovepipe, which is what a stovepipe is for */
  b.use(mat(null, { rough: 0.35, metal: 0.8, key: 'copper' }), '#a86838');
  b.tube([[cr.x + 0.03, cr.y + 0.02, cr.z + 0.08], [3.9, F + 0.6, 4.33], [3.0, F + 1.16, 4.37], [0.62, F + 2.18, 4.36], [0.3, F + 2.06, 4.38]], 0.0022, 4, false); // prettier-ignore
  // ---------- the binoculars live on the sill. One side is the lake, the other side is fog
  const bi = V(-0.2, F + 1.0525, 4.27);
  b.push().t(bi.x, bi.y, bi.z).ry(0.35);
  b.use(M.dark(), '#1e1d1b');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.032, 0.03, -0.06)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.02, 0.022, 0.05, 14);
    b.cyl(0, 0.05, 0, 0.026, 0.029, 0.075, 14);
    b.pop();
  }
  b.box(0, 0.018, -0.01, 0.04, 0.02, 0.05, { r: 0.006 });
  b.use(mat(null, { rough: 0.6, key: 'leather' }), '#6a4226');
  b.tube([[0.05, 0.03, 0.0], [0.09, 0.004, 0.02], [0.08, 0.003, -0.07], [-0.05, 0.003, -0.085], [-0.07, 0.02, -0.02]], 0.0035, 5); // prettier-ignore
  b.pop();
  // ---------- the loft end of the tin-can line, in a broom clip on the rail. Peaches, once
  const tin = V(0.06, F + 0.9, -2.95);
  b.push()
    .t(tin.x, tin.y, tin.z)
    .ry(0.32)
    .rz(PI / 2 + 0.2);
  b.use(M.chrome(), '#c4c0b4');
  b.lathe(0, -0.05, 0, [[0.001, 0.0], [0.034, 0.0], [0.035, 0.002], [0.035, 0.1], [0.0355, 0.102], [0.0325, 0.1], [0.0325, 0.004], [0.001, 0.004]], 20); // prettier-ignore
  b.use(M.paint(), '#d98a3a');
  b.lathe(0, -0.042, 0, [[0.0356, 0], [0.0356, 0.082]], 20); // prettier-ignore
  b.use(M.card(), '#f0e2c0');
  b.lathe(0, -0.024, 0, [[0.036, 0], [0.036, 0.044]], 20); // prettier-ignore
  b.pop();
  b.use(M.steel(), '#8a8c84');
  for (const s of [1, -1]) b.box(0.075, F + 0.86, -2.95 + s * 0.036, 0.014, 0.06, 0.004);
  // ---------- the spy hole
  const sp = V(-0.36, F, -2.72);
  b.use(mat(null, { rough: 1, decal: true, key: 'chalk' }), '#0e0b09');
  b.push()
    .t(sp.x, F + 0.0022, sp.z)
    .rx(-PI / 2);
  b.surf(14, 1, (u, k) => [Math.sin(u * TAU) * 0.021 * k, Math.cos(u * TAU) * 0.017 * k, 0], { closed: true, flip: true });
  b.pop();
  b.push()
    .t(sp.x - 0.17, F + 0.003, sp.z)
    .ry(PI / 2)
    .rx(-PI / 2);
  stick(b, 'tag5', 0, 0, 0, 0.13);
  b.pop();
  const lid = new THREE.Group(),
    q = new Builder();
  q.use(M.chrome(), '#c8a858');
  q.lathe(-0.034, 0, 0, [[0.04, 0], [0.041, 0.009], [0.037, 0.0115], [0.001, 0.0115]], 20); // prettier-ignore
  q.use(M.dark(), '#4a4a46');
  q.cyl(0, 0.0115, 0, 0.004, 0.004, 0.002, 6);
  q.build(lid).traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  lid.position.set(sp.x + 0.034, F + 0.002, sp.z);
  w.scene.add(lid);
  const spy = {
    p: sp,
    k: 0,
    t: 0,
    open(k = 1) {
      this.t = k;
    },
  };
  w.ups.push((dt) => {
    if (spy.k === spy.t) return;
    spy.k = Math.abs(spy.t - spy.k) < 0.003 ? spy.t : damp(spy.k, spy.t, 9, dt);
    lid.rotation.y = spy.k * 2.3;
  });
  w.disposables.push(tex, red, dim);
  return {
    beeps,
    setTime: draw,
    spy,
    crystal: { p: V(cr.x, cr.y + 0.05, cr.z), set: (u) => void slider.position.lerpVectors(c0, c1, u) },
    binoculars: bi,
    tin,
  };
}
