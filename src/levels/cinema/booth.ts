// The booth. In the Vista: Tomás Ruiz’s machine, which is the Lyric's machine, and everything a man gathers round him in thirty-four years of
// sitting on one stool. In the Lyric: the place where it stood.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { clamp, damp, lerp, PI, rng, TAU } from '../../core/util';
import type { LightDef, World } from '../../core/world';
import { Builder } from '../../gfx/builder';
import { cone, halo, Moths } from '../../gfx/fx';
import { glow, mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import * as N from '../../kit/int';
import { F, fit, paint } from '../../kit/signs';
import { upsideDown, type Show } from './film';
import { BOOTH as B, LENS, type House } from './plan';
import { calendarTex, canTex, labelTex, namesTex, rulesTex } from './paper';
const enamel = () => mat(null, { rough: 0.45, key: 'cinpaint2' }),
  steel = () => mat(null, { rough: 0.32, metal: 0.8, key: 'cinsteel' }),
  brass = () => mat(null, { rough: 0.3, metal: 0.85, key: 'cinbrass' }),
  black = () => mat(null, { rough: 0.6, key: 'cinblk' }),
  tin = () => mat('metal', { rough: 0.85 }),
  /* sheet iron with nine coats of paint on it */
  sheet = () => mat('ceiling', { rough: 0.5, bump: 0.25 }),
  wood = () => mat('wood', { rough: 0.55, bump: 0.5 });
/** a full reel: two discs with holes, and the film between them. Axis along x */
export function reelGeo(full: number) {
  const b = new Builder();
  b.use(steel(), '#a8aaa6');
  for (const s of [1, -1]) {
    const x = s * 0.021;
    /* rim, spokes and a hub, which is what a reel is */
    const ring = (r0: number, r1: number) =>
      b.surf(28, 1, (u, v) => {
        const a = u * TAU * s,
          r = lerp(r0, r1, v);
        return [x, Math.cos(a) * r, Math.sin(a) * r];
      });
    ring(0.215, 0.255);
    ring(0.02, 0.075);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU,
        d = 0.17;
      const P = (r: number, q: number) => [x, Math.cos(a + (q * d) / Math.max(r, 0.09)) * r, Math.sin(a + (q * d) / Math.max(r, 0.09)) * r];
      const c = [P(0.07, -0.16), P(0.07, 0.16), P(0.22, 0.22), P(0.22, -0.22)];
      s > 0 ? b.quad(c[0], c[1], c[2], c[3]) : b.quad(c[3], c[2], c[1], c[0]);
    }
  }
  b.use(black(), '#241c18');
  b.push()
    .t(0.019, 0, 0)
    .rz(PI / 2);
  b.cyl(0, 0, 0, full, full, 0.038, 26);
  b.pop();
  return b.merged();
}
export class Machine {
  /** how fast it turns: 0 to 1. The reels follow slowly, they are heavy */
  run = 0;
  /** the arc, 0 to 1. Whoever sets this also lights both screens */
  arc = 0;
  /** what is in the slide holder: a small picture on glass, upside down and backwards, as it has to be */
  plate: THREE.Mesh;
  light: LightDef;
  moths: Moths;
  /** share of the moths that have come, 0..1 */
  come = 0;
  private sp = 0;
  private t = 0;
  private reels: THREE.Object3D[] = [];
  private win: THREE.MeshBasicMaterial;
  private ray: THREE.Mesh;
  private h: THREE.Sprite;
  private snd: { vol(v: number): void; rate(v: number): void; stop(t?: number): void } | null = null;
  constructor(
    public w: World,
    public show: Show,
    g: THREE.Object3D,
    o: THREE.Vector3,
  ) {
    const m = mat(null, { rough: 0.5, side: THREE.DoubleSide, vc: true, key: 'cinreel' });
    for (const [y, z, f] of [
      [5.02, -1.66, 0.2],
      [3.79, -1.5, 0.11],
    ]) {
      const q = new THREE.Mesh(reelGeo(f), m);
      q.position.set(o.x + 0.02, y, o.z + z);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
      this.reels.push(q);
    }
    this.win = glow('#cfe4ff', 7);
    const wn = new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), this.win);
    wn.position.set(o.x + 0.2385, 4.5, o.z - 2.36);
    wn.rotation.y = PI / 2;
    g.add(wn);
    this.light = w.light(o.x + 0.5, 4.62, o.z - 2.1, '#d8e6ff', 0, 5.5, { fl: 'fire', tag: 'arc', pri: 3 });
    this.h = halo('#cfe0ff', 0.75, 0.8);
    this.h.position.set(o.x + 0.27, 4.5, o.z - 2.36);
    g.add(this.h);
    /* the first metre of the beam, from the lens to the hole in the wall */
    this.ray = cone('#ffffff', 0.062, 1.25, 0.5, 0.04);
    this.ray.position.set(o.x, LENS.y, o.z - 1.12);
    this.ray.rotation.x = -PI / 2;
    this.ray.renderOrder = 5;
    g.add(this.ray);
    this.moths = new Moths(16, { size: 0.042, glow: 0.55, c: '#ffe8c4' });
    this.moths.centres([new THREE.Vector3(o.x + 0.02, LENS.y + 0.02, o.z - 0.55), new THREE.Vector3(o.x + 0.3, 4.55, o.z - 2.2)], 9);
    this.moths.m.uniforms.uOn.value = 0;
    g.add(this.moths.mesh);
    const pg = new THREE.PlaneGeometry(0.1, 0.075);
    this.plate = new THREE.Mesh(pg, glow('#ffffff', 1.1, { side: THREE.DoubleSide }));
    this.plate.position.set(o.x, LENS.y, o.z - 1.9);
    this.plate.visible = false;
    g.add(this.plate);
  }
  /** a picture for both screens: the plate goes into the holder, the light goes through it. null takes it out, and the film goes on */
  slide(c: HTMLCanvasElement | null) {
    this.show.cast(c);
    const m = this.plate.material as THREE.MeshBasicMaterial;
    m.map?.dispose();
    m.map = c ? canvasTex(upsideDown(c)) : null;
    m.needsUpdate = true;
    this.plate.visible = !!c;
  }
  tick(dt: number, near: boolean) {
    this.sp = damp(this.sp, this.run, this.run > this.sp ? 0.9 : 0.5, dt);
    this.reels.forEach((r, i) => (r.rotation.x += dt * this.sp * (i ? 5.2 : 3.4)));
    this.t += dt;
    const k = this.arc * (0.92 + 0.08 * Math.sin(this.t * 21));
    this.win.color.set('#cfe4ff').multiplyScalar(0.04 + 7 * k);
    this.h.material.opacity = 0.8 * k;
    this.light.i = 11 * this.arc;
    const ru = (this.ray.material as THREE.ShaderMaterial).uniforms;
    ru.uC.value.copy(this.show.col);
    ru.uI.value = this.show.on * (0.3 + 1.5 * this.show.lum);
    this.ray.visible = this.show.on > 0.01;
    this.moths.m.uniforms.uOn.value = damp(this.moths.m.uniforms.uOn.value, this.come, 0.8, dt);
    this.moths.mesh.visible = this.moths.m.uniforms.uOn.value > 0.02;
    /* it can be heard as long as it turns */
    const on = this.sp > 0.03 && near;
    /* the sound that counts also knows what a projector sounds like; the older one has a small motor */
    if (on && !this.snd)
      this.snd = A.loop('counting' in A ? 'projector' : 'whir', {
        p: new THREE.Vector3(this.plate.position.x, LENS.y, this.plate.position.z),
        v: 0.5,
      }) as any;
    if (this.snd) {
      this.snd.vol(on ? 0.5 * this.sp : 0);
      this.snd.rate(0.55 + 0.45 * this.sp);
    }
  }
}
/** walls, floor and ceiling of the booth. `deep`: nothing is in it any more */
function shell(w: World, b: Builder, deep: boolean) {
  const wall = deep ? '#a8a284' : '#cbbd92',
    low = deep ? '#5b6a5c' : '#5f7260',
    y = B.y,
    H = B.h;
  b.use(mat('lino', { rough: 0.85 }), deep ? '#5a4038' : '#8a5a4a');
  b.quad([B.x0, y, B.z1], [B.x1, y, B.z1], [B.x1, y, B.z0], [B.x0, y, B.z0]);
  /* a path worn from the stool to the machine to the bench */
  const o = b.world(0, 0, 0);
  w.phys.box(o.x + (B.x0 + B.x1) / 2, o.z + (B.z0 + B.z1) / 2, B.x1 - B.x0, B.z1 - B.z0, y - 0.24, y);
  w.phys.box(o.x + (B.x0 + B.x1) / 2, o.z + (B.z0 + B.z1) / 2, B.x1 - B.x0, B.z1 - B.z0, y + H, y + H + 0.2);
  b.use(mat('plaster', { rough: 0.9 }), wall);
  b.quad([B.x0, y + H, B.z0], [B.x1, y + H, B.z0], [B.x1, y + H, B.z1], [B.x0, y + H, B.z1]);
  const side = (ax: number, az: number, bx: number, bz: number, holes: number[][] = []) => {
    const L = Math.hypot(bx - ax, bz - az),
      yaw = Math.atan2(-(bz - az), bx - ax);
    b.push().t(ax, y, az).ry(yaw);
    const piece = (u0: number, u1: number, v0: number, v1: number) => {
      for (const [a, c, t] of [
        [v0, Math.min(v1, 1.08), low],
        [Math.max(v0, 1.08), v1, wall],
      ] as const) {
        if (c - a < 0.004) continue;
        b.use(sheet(), t);
        b.quad([u0, a, 0], [u1, a, 0], [u1, c, 0], [u0, c, 0]);
      }
      b.solid((u0 + u1) / 2, v0, -0.08, u1 - u0, v1 - v0, 0.14);
    };
    let u = 0;
    for (const [c, ww, v0, v1] of holes) {
      piece(u, c - ww / 2, 0, H);
      if (v0 > 0) piece(c - ww / 2, c + ww / 2, 0, v0);
      piece(c - ww / 2, c + ww / 2, v1, H);
      u = c + ww / 2;
    }
    piece(u, L, 0, H);
    /* sheet iron comes in sheets, and sheets have edges and rivets: the whole room was built to burn out by itself */
    b.use(enamel(), low);
    b.box(L / 2, 1.06, 0.006, L, 0.035, 0.012);
    for (let q = 0.9; q < L - 0.2; q += 0.9) {
      if (holes.some(([c, ww]) => Math.abs(q - c) < ww / 2 + 0.06)) continue;
      b.use(enamel(), wall);
      b.box(q, 0, 0.004, 0.045, H, 0.006);
      b.use(steel(), '#8a8676');
      for (let v = 0.12; v < H; v += 0.3) b.box(q, v, 0.008, 0.012, 0.012, 0.004);
    }
    b.pop();
  };
  side(B.x1, B.z1, B.x0, B.z1, [
    [B.x1 - 1.05, 0.5, 4.35 - y, 4.69 - y],
    [B.x1, 0.26, 4.29 - y, 4.55 - y],
    [B.x1 + 1.05, 0.5, 4.35 - y, 4.69 - y],
  ]);
  side(B.x0, B.z1, B.x0, B.z0);
  side(B.x0, B.z0, B.x1, B.z0);
  side(B.x1, B.z0, B.x1, B.z1, [[0.62, 0.86, 0, 2.04]]);
  /* the three openings, their frames, and the iron plates that fall down in front of them if there is a fire */
  for (const [x, yc, ww, hh] of [
    [-1.05, 4.52, 0.5, 0.34],
    [0, 4.42, 0.26, 0.26],
    [1.05, 4.52, 0.5, 0.34],
  ]) {
    b.use(enamel(), '#3a4640');
    for (const s of [1, -1]) {
      b.box(x + s * (ww / 2 + 0.03), yc - hh / 2 - 0.06, B.z1 - 0.012, 0.045, hh * 2 + 0.2, 0.03);
      b.box(x, yc + (s * hh) / 2 + s * 0.03 - 0.025, B.z1 - 0.012, ww + 0.1, 0.05, 0.03);
    }
    b.use(steel(), '#6f6f66');
    b.box(x, yc + hh / 2 + 0.07, B.z1 - 0.022, ww + 0.02, hh + 0.02, 0.008);
    b.use(brass(), '#a8925c');
    b.bar(x, yc + hh * 1.5 + 0.09, B.z1 - 0.02, x, 5.52, B.z1 - 0.02, 0.003, 4);
    if (!deep) {
      b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.12, env: 2, key: 'cinpane' }), '#a8c0c8');
      b.pic(x, yc, B.z1 + 0.12, ww, hh);
      b.quad(
        [x + ww / 2, yc - hh / 2, B.z1 + 0.115],
        [x - ww / 2, yc - hh / 2, B.z1 + 0.115],
        [x - ww / 2, yc + hh / 2, B.z1 + 0.115],
        [x + ww / 2, yc + hh / 2, B.z1 + 0.115],
      );
    }
  }
  b.use(brass(), '#a8925c');
  b.bar(-1.3, 5.52, B.z1 - 0.02, 1.3, 5.52, B.z1 - 0.02, 0.003, 4);
}
/** the stand of the machine: on the floor since 1952 up here, since 1933 down there */
function stand(b: Builder, deep: boolean) {
  const y = B.y;
  b.use(enamel(), deep ? '#4a4038' : '#33423b');
  b.box(0, y, -1.62, 0.52, 0.06, 0.98, { r: 0.02 });
  for (const sx of [1, -1])
    for (const sz of [1, -1]) {
      b.use(steel(), deep ? '#3a3632' : '#8a8c86');
      /* four bolts up here. Down there four holes, very neat */
      if (deep) b.cyl(sx * 0.2, y + 0.058, -1.62 + sz * 0.42, 0.026, 0.026, 0.004, 10);
      else b.cyl(sx * 0.2, y + 0.06, -1.62 + sz * 0.42, 0.024, 0.02, 0.03, 6);
    }
  b.use(enamel(), deep ? '#4a4038' : '#33423b');
  if (deep) {
    b.cyl(0, y + 0.06, -1.62, 0.15, 0.11, 0.3, 18);
    b.cyl(0, y + 0.36, -1.62, 0.13, 0.13, 0.03, 18);
  } else
    b.lathe(
      0,
      y + 0.06,
      -1.62,
      [
        [0.19, 0],
        [0.17, 0.04],
        [0.11, 0.16],
        [0.085, 0.34],
        [0.09, 0.52],
        [0.14, 0.62],
        [0.15, 0.68],
      ],
      18,
    );
}
function machine(b: Builder) {
  const y = B.y,
    L = LENS.y,
    G = '#4c6357';
  /* the long casting everything is screwed to */
  b.use(enamel(), '#33423b');
  b.push().t(0, y + 0.74, -1.66);
  b.box(0, 0, 0, 0.2, 0.12, 1.34, { r: 0.03 });
  b.pop();
  /* ---- the lamphouse: a stove with a sun in it */
  b.use(enamel(), G);
  b.box(0, L - 0.36, -2.36, 0.46, 0.6, 0.62, { r: 0.05 });
  b.box(0, L + 0.22, -2.36, 0.36, 0.1, 0.46, { r: 0.04 });
  b.use(enamel(), '#2c3833');
  b.box(0.236, L - 0.3, -2.36, 0.012, 0.44, 0.48, { r: 0.004 });
  b.use(steel(), '#a8aaa4');
  b.push()
    .t(0.243, L + 0.08, -2.36)
    .rz(-PI / 2);
  b.lathe(
    0,
    0,
    0,
    [
      [0.05, 0],
      [0.05, 0.012],
      [0.036, 0.016],
      [0.034, 0.004],
    ],
    18,
  );
  b.pop();
  /* the two wheels that bring the rods together, a hinge, a latch */
  for (const [dz, r] of [
    [-0.12, 0.042],
    [0.1, 0.034],
  ]) {
    b.use(black(), '#1a1816');
    b.push()
      .t(0.245, L - 0.17, -2.36 + dz)
      .rz(-PI / 2);
    b.cyl(0, 0, 0, 0.01, 0.01, 0.05, 8);
    b.cyl(0, 0.04, 0, r, r * 0.92, 0.024, 14);
    b.pop();
  }
  b.use(brass(), '#c8a24e');
  b.box(0.25, L - 0.05, -2.13, 0.02, 0.09, 0.03, { r: 0.006 });
  /* chimney, with an elbow somebody has wound tape round */
  b.use(tin(), '#7f8478');
  b.tube(
    [
      [0, L + 0.28, -2.4],
      [0, L + 0.66, -2.4],
      [0, L + 0.8, -2.52],
      [0, L + 1.0, -2.8],
      [0, y + B.h, -2.9],
    ],
    0.062,
    12,
  );
  b.use(black(), '#3a3a3c');
  b.tube(
    [
      [0, L + 0.7, -2.425],
      [0, L + 0.78, -2.49],
    ],
    0.066,
    12,
  );
  /* ammeter on its board: the needle lies on zero and will jump */
  b.use(black(), '#1c1a18');
  b.box(0.2, L + 0.36, -2.56, 0.02, 0.2, 0.26, { r: 0.006 });
  b.use(steel(), '#b8b8b0');
  b.push()
    .t(0.212, L + 0.47, -2.56)
    .rz(-PI / 2);
  b.lathe(
    0,
    0,
    0,
    [
      [0.07, 0],
      [0.07, 0.016],
      [0.062, 0.02],
      [0.06, 0.008],
    ],
    18,
  );
  b.pop();
  /* ---- the slide holder: a brass frame on an arm between the lamp and the film. It swings in, and the film waits */
  b.use(brass(), '#c8a24e');
  const z = -1.9;
  for (const s of [1, -1]) {
    b.box(s * 0.062, L - 0.055, z, 0.012, 0.11, 0.014);
    b.box(0, L + s * 0.05 - 0.006, z, 0.13, 0.012, 0.014);
  }
  b.bar(0.066, L - 0.02, z, 0.19, L - 0.02, z, 0.008, 6);
  b.use(wood(), '#5a2f1c');
  b.sphere(0.2, L - 0.02, z, 0.018);
  /* a snout from the lamphouse to the frame */
  b.use(enamel(), '#2c3833');
  b.push()
    .t(0, L, -2.05)
    .rx(PI / 2);
  b.lathe(
    0,
    0,
    0,
    [
      [0.11, 0],
      [0.075, 0.06],
      [0.07, 0.1],
    ],
    16,
  );
  b.pop();
  /* ---- the head: where the film goes through */
  b.use(enamel(), G);
  b.box(-0.035, L - 0.24, -1.58, 0.13, 0.5, 0.3, { r: 0.03 });
  b.push()
    .t(0, L - 0.02, -1.77)
    .rx(PI / 2);
  b.lathe(
    0,
    0,
    0,
    [
      [0.0, -0.002],
      [0.19, 0],
      [0.2, 0.012],
      [0.2, 0.05],
      [0.185, 0.062],
      [0.06, 0.066],
      [0.05, 0.02],
    ],
    26,
  );
  b.pop();
  b.use(steel(), '#b4b6b0');
  /* sprockets, rollers, the gate and its little door */
  for (const [dy, dz, r] of [
    [0.17, -0.02, 0.026],
    [-0.13, -0.02, 0.026],
    [0.09, 0.07, 0.014],
    [-0.06, 0.07, 0.014],
    [0.2, 0.08, 0.012],
    [-0.2, 0.05, 0.012],
  ]) {
    b.push()
      .t(0.03, L + dy, -1.58 + dz)
      .rz(-PI / 2);
    b.cyl(0, 0, 0, r, r, 0.036, 12);
    b.pop();
  }
  b.box(0.045, L - 0.05, -1.5, 0.05, 0.12, 0.014);
  b.use(black(), '#241c18');
  /* the film itself, over one roller, round another, down through the light */
  b.tube(
    [
      [0.05, 5.02 - 0.2, -1.58],
      [0.05, L + 0.24, -1.56],
      [0.05, L + 0.17, -1.572],
      [0.05, L + 0.09, -1.49],
      [0.05, L - 0.06, -1.49],
      [0.05, L - 0.13, -1.57],
      [0.05, L - 0.24, -1.55],
      [0.05, 3.9, -1.42],
    ],
    0.007,
    4,
  );
  /* ---- the lens, which is why anybody bothers */
  b.use(brass(), '#d8b45e');
  b.push()
    .t(0, L, -1.46)
    .rx(PI / 2);
  b.lathe(
    0,
    0,
    0,
    [
      [0.04, 0],
      [0.044, 0.02],
      [0.044, 0.1],
      [0.05, 0.11],
      [0.05, 0.15],
      [0.044, 0.16],
      [0.05, 0.3],
      [0.056, 0.31],
      [0.056, 0.35],
      [0.046, 0.352],
      [0.042, 0.33],
    ],
    20,
  );
  b.pop();
  b.use(mat(null, { rough: 0.05, metal: 0.2, env: 2.4, key: 'cinlens' }), '#2c3a4a');
  b.push()
    .t(0, L, -1.13)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.043, 0.043, 0.004, 18);
  b.pop();
  /* arms for the reels: an iron bow up, an iron bow down */
  b.use(enamel(), '#33423b');
  b.tube(
    [
      [-0.06, L + 0.2, -1.6],
      [-0.07, L + 0.42, -1.64],
      [-0.06, 5.02, -1.66],
    ],
    0.022,
    8,
  );
  b.tube(
    [
      [-0.06, L - 0.2, -1.56],
      [-0.07, 4.0, -1.52],
      [-0.06, 3.79, -1.5],
    ],
    0.022,
    8,
  );
  b.use(steel(), '#b4b6b0');
  for (const [yy, zz] of [
    [5.02, -1.66],
    [3.79, -1.5],
  ]) {
    b.push()
      .t(-0.07, yy, zz)
      .rz(-PI / 2);
    b.cyl(0, 0, 0, 0.012, 0.012, 0.14, 8);
    b.pop();
  }
  /* half a drum over each, so that the light does not get at the film */
  b.use(mat(null, { rough: 0.45, side: THREE.DoubleSide, key: 'cindrum' }), G);
  for (const [yy, zz, a0] of [
    [5.02, -1.66, -PI * 0.62],
    [3.79, -1.5, PI * 0.38],
  ])
    b.surf(22, 2, (u, v) => {
      const a = a0 + u * PI * 1.24;
      return [lerp(-0.055, 0.062, v), yy + Math.cos(a) * 0.285, zz + Math.sin(a) * 0.285];
    });
  /* motor, belt, the crank for when there is no current */
  b.use(enamel(), '#2c3833');
  b.push()
    .t(-0.13, L - 0.42, -1.62)
    .rx(PI / 2);
  b.cyl(0, -0.09, 0, 0.075, 0.075, 0.2, 16);
  b.pop();
  b.use(black(), '#1a1816');
  b.push()
    .t(-0.12, L - 0.1, -1.58)
    .rz(PI / 2);
  b.lathe(
    0,
    0,
    0,
    [
      [0.012, 0],
      [0.012, 0.03],
      [0.1, 0.032],
      [0.1, 0.05],
      [0.012, 0.054],
    ],
    20,
  );
  b.pop();
  /* what you talk to when it jams: a horseshoe nail, a medal and a very small plastic moose, wired on in three different decades */
  b.use(mat('kraft', { rough: 1 }), '#e4d8b8');
  b.solid(0, y, -1.75, 0.5, 1.9, 1.5, { nocam: true });
}
const tape = (t: string, k = 1) =>
  paint('tape' + t, 256, 64, (g, w, h) => {
    g.fillStyle = '#e4d6b0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2420';
    fit(g, t, w / 2, h / 2 + 2, w * 0.92, 44 * k, F.mk);
  });
