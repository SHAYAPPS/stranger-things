// Four things that belong to four people, each under a lamp of its own: a cassette, a soldering kit, a studio door, a truck.
import * as THREE from 'three';
import type { Env, World } from '../../core/world';
import { Builder } from '../../gfx/builder';
import { mat, glow, U } from '../../gfx/materials';
import { halo, Moths } from '../../gfx/fx';
import { canvasTex } from '../../gfx/textures';
import { paint, fit, F, age } from '../../kit/signs';
import { C, canvas, lerp, PI, rng, TAU, V } from '../../core/util';

let _disc: THREE.Texture;
/** a lamp that is not in focus: a round, almost even patch of light with a slightly brighter rim */
const discTex = () => {
  if (_disc) return _disc;
  const [c, g] = canvas(128, 128),
    q = g.createRadialGradient(64, 64, 0, 64, 64, 62);
  q.addColorStop(0, 'rgba(255,255,255,.62)');
  q.addColorStop(0.8, 'rgba(255,255,255,.7)');
  q.addColorStop(0.92, 'rgba(255,255,255,1)');
  q.addColorStop(0.97, 'rgba(255,255,255,.5)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 128, 128);
  return (_disc = canvasTex(c));
};
export function disc(w: World, x: number, y: number, z: number, size: number, col: any, o = 0.5) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: discTex(),
      color: col,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: o,
      fog: false,
    }),
  );
  s.scale.setScalar(size);
  s.position.set(x, y, z);
  s.renderOrder = 4;
  w.scene.add(s);
  return s;
}
/** a soft painted backdrop: what is so far behind the thing that only its colours are left */
export function behind(
  w: World,
  key: string,
  p: number[],
  size: number[],
  yaw: number,
  f: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  k = 1,
) {
  const t = paint('title-back-' + key, 512, 256, f),
    m = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), glow('#ffffff', k, { map: t }));
  m.position.set(p[0], p[1], p[2]);
  m.rotation.y = yaw;
  w.scene.add(m);
  return m;
}
const blobs = (g: CanvasRenderingContext2D, L: [x: number, y: number, r: number, c: string][]) => {
  for (const [x, y, r, c] of L) {
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, c);
    q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 512, 256);
  }
};

// ---- June: a cassette in the basket of a bicycle, under the lamp at the corner
export const BASKET: Env = {
  sky: { top: '#0f1a3c', mid: '#33406a', low: '#8a5a6a', stars: 0.4, ground: '#0b0f18' },
  fog: { c: '#1c2540', d: 0.01, k: 0.02, y: 0, max: 0.9 },
  hemi: { s: '#53649c', g: '#1c1a22', i: 0.55 },
  env: 0.5,
  rim: '#38456a',
  amb: 'none',
  post: { exposure: 1.05, bloom: 0.6, sat: 1.08, contrast: 1.06, shadow: '#70789a', high: '#98866a', vig: 0.55 },
};
const cassette = (b: Builder, name: string) => {
  const W = 0.1004,
    H = 0.0638,
    D = 0.0092;
  b.use(mat(null, { rough: 0.35, key: 'title-shell' }), '#2b2a2c');
  b.box(0, -H / 2, 0, W, H, D, { r: 0.0024 });
  b.box(0, -H / 2, 0, W * 0.66, 0.0135, D + 0.004, { r: 0.001 });
  const t = paint('title-tape' + name, 1024, 650, (g, w, h) => {
    g.fillStyle = '#2b2a2c';
    g.fillRect(0, 0, w, h);
    const r = rng(12);
    /* label */
    g.fillStyle = '#efe4c9';
    g.beginPath();
    g.roundRect(46, 34, w - 92, 446, 22);
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = '#c8502f';
    g.fillRect(46, 392, w - 92, 30);
    g.fillStyle = '#e59a3c';
    g.fillRect(46, 422, w - 92, 26);
    g.fillStyle = '#3d6f73';
    g.fillRect(46, 448, w - 92, 40);
    g.strokeStyle = 'rgba(90,110,130,.4)';
    g.lineWidth = 3;
    for (const y of [150, 214]) {
      g.beginPath();
      g.moveTo(150, y);
      g.lineTo(w - 90, y);
      g.stroke();
    }
    g.fillStyle = '#7a3420';
    g.font = `800 66px ${F.ov}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('A', 100, 100);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(120,84,40,${r.r(0.02, 0.07)})`;
      g.fillRect(r() * w, r() * 480, r.r(4, 120), r.r(1, 4));
    }
    g.restore();
    /* the name, in ballpoint-blue marker, bigger than the lines allow */
    g.save();
    g.translate(w * 0.53, 144);
    g.rotate(-0.045);
    g.fillStyle = '#1f3f7a';
    g.font = `400 ${name.length > 5 ? 148 : 196}px ${F.mk}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, 0, 0);
    g.restore();
    /* window and hubs */
    g.fillStyle = '#17171a';
    g.beginPath();
    g.roundRect(236, 262, w - 472, 118, 30);
    g.fill();
    g.fillStyle = '#4c3426';
    g.beginPath();
    g.arc(338, 321, 96, -0.55, 0.55);
    g.arc(338, 321, 40, 0.55, -0.55, true);
    g.fill();
    for (const x of [318, w - 318]) {
      g.fillStyle = '#e8e2d4';
      g.beginPath();
      g.arc(x, 321, 42, 0, TAU);
      g.fill();
      g.fillStyle = '#17171a';
      g.beginPath();
      g.arc(x, 321, 27, 0, TAU);
      g.fill();
      g.fillStyle = '#e8e2d4';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + (x > 500 ? 0.3 : 0);
        g.save();
        g.translate(x + Math.cos(a) * 25, 321 + Math.sin(a) * 25);
        g.rotate(a);
        g.fillRect(-7, -5, 14, 10);
        g.restore();
      }
    }
    /* screws and the raised part */
    g.fillStyle = '#39383b';
    g.beginPath();
    g.moveTo(170, h);
    g.lineTo(200, 512);
    g.lineTo(w - 200, 512);
    g.lineTo(w - 170, h);
    g.fill();
    for (const [x, y] of [
      [26, 24],
      [w - 26, 24],
      [26, h - 26],
      [w - 26, h - 26],
      [w / 2, 566],
    ]) {
      g.fillStyle = '#8d8a84';
      g.beginPath();
      g.arc(x, y, 12, 0, TAU);
      g.fill();
      g.fillStyle = '#2a2a2a';
      g.fillRect(x - 9, y - 2, 18, 4);
      g.fillRect(x - 2, y - 9, 4, 18);
    }
  });
  t.anisotropy = 8;
  b.use(mat(null, { map: t, rough: 0.6, key: 'title-tape' + name, decal: true }));
  b.pic(0, 0, D / 2 + 0.0002, W - 0.003, H - 0.003);
};
/** knitted: rows of small loops, for scarves and mittens */
const knitKey = (a: string, c: string, stripe: number) => 'title-knit' + (a + c).replaceAll('#', '-') + '-' + stripe;
const knitTex = (a: string, c: string, stripe: number) =>
  paint(knitKey(a, c, stripe), 256, 256, (g, w, h) => {
    const n = 16;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i / n) * w,
          y = (j / n) * h,
          s = w / n,
          col = Math.floor(j / stripe) % 2 ? a : c;
        g.fillStyle = C(col).multiplyScalar(0.32).getStyle();
        g.fillRect(x, y, s + 1, s + 1);
        for (const d of [-1, 1]) {
          g.fillStyle = C(col)
            .multiplyScalar(d < 0 ? 1 : 0.82)
            .getStyle();
          g.save();
          g.translate(x + s / 2 + d * s * 0.22, y + s / 2);
          g.rotate(d * -0.5);
          g.beginPath();
          g.ellipse(0, 0, s * 0.21, s * 0.62, 0, 0, TAU);
          g.fill();
          g.restore();
        }
      }
  });
const knit = (a: string, c: string, stripe = 4) => {
  const t = knitTex(a, c, stripe);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return mat(null, { map: t, rough: 0.95, key: knitKey(a, c, stripe), fuzz: 0.5, side: THREE.DoubleSide });
};
/** `later`: as it is a week after the story, for the credits */
export function basket(w: World, later = false) {
  const b = w.b;
  w.env = BASKET;
  w.phys.height = () => 0;
  /* road, kerb and the dark of the lake behind */
  b.use(mat('asphalt', { bump: 0.5 }), '#c8ccd8');
  b.box(0, -0.2, 0, 26, 0.2, 14);
  b.use(mat('concrete'), '#c9c4b8');
  b.box(0, -0.1, -2.2, 26, 0.24, 0.24);
  b.use(mat('grass'), '#8a9a86');
  b.box(0, -0.1, -5.2, 26, 0.18, 5.8);
  behind(
    w,
    'june',
    [0, 1.4, -11],
    [30, 13],
    0,
    (g, W, H) => {
      const q = g.createLinearGradient(0, 0, 0, H);
      q.addColorStop(0, '#0f1a3c');
      q.addColorStop(0.3, '#2a3866');
      q.addColorStop(0.5, '#8d5f72');
      q.addColorStop(0.56, '#d98a62');
      q.addColorStop(0.585, '#2b2c44');
      q.addColorStop(0.64, '#5a4860');
      q.addColorStop(0.8, '#26305a');
      q.addColorStop(1, '#0c1226');
      g.fillStyle = q;
      g.fillRect(0, 0, W, H);
      blobs(g, [
        [70, 150, 70, 'rgba(20,24,40,.9)'],
        [150, 152, 60, 'rgba(22,26,44,.9)'],
        [440, 150, 80, 'rgba(20,22,40,.9)'],
      ]);
    },
    0.75,
  );
  const L: [number, number, number, number, string, number][] = [
    [-2.15, 1.5, -8, 0.62, '#ff9a45', 0.55],
    [-0.95, 1.62, -8.4, 0.5, '#ffac58', 0.5],
    [0.55, 1.5, -8.2, 0.56, '#ff9a45', 0.5],
    [2.3, 1.58, -8.6, 0.6, '#ffb060', 0.5],
    [3.35, 1.44, -8.4, 0.46, '#ff9a45', 0.45],
    [-3.6, 1.48, -8.4, 0.5, '#ffac58', 0.45],
  ];
  for (const [x, y, z, s, c, o] of L) {
    disc(w, x, y, z, s, c, o);
    const m = disc(w, x, y - 1.35, z, s * 1.5, c, o * 0.28);
    m.scale.y = s * 2.6;
  }
  /* the bicycle: only what is near the basket */
  const red = mat(null, { rough: 0.28, metal: 0.3, env: 1.3, key: 'title-red' }),
    chr = mat(null, { rough: 0.16, metal: 0.95, env: 1.6, key: 'title-chrome' }),
    blk = mat(null, { rough: 0.7, key: 'title-black' });
  b.push().t(0, 0, 0).ry(0.28);
  /* basket: rim, uprights, hoops. 34 cm wide, 25 deep, 21 high, a little narrower at the bottom */
  const y0 = 0.72,
    h = 0.2,
    W = 0.17,
    D = 0.125,
    k0 = 0.86,
    at = (u: number, k: number) => {
      /* once round a rectangle with round corners */
      const a = u * TAU,
        cx = Math.cos(a),
        cz = Math.sin(a),
        n = 5,
        q = 1 / Math.pow(Math.pow(Math.abs(cx), n) + Math.pow(Math.abs(cz), n), 1 / n);
      return [cx * q * W * k, cz * q * D * k];
    };
  b.use(chr, '#b9bcc0');
  for (const [f, rr] of [
    [0, 0.0022],
    [0.2, 0.0016],
    [0.4, 0.0016],
    [0.6, 0.0016],
    [0.8, 0.0016],
    [1, 0.0036],
  ]) {
    const P: number[][] = [];
    for (let i = 0; i <= 48; i++) {
      const [x, z] = at(i / 48, lerp(k0, 1, f));
      P.push([x, y0 + h * f, z]);
    }
    b.tube(P, rr, 6, false);
  }
  for (let i = 0; i < 44; i++) {
    const [x, z] = at(i / 44, k0),
      [X, Z] = at(i / 44, 1);
    b.bar(x, y0, z, X, y0 + h, Z, 0.0013, 5);
  }
  for (let i = -5; i <= 5; i++) b.bar((i / 5) * W * k0, y0, -D * k0, (i / 5) * W * k0, y0, D * k0, 0.0013, 5);
  for (let i = -3; i <= 3; i++) b.bar(-W * k0, y0, (i / 3) * D * k0, W * k0, y0, (i / 3) * D * k0, 0.0013, 5);
  /* handlebar, bell, brake */
  b.use(chr, '#cfd0d0');
  const hb: number[][] = [];
  for (let i = 0; i <= 20; i++) {
    const u = (i / 20) * 2 - 1;
    hb.push([u * 0.29, 1.0 + 0.045 * Math.cos(u * PI * 0.5), -0.2 - 0.13 * u * u]);
  }
  b.tube(hb, 0.011, 10);
  b.bar(0, 0.55, -0.19, 0, 1.05, -0.2, 0.014, 10);
  b.bar(-0.12, 0.93, -0.11, -0.1, 1.03, -0.2, 0.004);
  b.bar(0.12, 0.93, -0.11, 0.1, 1.03, -0.2, 0.004);
  b.use(blk, '#1d1b1a');
  for (const s of [1, -1]) b.bar(s * 0.27, 1.0, -0.31, s * 0.36, 0.985, -0.4, 0.0165, 10);
  b.push().t(0.115, 1.052, -0.215).rx(0.25);
  b.use(chr, '#d6d2c6');
  b.lathe(
    0,
    0,
    0,
    [
      [0.029, 0],
      [0.0285, 0.007],
      [0.024, 0.017],
      [0.013, 0.024],
      [0.0001, 0.026],
    ],
    24,
  );
  b.sphere(0, 0.027, 0, 0.005, 0.004, 0.005, 10, 6);
  b.pop();
  b.use(red, '#c23a28');
  b.bar(0, 0.62, -0.185, 0, 0.86, -0.2, 0.021, 14);
  b.bar(0, 0.72, -0.2, 0.02, 0.5, -0.75, 0.017, 12);
  /* in it: a scarf, a recorder with a leather strap, a microphone, and the tape on top */
  const sc = knit('#3d5064', '#b09c74', 4);
  b.use(sc);
  b.surf(
    34,
    22,
    (u, v) => {
      const x = lerp(-0.14, 0.14, u),
        z = lerp(-0.1, 0.1, v),
        e = Math.max(Math.abs(x) / 0.14, Math.abs(z) / 0.1);
      return [x, y0 + 0.07 + 0.022 * Math.sin(x * 34 + z * 21) + 0.014 * Math.sin(z * 58 - x * 9) - 0.05 * Math.pow(e, 5), z];
    },
    { us: 5, vs: 3.6, flip: true },
  );
  b.push()
    .t(-0.052, y0 + 0.088, -0.052)
    .ry(0.16)
    .rx(-0.5);
  b.use(mat(null, { rough: 0.4, metal: 0.35, key: 'title-deck' }), '#8d8f8e');
  b.box(0, 0, 0, 0.135, 0.092, 0.036, { r: 0.004 });
  b.use(blk, '#26262a');
  b.box(-0.022, 0.03, 0.017, 0.078, 0.05, 0.004, { r: 0.0015 });
  b.use(blk, '#1a1a1c');
  for (let i = 0; i < 6; i++) b.box(-0.054 + i * 0.0168, 0.004, 0.016, 0.0146, 0.017, 0.009, { r: 0.0012 });
  b.use(red, '#d23a26');
  b.box(-0.054 + 5 * 0.0168 + 0.0168, 0.004, 0.016, 0.0146, 0.017, 0.009, { r: 0.0012 });
  b.use(blk, '#101012');
  for (let i = 0; i < 9; i++) b.box(0.043, 0.036 + i * 0.0052, 0.0175, 0.036, 0.0024, 0.002);
  b.pop();
  b.use(blk, '#141416');
  b.tube(
    [
      [0.1, y0 + 0.1, 0.05],
      [0.062, y0 + 0.11, 0.086],
      [0.0, y0 + 0.104, 0.092],
      [-0.07, y0 + 0.106, 0.074],
      [-0.115, y0 + 0.1, 0.02],
      [-0.1, y0 + 0.11, -0.02],
    ],
    0.0022,
    6,
  );
  b.push()
    .t(0.112, y0 + 0.095, -0.03)
    .rx(-0.3)
    .rz(-0.42);
  b.use(mat(null, { rough: 0.25, metal: 0.8, key: 'title-mic' }), '#b8b6ae');
  b.cyl(0, 0, 0, 0.0085, 0.0095, 0.078, 14);
  b.use(mat('fabric', { rough: 1 }), '#2c2c30');
  b.sphere(0, 0.094, 0, 0.0165, 0.0195, 0.0165, 16, 12);
  b.pop();
  b.push()
    .t(0.028, y0 + 0.112, 0.03)
    .ry(-0.1)
    .rx(-0.92)
    .rz(0.07);
  cassette(b, later ? 'Anything' : 'June');
  w.obj.tape = b.world(0, 0, 0.006);
  b.pop();
  b.pop();
  /* a leaf that came along for the ride */
  /* the lamp over it, and its moths */
  const lp = V(0.5, 2.95, 0.62);
  w.obj.lamp = lp;
  w.key = { p: lp, t: V(0.02, y0 + 0.1, 0.02), c: '#ffc07a', i: 58, ang: 0.3, r: 9 };
  const hl = halo('#ffb060', 1.6, 0.9);
  hl.position.copy(lp);
  w.scene.add(hl);
  const bu = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), glow('#ffc878', 9));
  bu.position.copy(lp).setY(lp.y + 0.05);
  w.scene.add(bu);
  w.light(-0.7, 1.25, 0.9, '#5a74c8', 1.1, 4, {});
  w.light(0.5, 1.5, -0.9, '#ff9a52', 1.6, 4, {});
  const mo = new Moths(26, { size: 0.03, glow: 0.35, c: '#ffe2b0' }).centres([lp], 26);
  w.scene.add(mo.mesh);
  w.obj.look = [0.4, 1.3, 0.8, 0, 0.85, 0];
}

// ---- Dez: a soldering kit on the kitchen table, under the lamp he has clamped to it
export const BENCH: Env = {
  hemi: { s: '#3c5468', g: '#1c1612', i: 0.42 },
  fog: { c: '#101820', d: 0.004, max: 0.5 },
  env: 0.42,
  rim: '#2c4454',
  amb: 'none',
  interior: true,
  post: { exposure: 1.06, bloom: 0.55, sat: 1.08, contrast: 1.07, shadow: '#6e8290', high: '#9a8a6a', vig: 0.6 },
};
/** a thread of smoke that has just been breathed on. `at` is the time, `k` how much it has been disturbed */
function smoke(w: World, x: number, y: number, z: number, wd: number, h: number) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uK: { value: 0 }, uAt: { value: 0.5 } } as any,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vU;uniform float uTime,uK,uAt;
     float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
     float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     void main(){float y=vU.y,t=uTime;float a=0.;float up=smoothstep(.0,1.,y);float dis=uK*exp(-pow((y-uAt)*5.,2.));
      for(int i=0;i<3;i++){float f=float(i);float c=.5+(.02+.17*up*up)*sin(y*(7.+f*2.6)-t*1.5+f*2.1)+(.01+.12*up)*(n(vec2(y*3.-t*.7,f*9.+t*.2))-.5)+dis*.22*sin(y*34.-t*9.+f*2.);float w=.006+.018*up+.02*dis;float d=(vU.x-c)/w;a+=exp(-d*d)*(.5-.12*f)+.10*exp(-d*d*.06);}
      a*=smoothstep(0.,.03,y)*(1.-smoothstep(.35,1.,y))*.5;gl_FragColor=vec4(vec3(.92,.86,.74)*a,1.);}`,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(wd, h), m);
  q.position.set(x, y + h / 2, z);
  q.renderOrder = 5;
  w.scene.add(q);
  return m;
}
/** embossed label tape: white letters pressed out of a dark strip, never quite on one line */
const dymo = (text: string, bg: string) =>
  paint('title-label' + text + bg, 1024, 128, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, C(bg).multiplyScalar(1.3).getStyle());
    q.addColorStop(0.2, bg);
    q.addColorStop(0.85, C(bg).multiplyScalar(0.8).getStyle());
    q.addColorStop(1, C(bg).multiplyScalar(0.5).getStyle());
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    const r = rng(text.length * 7),
      n = text.length,
      s = (w * 0.93) / n;
    for (let i = 0; i < n; i++) {
      const c = text[i];
      if (c === ' ') continue;
      const x = w * 0.035 + (i + 0.5) * s,
        y = h * 0.535 + r.r(-3, 3);
      g.font = `800 ${h * 0.66}px ${F.ov}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      /* the stretched plastic round a letter turns pale before the letter does */
      g.shadowColor = 'rgba(210,225,235,.55)';
      g.shadowBlur = 9;
      g.fillStyle = 'rgba(225,232,236,.35)';
      g.fillText(c, x, y);
      g.shadowBlur = 0;
      g.fillStyle = `rgba(243,242,234,${r.r(0.86, 1)})`;
      g.fillText(c, x, y);
      g.fillStyle = 'rgba(20,28,40,.28)';
      g.fillText(c, x + 2.5, y + 3.5);
      g.fillStyle = `rgba(243,242,234,${r.r(0.86, 1)})`;
      g.fillText(c, x, y);
    }
  });
export function bench(w: World, later = false) {
  const b = w.b,
    r = rng(23);
  w.env = BENCH;
  const blk = mat(null, { rough: 0.6, key: 'title-black' }),
    steel = mat(null, { rough: 0.3, metal: 0.9, env: 1.3, key: 'title-steel' }),
    ply = mat('wood', { rough: 0.7, bump: 0.6 });
  b.use(mat('parquet', { rough: 0.6, bump: 0.5 }), '#a87a4c');
  b.box(0, -0.04, 0, 2.4, 0.04, 1.4);
  /* the wall is far away, dark, with the blue of a window in it */
  behind(
    w,
    'dez',
    [0.1, 0.55, -1.75],
    [4.6, 2.3],
    0,
    (g, W, H) => {
      g.fillStyle = '#15262e';
      g.fillRect(0, 0, W, H);
      blobs(g, [
        [120, 150, 190, 'rgba(150,96,44,.5)'],
        [402, 96, 92, 'rgba(66,96,170,.95)'],
        [402, 96, 58, 'rgba(110,140,214,.75)'],
        [300, 230, 120, 'rgba(120,60,34,.4)'],
      ]);
      g.fillStyle = 'rgba(16,26,34,.75)';
      g.fillRect(398, 20, 9, 150);
      g.fillRect(330, 92, 150, 7);
    },
    0.62,
  );
  disc(w, 1.02, 0.86, -1.7, 0.085, '#ffb060', 0.5);
  disc(w, 0.84, 0.8, -1.7, 0.06, '#ff9a45', 0.4);
  /* graph paper with a drawing on it */
  const gp = paint('title-graph', 512, 384, (g, W, H) => {
    g.fillStyle = '#e6e8dc';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(70,130,130,.32)';
    g.lineWidth = 1;
    for (let i = 0; i < W; i += 16) (g.beginPath(), g.moveTo(i, 0), g.lineTo(i, H), g.stroke());
    for (let i = 0; i < H; i += 16) (g.beginPath(), g.moveTo(0, i), g.lineTo(W, i), g.stroke());
    g.strokeStyle = '#2c3a5a';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(60, 100);
    g.lineTo(150, 100);
    for (let i = 0; i < 6; i++) g.lineTo(158 + i * 12, i % 2 ? 114 : 86);
    g.lineTo(236, 100);
    g.lineTo(330, 100);
    g.lineTo(330, 250);
    g.lineTo(60, 250);
    g.lineTo(60, 100);
    g.stroke();
    g.beginPath();
    g.arc(330, 176, 26, 0, TAU);
    g.moveTo(312, 158);
    g.lineTo(348, 194);
    g.moveTo(348, 158);
    g.lineTo(312, 194);
    g.stroke();
    g.fillStyle = '#2c3a5a';
    g.font = `26px ${F.mk}`;
    g.fillText('check grounds x2', 210, 320);
  });
  b.use(mat(null, { map: gp, rough: 0.9, key: 'title-graph' }));
  b.push()
    .t(-0.2, 0.0016, 0.1)
    .ry(0.3)
    .rx(-PI / 2);
  b.pic(0, 0, 0, 0.27, 0.2);
  b.pop();
  /* the case: a wooden box his father made, with a lid that stays open on a cord */
  const cw = 0.3,
    cd = 0.17,
    ch = 0.045,
    oak = '#b98a58';
  b.push().t(0.02, 0, -0.06).ry(-0.1);
  b.use(ply, oak);
  b.box(0, 0, 0, cw, 0.006, cd);
  for (const s of [1, -1]) {
    b.box((s * cw) / 2 - s * 0.004, 0, 0, 0.008, ch, cd, { r: 0.0015 });
    b.box(0, 0, (s * cd) / 2 - s * 0.004, cw, ch, 0.008, { r: 0.0015 });
  }
  b.use(ply, '#9a7044');
  b.box(-0.04, 0, 0, 0.004, ch * 0.8, cd - 0.012);
  b.box(0.06, 0, 0, 0.004, ch * 0.8, cd - 0.012);
  b.box(0.105, 0, 0.0, 0.086, ch * 0.8, 0.004);
  /* what is in it */
  const cols = ['#c8a878', '#6f97a8', '#c25a3a', '#d8c25a', '#3c5c48', '#8c5a8a'];
  for (let i = 0; i < 34; i++) {
    const x = -0.095 + r.r(-0.042, 0.042),
      z = r.r(-0.066, 0.066),
      a = r() * PI;
    b.push()
      .t(x, 0.0085 + r() * 0.012, z)
      .ry(a)
      .rz(PI / 2);
    b.use(blk, cols[i % 6]);
    b.cyl(0, -0.004, 0, 0.0017, 0.0017, 0.008, 8);
    b.use(blk, ['#7a3420', '#1c1c1c', '#c89a3c'][i % 3]);
    b.cyl(0, -0.0022, 0, 0.0019, 0.0019, 0.0012, 8);
    b.use(steel, '#c8c4ba');
    b.cyl(0, -0.017, 0, 0.0003, 0.0003, 0.034, 4);
    b.pop();
  }
  b.use(steel, '#c9ced0');
  b.push().t(0.01, 0.0, 0.0);
  b.cyl(0, 0.006, -0.03, 0.026, 0.026, 0.03, 26);
  b.use(blk, '#2a4a6a');
  b.cyl(0, 0.036, -0.03, 0.03, 0.03, 0.003, 26);
  b.use(blk, '#e8dcc0');
  b.cyl(0, 0.0391, -0.03, 0.021, 0.021, 0.0002, 26);
  b.pop();
  b.use(steel, '#d6d8d6');
  for (let i = 0; i < 9; i++)
    b.tube(
      Array.from({ length: 13 }, (_, k) => [
        0.012 + Math.cos((k / 12) * TAU) * 0.0215,
        0.012 + i * 0.0024,
        0.042 + Math.sin((k / 12) * TAU) * 0.0215,
      ]),
      0.0013,
      5,
      false,
    );
  for (const [x, z, c] of [
    [0.088, 0.035, '#c23a28'],
    [0.112, 0.045, '#e0b040'],
    [0.128, 0.03, '#3c5c8a'],
    [0.09, -0.04, '#3c5c48'],
    [0.118, -0.036, '#e8e0d0'],
  ] as [number, number, string][]) {
    b.use(blk, c);
    b.tube(
      Array.from({ length: 22 }, (_, k) => [
        x + Math.cos(k * 0.62) * (0.012 + 0.0008 * k * 0.4),
        0.01 + k * 0.0009,
        z + Math.sin(k * 0.62) * (0.012 + 0.0003 * k),
      ]),
      0.0011,
      5,
    );
  }
  /* the lid, seen from inside */
  b.push()
    .t(0, ch, -cd / 2)
    .rx(-0.3);
  b.use(ply, oak);
  b.box(0, 0, -0.004, cw, cd, 0.006, { r: 0.0015 });
  for (const s of [1, -1]) b.box((s * cw) / 2 - s * 0.004, 0, 0.004, 0.008, cd, 0.014);
  b.box(0, cd - 0.008, 0.004, cw, 0.008, 0.014);
  const lt = dymo(later ? 'DEZ + DAD' : 'DEZ WHITLOCK', later ? '#7a2c22' : '#1c3f63');
  lt.anisotropy = 8;
  b.use(mat(null, { map: lt, rough: 0.28, env: 1.1, key: 'title-label', decal: true }));
  b.push()
    .t(0.004, cd * 0.54, 0.0006)
    .rz(0.012);
  b.pic(0, 0, 0, 0.21, 0.0262);
  w.obj.label = b.world(0, 0, 0);
  w.obj.edge = b.world(0.06, cd * 0.46 + 0.004, 0.006);
  b.pop();
  b.use(steel, '#b8a878');
  for (const s of [1, -1]) b.box(s * 0.1, -0.006, 0.002, 0.026, 0.02, 0.002);
  b.pop();
  b.pop();
  /* the iron in its spring, still hot */
  b.push().t(0.245, 0, 0.055).ry(-0.55);
  b.use(blk, '#2a2c30');
  b.box(0, 0, 0, 0.06, 0.008, 0.1, { r: 0.002 });
  b.use(steel, '#b9bcb8');
  b.push().t(0, 0.035, -0.012).rx(0.6);
  b.tube(
    Array.from({ length: 100 }, (_, k) => [
      Math.cos(k * 0.5) * (0.011 + k * 0.00006),
      Math.sin(k * 0.5) * (0.011 + k * 0.00006),
      -0.045 + k * 0.0009,
    ]),
    0.0011,
    4,
  );
  b.bar(0, 0, -0.075, 0, 0, 0.03, 0.0024, 8);
  b.use(blk, '#c2502c');
  b.cyl(0, 0, 0, 0.001, 0.001, 0.001, 4);
  b.push()
    .t(0, 0, 0.055)
    .rx(PI / 2);
  b.lathe(
    0,
    0,
    0,
    [
      [0.005, 0],
      [0.0105, 0.004],
      [0.0095, 0.03],
      [0.0115, 0.075],
      [0.007, 0.092],
      [0.0001, 0.094],
    ],
    16,
  );
  b.pop();
  w.obj.tip = b.world(0, 0, -0.078);
  b.pop();
  b.pop();
  w.obj.smoke = smoke(w, w.obj.tip.x, w.obj.tip.y - 0.002, w.obj.tip.z, 0.14, 0.36);
  /* the lamp */
  const lx = -0.2,
    ly = 0.36,
    lz = -0.02,
    en = mat(null, { rough: 0.35, side: THREE.DoubleSide, key: 'title-enamel', env: 1.2 });
  b.use(steel, '#8f8f88');
  b.tube(
    [
      [-0.36, 0, -0.2],
      [-0.38, 0.16, -0.22],
      [-0.36, 0.34, -0.18],
      [-0.29, 0.445, -0.1],
      [lx, ly + 0.07, lz],
    ],
    0.006,
    8,
  );
  b.push().t(lx, ly, lz).rz(0.5).rx(0.3);
  b.use(en, '#b4532c');
  b.lathe(
    0,
    0,
    0,
    [
      [0.068, -0.012],
      [0.066, 0.01],
      [0.05, 0.045],
      [0.026, 0.062],
      [0.02, 0.085],
      [0.001, 0.088],
    ],
    28,
  );
  const lp = b.world(0, 0.008, 0);
  b.pop();
  const bu = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), glow('#ffd49a', 10));
  bu.position.copy(lp);
  w.scene.add(bu);
  const hl = halo('#ffc27a', 0.34, 0.75);
  hl.position.copy(lp);
  w.scene.add(hl);
  w.obj.lamp = lp;
  w.key = { p: lp.clone(), t: V(0.05, 0.04, -0.08), c: '#ffd09a', i: 1.5, ang: 0.95, r: 2.4 };
  w.light(-0.08, 0.3, 0.14, '#ffbe80', 0.1, 1.2, {});
  w.light(0.6, 0.5, -0.4, '#4a70c0', 0.22, 2, {});
  w.obj.look = [0, 0.3, 0.5, 0, 0.05, -0.05];
}

// ---- Vic: the studio door at the station, the lamp over it, and somebody awake on the other side
export const BOOTH: Env = {
  hemi: { s: '#4a4a66', g: '#1c1410', i: 0.36 },
  fog: { c: '#14101a', d: 0.004, max: 0.4 },
  env: 0.36,
  rim: '#3a3448',
  amb: 'none',
  interior: true,
  post: { exposure: 1.05, bloom: 0.62, sat: 1.06, contrast: 1.07, shadow: '#7a7690', high: '#9c8868', vig: 0.6 },
};
export function booth(w: World, later = false) {
  const b = w.b;
  w.env = BOOTH;
  const brass = mat(null, { rough: 0.28, metal: 0.85, env: 1.3, key: 'title-brass' }),
    gloss = mat('wood', { rough: 0.5, bump: 0.35 });
  b.use(mat('panel', { rough: 0.6 }), '#8a5c38');
  b.box(-1.6, 0, -0.08, 2.2, 2.7, 0.08);
  b.box(1.6, 0, -0.08, 2.2, 2.7, 0.08);
  b.box(0, 2.1, -0.08, 1.02, 0.6, 0.08);
  b.use(mat('ceiling'), '#c8bca0');
  b.box(-1.14, 0.95, 0.0, 0.92, 0.92, 0.02);
  b.use(gloss, '#4a2c1c');
  for (const s of [1, -1]) b.box(s * 0.535, 0, 0.0, 0.11, 2.14, 0.06, { r: 0.008 });
  b.box(0, 2.08, 0.0, 1.18, 0.11, 0.06, { r: 0.008 });
  /* the door */
  b.use(gloss, '#35605e');
  b.box(0, 0.01, -0.03, 0.94, 2.06, 0.05);
  b.use(gloss, '#2b4f4e');
  for (const s of [1, -1]) b.box(s * 0.205, 0.16, -0.004, 0.33, 0.86, 0.008, { r: 0.004 });
  /* its window: two panes, warm behind them, and the shadow of a head with earphones on */
  const face = paint('title-vic', 256, 256, (g, W, H) => {
    const q = g.createRadialGradient(150, 96, 10, 128, 128, 190);
    q.addColorStop(0, '#ffe0a0');
    q.addColorStop(0.4, '#f0a24e');
    q.addColorStop(1, '#6a2c16');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.filter = 'blur(5px)';
    g.fillStyle = 'rgba(38,16,14,.94)';
    g.beginPath();
    g.ellipse(112, 176, 56, 64, 0, 0, TAU);
    g.fill();
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU;
      g.beginPath();
      g.arc(112 + Math.cos(a) * 54, 160 + Math.sin(a) * 52, 20, 0, TAU);
      g.fill();
    }
    g.fillRect(40, 226, 150, 40);
    g.lineWidth = 11;
    g.strokeStyle = 'rgba(30,12,12,.95)';
    g.beginPath();
    g.arc(112, 158, 76, PI * 1.08, PI * 1.92);
    g.stroke();
    g.beginPath();
    g.ellipse(184, 172, 17, 25, 0, 0, TAU);
    g.fill();
    g.filter = 'none';
    /* pebbled glass */
    const r = rng(9);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,236,190,.06)' : 'rgba(40,14,8,.07)';
      g.beginPath();
      g.arc(r() * W, r() * H, r.r(2, 6), 0, TAU);
      g.fill();
    }
  });
  b.use(gloss, '#4a2c1c');
  b.box(0, 1.46, 0.0, 0.46, 0.46, 0.022, { r: 0.006 });
  b.use(glow('#ffffff', 0.92, { map: face }));
  b.pic(0, 1.69, 0.0235, 0.38, 0.38);
  /* the name: a card in a brass holder. The one behind it is older */
  const card = paint('title-card', 1024, 330, (g, W, H) => {
    g.fillStyle = '#efe5cb';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#2a1d16';
    fit(g, 'Vic Sorensen', W / 2, H * 0.44, W * 0.86, 170, F.cp, 700);
    g.font = `700 52px ${F.cp}`;
    g.fillStyle = '#8c3a24';
    g.textAlign = 'center';
    g.fillText('midnight to six', W / 2, H * 0.79);
    age(g, W, H, 0.6, 5);
  });
  card.anisotropy = 8;
  b.use(brass, '#c9a250');
  b.box(0, 1.225, 0.0, 0.36, 0.128, 0.006, { r: 0.002 });
  b.use(mat(null, { map: card, rough: 0.85, key: 'title-card', decal: true }));
  b.pic(0, 1.289, 0.0064, 0.33, 0.1064);
  b.use(brass, '#d8b262');
  b.box(0, 1.227, 0.006, 0.36, 0.01, 0.005, { r: 0.002 });
  for (const s of [1, -1]) {
    b.box(s * 0.174, 1.227, 0.006, 0.012, 0.122, 0.005, { r: 0.002 });
    for (const y of [1.238, 1.34]) b.sphere(s * 0.174, y, 0.0125, 0.0035, 0.0035, 0.002, 8, 6);
  }
  w.obj.card = V(0, 1.29, 0.01);
  /* a strip of tape under it, in her own hand */
  const tape = paint('title-knock' + later, 512, 96, (g, W, H) => {
    g.fillStyle = '#e2d3a4';
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.2)';
    for (let i = 0; i < W; i += 6) g.fillRect(i, 0, 2, H);
    g.fillStyle = '#26221e';
    fit(g, later ? 'it’s open. it always was' : 'knock like you mean it', W / 2, H * 0.54, W * 0.9, 50, F.mk);
  });
  b.use(mat(null, { map: tape, rough: 0.8, key: 'title-knock', decal: true }));
  b.push()
    .t(0.012, 1.165, 0.0012 - 0.004)
    .rz(-0.025);
  b.pic(0, 0, 0.0035, 0.21, 0.036);
  b.pop();
  b.use(brass, '#c9a250');
  b.sphere(0.395, 1.0, 0.05, 0.032, 0.032, 0.026, 18, 12);
  b.cyl(0.395, 1.0, 0.0, 0.012, 0.012, 0.0, 12);
  b.bar(0.395, 1.0, 0, 0.395, 1.0, 0.045, 0.011, 12);
  b.box(0.355, 0.9, -0.002, 0.08, 0.2, 0.006, { r: 0.003 });
  /* a lamp in a cage */
  const lx = -0.2,
    ly = 2.02,
    lz = 0.22;
  b.use(mat(null, { rough: 0.5, metal: 0.6, key: 'title-cage' }), '#5a5f5c');
  b.push().t(lx, 2.2, 0.06).rx(0.62);
  b.cyl(0, -0.02, 0, 0.06, 0.05, 0.05, 18);
  b.pop();
  b.tube(
    [
      [lx, 2.2, 0.0],
      [lx, 2.22, 0.12],
      [lx, 2.16, 0.2],
      [lx, ly + 0.09, lz],
    ],
    0.012,
    8,
  );
  b.cyl(lx, ly + 0.055, lz, 0.034, 0.026, 0.045, 16);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3,
      P: number[][] = [];
    for (let k = 0; k <= 8; k++) {
      const v = k / 8,
        R = 0.056 * Math.sin(Math.min(1, 0.45 + v * 0.75) * PI * 0.5 * (v > 0.75 ? 1 - (v - 0.75) * 2.6 : 1));
      P.push([lx + Math.cos(a) * R, ly + 0.06 - v * 0.135, lz + Math.sin(a) * R]);
    }
    b.tube(P, 0.0022, 5, false);
  }
  for (const y of [0.028, -0.024])
    b.tube(
      Array.from({ length: 21 }, (_, k) => [lx + Math.cos((k / 20) * TAU) * 0.056, ly + y, lz + Math.sin((k / 20) * TAU) * 0.056]),
      0.0022,
      5,
      false,
    );
  const lp = V(lx, ly, lz);
  const bu = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), glow('#ffc887', 10));
  bu.position.copy(lp);
  w.scene.add(bu);
  const hl = halo('#ffb566', 0.62, 0.85);
  hl.position.copy(lp);
  w.scene.add(hl);
  w.obj.lamp = lp;
  w.key = { p: lp.clone().add(V(0, 0.01, 0.0)), t: V(0.02, 1.25, 0), c: '#ffc58a', i: 5.2, ang: 1.0, r: 4 };
  w.light(lx, ly - 0.02, lz + 0.1, '#ffb870', 0.7, 3.4, {});
  w.light(0, 1.7, 0.35, '#ffa050', 0.16, 1.4, {});
  w.light(0.9, 1.4, 1.3, '#5a64a8', 0.5, 3.5, {});
  const mo = new Moths(9, { size: 0.026, glow: 0.3, c: '#ffe2b0' }).centres([lp], 9);
  w.scene.add(mo.mesh);
  w.obj.look = [0, 1.5, 1, 0, 1.4, 0];
}