/** film cans, some leaning, each with a strip of tape. `first`: which strip of the sheet comes first. `years`: the other sheet, one can a year */
function cans(b: Builder, x: number, y: number, z: number, n: number, seed: number, first: number, years = false) {
  const r = rng(seed);
  let h = y;
  for (let i = 0; i < n; i++) {
    const q = r.r(0.15, 0.185);
    b.push()
      .t(x + r.r(-0.012, 0.012), h, z + r.r(-0.012, 0.012))
      .ry(r.r(-0.4, 0.4));
    b.use(steel(), r.pick(['#8f9088', '#a09c8c', '#7c8480', '#98836a']));
    b.lathe(
      0,
      0,
      0,
      [
        [q - 0.01, 0],
        [q, 0.004],
        [q, 0.028],
        [q + 0.004, 0.03],
        [q + 0.004, 0.036],
        [q - 0.012, 0.04],
        [0, 0.04],
      ],
      20,
    );
    const rows = years ? 18 : 8,
      k = (first + i) % (rows * 2);
    b.use(mat(null, { map: canTex(years ? 1 : 0), rough: 0.9, key: 'cincan' + rows }));
    /* tape on the edge you see */
    b.surf(
      5,
      1,
      (u, v) => {
        const a = lerp(-0.42, 0.42, u);
        return [Math.sin(a) * (q + 0.0055), lerp(0.004, 0.034, v), Math.cos(a) * (q + 0.0055)];
      },
      { us: 1 / 2, vs: 1 / rows },
    );
    const g = b.g,
      st = g.u.length - 24;
    for (let j = st; j < g.u.length; j += 2) {
      g.u[j] += (k % 2) * 0.5;
      g.u[j + 1] += 1 - ((k >> 1) + 1) / rows;
    }
    b.pop();
    h += 0.041;
  }
}
export interface BoothKit {
  machine: Machine | null;
  /** only below: the last reel of The Tenant of Pier Nine, in its tin on the table. Somebody may take it (visible = false) */
  reel: THREE.Object3D | null;
  /** down there: what still turns although nothing is there */
  ghost: THREE.Object3D[];
}
export function booth(w: World, h: House, show: Show, g: THREE.Object3D): BoothKit {
  const out: BoothKit = { machine: null, reel: null, ghost: [] };
  w.room(h.o.x, h.o.z - 2, 10.5, (b) => {
    const keep = w.b;
    w.b = b;
    b.push().t(h.o.x, h.o.y, h.o.z);
    shell(w, b, h.deep);
    stand(b, h.deep);
    if (h.deep) out.reel = lyric(w, h, b, show, g);
    else {
      machine(b);
      out.machine = new Machine(w, show, g, h.o);
      out.ghost = vista(w, h, b, g);
    }
    b.pop();
    w.b = keep;
  });
  return out;
}
/** what he keeps there */
function vista(w: World, h: House, b: Builder, g: THREE.Object3D) {
  const o = h.o,
    y = B.y;
  /* ---- the bench along the back: where a film goes backwards after it has gone forwards */
  N.table(w, [-1.5, y, -3.98, 0], 2.1, 0.56, 0.86, '#7a5434');
  const T = y + 0.86;
  for (const s of [1, -1]) {
    b.use(steel(), '#a0a29c');
    b.box(-1.5 + s * 0.84, T, -4.0, 0.1, 0.03, 0.14, { r: 0.008 });
    b.bar(-1.5 + s * 0.84, T, -4.0, -1.5 + s * 0.84, T + 0.3, -4.0, 0.016, 8);
    b.push()
      .t(-1.5 + s * 0.84, T + 0.3, -4.0)
      .rx(PI / 2);
    b.cyl(0, -0.03, 0, 0.022, 0.022, 0.07, 10);
    b.pop();
  }
  b.use(black(), '#1a1816');
  b.bar(-0.66, T + 0.3, -3.93, -0.6, T + 0.22, -3.92, 0.008, 6);
  b.use(wood(), '#a83a2a');
  b.bar(-0.6, T + 0.22, -3.92, -0.6, T + 0.22, -3.87, 0.013, 8);
  const rg = reelGeo(0.17);
  const rm = new THREE.Mesh(rg, mat(null, { rough: 0.5, side: THREE.DoubleSide, vc: true, key: 'cinreel' }));
  rm.position.set(o.x - 2.34, T + 0.3, o.z - 3.95);
  rm.rotation.y = PI / 2;
  rm.castShadow = true;
  g.add(rm);
  const rm2 = rm.clone();
  rm2.position.x = o.x - 0.66;
  rm2.rotation.x = 0.4;
  g.add(rm2);
  /* splicer: a small iron bed with two jaws, a bottle with a brush in the cap, a razor blade in a cork */
  b.use(enamel(), '#3a4640');
  b.box(-1.42, T, -3.9, 0.24, 0.022, 0.13, { r: 0.006 });
  b.use(steel(), '#c0c2bc');
  b.box(-1.47, T + 0.022, -3.9, 0.09, 0.014, 0.1, { r: 0.004 });
  b.push()
    .t(-1.37, T + 0.026, -3.95)
    .rx(-0.7);
  b.box(0, 0, 0.05, 0.09, 0.01, 0.1, { r: 0.003 });
  b.pop();
  b.use(mat(null, { rough: 0.15, key: 'cinbottle' }), '#5a3a1c');
  b.cyl(-1.2, T, -3.98, 0.024, 0.022, 0.06, 12);
  b.use(black(), '#1a1816');
  b.cyl(-1.2, T + 0.06, -3.98, 0.012, 0.012, 0.022, 8);
  b.use(mat('kraft', { rough: 1 }), '#c8a070');
  b.cyl(-1.12, T, -3.86, 0.014, 0.012, 0.024, 8);
  /* the end of a film, lying where it was let go */
  b.use(black(), '#2a2018');
  const cu = rng(9);
  let px = -1.62,
    pz = -3.86;
  const curl: number[][] = [];
  for (let i = 0; i < 26; i++) {
    const a = i * 0.55;
    curl.push([px + Math.cos(a) * 0.055 * (1 - i / 40), T + 0.012 + 0.012 * Math.sin(i * 1.3), pz + Math.sin(a) * 0.05]);
    px += 0.0045 + cu() * 0.003;
    pz += 0.001;
  }
  b.tube(curl, 0.006, 4);
  N.lamp(w, [-1.78, T, -4.12, 0.3], 'desk', { on: true, i: 5, r: 3.4, tag: 'booth', shade: '#3f5a4c' });
  /* ---- shelf over the bench: cans, and at the end of it the box with the slides */
  b.use(wood(), '#6e4a2c');
  b.box(-1.5, 4.72, -4.14, 2.2, 0.03, 0.3, { r: 0.006 });
  for (const x of [-2.4, -1.5, -0.6]) b.box(x, 4.56, -4.24, 0.03, 0.17, 0.08);
  cans(b, -2.36, 4.75, -4.12, 7, 1, 5);
  cans(b, -1.96, 4.75, -4.13, 5, 2, 0);
  cans(b, -1.56, 4.75, -4.12, 4, 3, 12);
  /* the box: a hundred years of being polite to people in the dark */
  b.use(wood(), '#8a5a32');
  b.push().t(-0.86, 4.75, -4.1);
  b.box(0, 0, 0, 0.42, 0.014, 0.2);
  for (const s of [1, -1]) {
    b.box(s * 0.203, 0.014, 0, 0.014, 0.12, 0.2);
    b.box(0, 0.014, s * 0.093, 0.4, 0.12, 0.014);
  }
  b.push().t(0, 0.134, -0.098).rx(-1.15);
  b.box(0, 0, 0.1, 0.42, 0.012, 0.2, { r: 0.004 });
  b.pop();
  b.use(mat(null, { map: labelTex(), rough: 0.9, key: 'cinlabel' }));
  b.pic(0, 0.07, 0.1015, 0.2, 0.05);
  const sr = rng(16);
  for (let i = 0; i < 19; i++) {
    if (i === 12) continue;
    b.use(mat(null, { rough: 0.15, key: 'cinbottle' }), sr.pick(['#c8b890', '#8f9f98', '#b89a78', '#a8a89c']));
    b.box(-0.18 + i * 0.02, 0.02 + sr.r(0, 0.012), 0, 0.004, 0.112, 0.162);
    b.use(black(), '#141210');
    b.box(-0.18 + i * 0.02, 0.128 + sr.r(0, 0.004), 0, 0.007, 0.006, 0.164);
  }
  b.pop();
  /* and a carton with one bulb in it, which has been ready since the first of the month */
  b.use(mat('kraft', { rough: 1 }), '#c8a878');
  b.push().t(-1.2, 4.75, -4.08).ry(0.16);
  b.box(0, 0, 0, 0.1, 0.1, 0.1, { r: 0.003 });
  b.use(mat(null, { map: tape('1986'), rough: 0.9, key: 'cintape86' }));
  b.pic(0, 0.055, 0.0515, 0.084, 0.021);
  b.pop();
  /* ---- the wall of names. They cut these boards out of the old booth and carried them up the hill */
  b.push()
    .t(B.x0 + 0.012, 4.52, -2.35)
    .ry(PI / 2);
  b.use(mat(null, { map: namesTex(), rough: 0.9, key: 'cinnames' }));
  b.pic(0, 0, 0.012, 2.3, 1.15);
  b.use(wood(), '#7a5a3a');
  b.box(0, -0.585, 0.0, 2.33, 1.17, 0.018);
  b.use(steel(), '#5a564c');
  for (const s of [1, -1]) for (const v of [-0.5, 0, 0.5]) b.box(s * 1.13, v, 0.014, 0.016, 0.016, 0.008);
  b.pop();
  /* a pencil on a string */
  b.use(black(), '#c8b890');
  b.tube(
    [
      [B.x0 + 0.02, 4.0, -1.24],
      [B.x0 + 0.05, 3.82, -1.25],
      [B.x0 + 0.04, 3.7, -1.23],
    ],
    0.002,
    4,
  );
  b.use(wood(), '#c8862c');
  b.bar(B.x0 + 0.04, 3.7, -1.23, B.x0 + 0.045, 3.58, -1.235, 0.005, 6);
  /* ---- by the door: four switches, and what Tomás wrote under them */
  b.push()
    .t(B.x1 - 0.012, 4.34, -2.86)
    .ry(-PI / 2);
  b.use(enamel(), '#2c3230');
  b.box(0, -0.12, 0, 0.56, 0.26, 0.03, { r: 0.006 });
  b.use(mat(null, { map: labelTex(1), rough: 0.9, key: 'cinswitch' }));
  b.pic(0, -0.165, 0.016, 0.52, 0.065);
  for (let i = 0; i < 4; i++) {
    b.use(brass(), '#c8a24e');
    b.box(-0.195 + i * 0.13, -0.03, 0.018, 0.05, 0.1, 0.012);
    b.use(black(), '#1a1816');
    b.push()
      .t(-0.195 + i * 0.13, 0.01, 0.03)
      .rx(i === 3 ? 0 : 0.7);
    b.box(0, 0, 0, 0.012, 0.06, 0.012, { r: 0.004 });
    b.pop();
  }
  b.pop();
  /* dust coat, calendar, rules */
  b.push()
    .t(B.x1 - 0.02, 4.92, -2.2)
    .ry(-PI / 2);
  b.use(brass(), '#a8925c');
  b.bar(0, 0, 0, 0, -0.02, 0.07, 0.007, 6);
  b.use(mat('fabric', { rough: 1, side: THREE.DoubleSide }), '#9a9484');
  b.surf(
    18,
    10,
    (u, v) => {
      const a = u * 2 - 1,
        ww = lerp(0.05, 0.25, smoothK(v * 2.4)) + 0.03 * v;
      return [a * ww, 0.0 - v * 1.12 - 0.05 * a * a, 0.055 + 0.035 * Math.cos(a * 8) * v + 0.03 * (1 - a * a)];
    },
    { us: 1, vs: 2 },
  );
  b.pop();
  b.push()
    .t(B.x1 - 0.014, 4.62, -1.2)
    .ry(-PI / 2);
  b.use(mat(null, { map: calendarTex(), rough: 0.85, key: 'cincal' }));
  b.pic(0, 0.03, 0, 0.39, 0.52);
  b.pop();
  b.push()
    .t(1.95, 4.62, B.z1 - 0.014)
    .ry(PI);
  b.use(mat(null, { map: rulesTex(), rough: 0.9, key: 'cinrules' }));
  b.pic(0, 0, 0, 0.42, 0.54);
  b.pop();
  /* a note on the head of the machine */
  b.push()
    .t(0.032, LENS.y - 0.2, -1.49)
    .ry(PI / 2);
  b.use(mat(null, { map: tape('leave the hair'), rough: 0.9, key: 'cintapeh' }));
  b.pic(0.02, -0.02, 0, 0.13, 0.032);
  b.pop();
  /* ---- under the right-hand window: the stool, with a cushion that has given up */
  N.stool(w, [1.46, y, -0.86, 0], 0.68);
  b.use(mat('fabric', { rough: 1 }), '#8a6a3c');
  b.box(1.46, y + 0.68, -0.86, 0.32, 0.05, 0.32, { r: 0.022 });
  /* ---- under the left one: a hotplate, a can for coffee, the radio, two records */
  N.table(w, [-1.62, y, -0.6, 0], 1.3, 0.5, 0.72, '#6a4a30');
  const U0 = y + 0.72;
  b.use(enamel(), '#d8cfb8');
  b.box(-2.0, U0, -0.6, 0.3, 0.07, 0.26, { r: 0.012 });
  b.use(black(), '#241c18');
  b.cyl(-2.0, U0 + 0.07, -0.6, 0.085, 0.085, 0.008, 18);
  b.use(steel(), '#a8aaa4');
  b.cyl(-2.0, U0 + 0.078, -0.6, 0.062, 0.058, 0.15, 16);
  b.tube(
    [
      [-1.94, U0 + 0.2, -0.6],
      [-1.89, U0 + 0.19, -0.6],
      [-1.89, U0 + 0.12, -0.6],
      [-1.94, U0 + 0.1, -0.6],
    ],
    0.006,
    5,
  );
  /* turntable: the record with the organ is always on it */
  b.use(wood(), '#4a2c1c');
  b.box(-1.36, U0, -0.6, 0.42, 0.1, 0.36, { r: 0.012 });
  b.use(black(), '#16120f');
  b.cyl(-1.4, U0 + 0.1, -0.6, 0.15, 0.15, 0.012, 26);
  b.use(enamel(), '#b8862f');
  b.cyl(-1.4, U0 + 0.112, -0.6, 0.048, 0.048, 0.001, 18);
  b.use(steel(), '#c0c2bc');
  b.tube(
    [
      [-1.2, U0 + 0.14, -0.74],
      [-1.21, U0 + 0.145, -0.6],
      [-1.28, U0 + 0.125, -0.54],
    ],
    0.006,
    6,
  );
  b.use(mat('kraft', { rough: 1 }), '#c89a5a');
  b.push()
    .t(-1.08, U0 + 0.005, -0.42)
    .rx(-0.12)
    .ry(0.1);
  b.box(0, 0, 0, 0.31, 0.31, 0.006);
  b.pop();
  /* fire bucket. It has been an ashtray since 1955 and says that it is not */
  b.use(enamel(), '#a8382a');
  b.lathe(
    2.9,
    y,
    -0.62,
    [
      [0.1, 0],
      [0.105, 0.01],
      [0.14, 0.26],
      [0.145, 0.265],
      [0.135, 0.26],
      [0.13, 0.2],
      [0, 0.2],
    ],
    18,
  );
  b.use(steel(), '#8a8c86');
  b.tube(
    [
      [2.76, y + 0.25, -0.62],
      [2.8, y + 0.14, -0.5],
      [2.9, y + 0.1, -0.47],
      [3.0, y + 0.14, -0.5],
      [3.04, y + 0.25, -0.62],
    ],
    0.004,
    5,
  );
  /* and a chair for Marisol, from the time when her feet did not reach the floor */
  N.chair(w, [2.72, y, -1.9, -PI / 2 - 0.3], '#8a5a36', '#3f7a70');
  /* the skylight: one pane was let out in 1979, by a hailstone, and moths know about it */
  const sky = glow('#b9c6cc', 1.25);
  b.use(sky);
  b.box(-1.55, y + B.h - 0.012, -2.2, 0.86, 0.006, 0.66);
  b.use(enamel(), '#7d7a68');
  for (const s of [1, -1]) {
    b.box(-1.55 + s * 0.45, y + B.h - 0.09, -2.2, 0.05, 0.09, 0.78);
    b.box(-1.55, y + B.h - 0.09, -2.2 + s * 0.35, 0.9, 0.09, 0.05);
  }
  b.box(-1.55, y + B.h - 0.05, -2.2, 0.025, 0.04, 0.7);
  b.box(-1.55, y + B.h - 0.05, -2.2, 0.9, 0.04, 0.025);
  w.light(-1.55, y + B.h - 0.95, -2.2, '#b8c8d4', 4.4, 5.2, { tag: 'day' });
  const c = cone('#a8bcc8', 0.85, 2.4, 0.11, 0.42);
  c.position.set(o.x - 1.55, y + B.h - 0.03, o.z - 2.2);
  g.add(c);
  return [rm, rm2];
}
const smoothK = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
/** the other booth. The light starts in the place where the lens was */
function lyric(w: World, h: House, b: Builder, show: Show, g: THREE.Object3D) {
  const o = h.o,
    y = B.y;
  /* thirty-five cans on the shelf, one a year, and an open one */
  b.use(wood(), '#5f4a36');
  b.box(-1.5, 4.5, -4.14, 2.3, 0.03, 0.34, { r: 0.006 });
  let n = 0;
  for (let c = 0; c < 5; c++) {
    cans(b, -2.44 + c * 0.4, 4.53, -4.13, 7, 20 + c, n, true);
    n += 7;
  }
  b.use(steel(), '#8f9088');
  b.lathe(
    -0.28,
    3.98,
    -3.9,
    [
      [0.16, 0],
      [0.17, 0.004],
      [0.17, 0.03],
      [0.166, 0.03],
      [0.164, 0.008],
      [0, 0.008],
    ],
    22,
  );
  b.use(mat(null, { map: tape('1986'), rough: 0.9, key: 'cintape86' }));
  b.push().t(-0.28, 4.0, -3.727).rx(-0.05);
  b.pic(0, 0, 0, 0.09, 0.022);
  b.pop();
  N.table(w, [-1.0, y, -3.98, 0], 1.9, 0.56, 0.86, '#6a5440');
  /* and one tin that has nothing to do with anybody's year. It should have gone back to the distributor on the first of November, 1951 */
  const tin = new THREE.Group();
  {
    const t = new Builder();
    t.use(steel(), '#b8a878');
    t.lathe(
      0,
      0,
      0,
      [
        [0.165, 0],
        [0.176, 0.005],
        [0.176, 0.03],
        [0.18, 0.032],
        [0.18, 0.04],
        [0.166, 0.046],
        [0, 0.046],
      ],
      26,
    );
    t.use(mat(null, { map: tape('PIER NINE  6 of 6'), rough: 0.9, key: 'cintapep' }));
    t.push()
      .t(0, 0.0475, 0.03)
      .rx(-PI / 2);
    t.pic(0, 0.02, 0, 0.25, 0.06);
    t.pop();
    t.use(mat(null, { map: tape('send back by Nov. 1'), rough: 0.9, key: 'cintapeq' }));
    t.push()
      .t(0.01, 0.0475, 0.09)
      .rx(-PI / 2)
      .rz(0.05);
    t.pic(0, 0, 0, 0.19, 0.045);
    t.pop();
    t.build(tin);
    tin.position.set(o.x - 1.42, y + 0.86, o.z - 3.9);
    tin.rotation.y = 0.3;
    g.add(tin);
  }
  N.stool(w, [1.46, y, -0.86, 0], 0.68);
  /* a clean rectangle where the boards with the names were */
  b.push()
    .t(B.x0 + 0.012, 4.52, -2.35)
    .ry(PI / 2);
  b.use(mat('board', { rough: 0.9 }), '#2c2722');
  b.pic(0, 0, 0.006, 2.3, 1.15);
  b.pop();
  /* the light, and what it does to the wall: the shadow of a machine that is not there */
  const hl = halo('#e8f6ee', 1.5, 0.9),
    m = glow('#f4fff4', 6),
    dot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), m);
  dot.position.set(o.x, LENS.y, o.z - 1.13);
  hl.position.copy(dot.position);
  g.add(dot, hl);
  const l = w.light(0, LENS.y, -1.3, '#d8f0e4', 0, 6, { pri: 2, tag: 'ghost' });
  const [cv, cg] = [document.createElement('canvas'), null as any];
  cv.width = 256;
  cv.height = 256;
  const q = (cg || cv.getContext('2d')) as CanvasRenderingContext2D,
    tx = canvasTex(cv);
  const sm = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 2.2),
    new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  sm.position.set(o.x + B.x1 - 0.03, 4.3, o.z - 1.7);
  sm.rotation.y = -PI / 2;
  g.add(sm);
  w.disposables.push(tx);
  let a = 0,
    next = 0;
  w.ups.push((dt, t) => {
    const k = show.on * (0.4 + 0.6 * show.lum);
    l.i = 9 * k;
    hl.material.opacity = 0.35 + 0.6 * k;
    a += dt * show.on * 2.4;
    next -= dt;
    if (next > 0) return;
    next = 0.07;
    q.clearRect(0, 0, 256, 256);
    q.fillStyle = 'rgba(2,10,10,1)';
    q.strokeStyle = 'rgba(2,10,10,1)';
    for (const [x, yy, r] of [
      [128, 58, 44],
      [142, 190, 44],
    ]) {
      q.lineWidth = 9;
      q.beginPath();
      q.arc(x, yy, r, 0, TAU);
      q.stroke();
      q.beginPath();
      q.arc(x, yy, r * 0.4, 0, TAU);
      q.fill();
      q.lineWidth = 8;
      for (let i = 0; i < 5; i++) {
        const c = a + (i / 5) * TAU;
        q.beginPath();
        q.moveTo(x, yy);
        q.lineTo(x + Math.cos(c) * r, yy + Math.sin(c) * r);
        q.stroke();
      }
    }
    q.fillRect(118, 92, 36, 62);
    q.fillRect(66, 96, 44, 60);
    q.fillRect(150, 114, 34, 14);
    q.fillRect(122, 150, 14, 100);
    tx.needsUpdate = true;
  });
  return tin;
}
