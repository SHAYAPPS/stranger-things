// What the three parts of the dam have in common.
import * as THREE from 'three';
import { World, Env } from '../../core/world';
import { PI, rng, TAU } from '../../core/util';
import { mat, glow, U, FOG_PARS } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { paint } from '../../kit/signs';
import { air, metalM, softM } from '../works/kit';
import type { Dials, Leds, Paper, Plan } from '../works/kit';
export type DamV = 'inside' | 'shaft' | 'gate';
/** what every part of the building needs while it is being put together */
export interface Ctx {
  w: World;
  b: Builder;
  O: Record<string, any>;
  leds: Leds;
  dials: Dials;
  paper: Paper;
  plan: Plan;
}
/** air, colors and sound indoors */
export const inEnv = (o: any = {}): Env => ({
  ...air({ cold: 0.4, floors: [0] }),
  interior: true,
  bg: '#060908',
  fog: { c: '#0e1714', d: 0.016, max: 0.85 },
  hemi: { s: '#98a49c', g: '#5e5444', i: 1.15 },
  face: 0.8,
  env: 0.5,
  rim: '#2c463e',
  amb: 'dam',
  surface: 'concrete',
  post: { stock: 'works', exposure: 1.24, bloom: 0.55, sat: 1.0, shadow: '#74807c', high: '#948868', vig: 0.52 },
  ...o,
});
/** Concrete as it came out of the boards, and as it was cast. Both are dark gray by nature: `raw` makes a tint light enough that a lamp has something to shine on */
export const conM = () => mat('concrete', { bump: 0.5 }),
  boardM = () => mat('formwork', { bump: 0.4 }),
  raw = (c: string, k = 1.9) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
/** yellow and black */
export const haz = (w: number) =>
  paint('haz' + w, 256, 32, (g, a, h) => {
    g.fillStyle = '#d9a82a';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#1c1a16';
    for (let i = -1; i < 9; i++) {
      g.beginPath();
      g.moveTo(i * 32, h);
      g.lineTo(i * 32 + 16, h);
      g.lineTo(i * 32 + 40, 0);
      g.lineTo(i * 32 + 24, 0);
      g.fill();
    }
  });
/** a lamp behind a wire basket */
export const bulkhead = (w: World, x: number, y: number, z: number, yaw: number, o: any = {}) => {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('metal'), '#6a746c');
  b.box(0, -0.09, 0.03, 0.3, 0.18, 0.06, { r: 0.01 });
  const q = new Builder();
  q.M.copy(b.M);
  q.use(glow(o.c || '#ffc47a', 4));
  q.sphere(0, 0, 0.08, 0.12, 0.065, 0.05, 12, 8);
  const g = q.build(w.scene);
  b.use(mat('metal'), '#3a423c');
  for (const s of [-0.07, 0, 0.07])
    b.tube(
      [
        [s, -0.08, 0.06],
        [s, -0.05, 0.15],
        [s, 0.05, 0.15],
        [s, 0.08, 0.06],
      ],
      0.006,
      5,
      false,
    );
  const l = w.light(0, 0, 0.3, o.c || '#ffc47a', o.i ?? 9, o.r ?? 6.5, { mesh: g.children as any, tag: o.tag, fl: o.fl });
  b.pop();
  return l;
};
/** many of them with one switch: each entry is x, y, z, yaw */
export function bulkheads(
  w: World,
  l: number[][],
  o: { c?: string; i?: number; r?: number; tag?: string; fl?: any; k?: number; on?: boolean; pri?: number } = {},
) {
  const b = w.b,
    c = o.c || '#ffc47a',
    q = new Builder(),
    out = [] as ReturnType<World['light']>[];
  q.use(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(o.k ?? 3.4) }));
  for (const [x, y, z, yaw] of l) {
    b.push().t(x, y, z).ry(yaw);
    b.use(mat('metal', { rough: 0.8 }), '#6a746c');
    b.box(0, -0.09, 0.03, 0.3, 0.18, 0.06, { r: 0.01 });
    b.col('#3a423c');
    for (const s of [-0.07, 0, 0.07]) {
      b.box(s, -0.075, 0.145, 0.008, 0.15, 0.008);
      for (const v of [1, -1]) b.box(s, v * 0.075 - 0.004, 0.1, 0.008, 0.008, 0.09);
    }
    q.M.copy(b.M);
    q.sphere(0, 0, 0.08, 0.12, 0.065, 0.05, 12, 8);
    const d = w.light(0, 0, 0.3, c, o.i ?? 9, o.r ?? 6.5, { tag: o.tag, fl: o.fl, pri: o.pri });
    d.on = o.on !== false;
    b.pop();
    out.push(d);
  }
  if (out.length) out[0].mesh = q.build(w.scene).children as THREE.Mesh[];
  return out;
}
const NOISE = /* glsl */ `
float h2(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
/** water coming down behind a window, lit from below. x,y,z: the middle of it, facing yaw */
export function falling(w: World, x: number, y: number, z: number, yaw: number, W: number, H: number) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.ShaderMaterial({
      uniforms: { ...U, uS: { value: new THREE.Vector2(W, H) }, uP: { value: 1 } },
      vertexShader:
        'varying vec2 vQ;varying vec3 vWP;uniform vec2 uS;void main(){vQ=uv*uS;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec2 vQ;varying vec3 vWP;uniform vec2 uS;uniform float uTime,uP;${NOISE}${FOG_PARS}
       void main(){vec2 p=vQ;float t=uTime;p.x+=.05*sin(p.y*2.+t*.7);
        float a=n2(vec2(p.x*7.,p.y*.9+t*5.2)),b=n2(vec2(p.x*17.+3.,p.y*1.7+t*7.4)),c=n2(vec2(p.x*38.,p.y*4.+t*9.)),d=n2(vec2(p.x*1.6+9.,p.y*.35+t*2.6));
        float f=smoothstep(.42,.95,a*.5+b*.32+c*.18+d*.22);float up=max(0.,1.-p.y/uS.y);
        vec3 q=mix(vec3(.015,.05,.06),vec3(.62,.86,.86),f*(.35+.75*up));q+=vec3(.10,.22,.22)*pow(up,2.);q+=vec3(.9,1.,.95)*pow(max(b*c,0.),6.)*2.*up;
        gl_FragColor=vec4(fogApply(q*uP*1.15,vWP),1.);}`,
    }),
  );
  m.position.set(x, y, z);
  m.rotation.y = yaw;
  w.scene.add(m);
  return m;
}
/** the light such water throws on floors and walls. f draws the faces: uv in meters, color = how strong */
export function rippling(w: World, f: (b: Builder) => void, col = '#a4c8be') {
  const m = new THREE.ShaderMaterial({
      uniforms: { ...U, uC: { value: new THREE.Color(col) }, uP: { value: 1 } },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      /* no factor: a floor seen from far away would come forward so much that it shines through walls */
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -4,
      vertexShader:
        'varying vec2 vQ;varying float vK;varying vec3 vWP;void main(){vQ=uv;vK=color.r;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec2 vQ;varying float vK;varying vec3 vWP;uniform vec3 uC;uniform float uTime,uP;
       /* five waves run over the pane and bend the light. It is bright where they push it together: one over how much they spread it */
       vec3 wv(vec2 p,vec2 k,float w){return vec3(k*k,k.x*k.y)*sin(dot(k,p)+w)/dot(k,k);}
       void main(){float t=uTime*.8;vec2 p=vQ;p.x+=.30*sin(p.y*1.1+t*.31)+.17*sin(p.y*2.3-t*.23+1.3);p.y+=.26*sin(p.x*1.3-t*.27+2.)+.13*sin(p.x*2.9+t*.19);
        vec3 h=wv(p,vec2(3.1,-6.3),2.3*t)+wv(p,vec2(-5.2,-5.),1.9*t)+wv(p,vec2(7.9,-3.1),2.9*t)+wv(p,vec2(1.3,8.7),-3.1*t)+wv(p,vec2(-9.4,2.2),2.2*t);h*=.42;
        float d=abs((1.-h.x)*(1.-h.y)-h.z*h.z),c=clamp((1./(d+.32)-.45)*.42,0.,1.2);gl_FragColor=vec4(uC*(c*.34+.02)*vK*uP,1.);}`,
    }),
    b = new Builder();
  b.use(m);
  f(b);
  const g = b.build(w.scene);
  for (const q of g.children as THREE.Mesh[]) {
    q.castShadow = q.receiveShadow = false;
    q.renderOrder = 3;
  }
  return m;
}
/** Windows into the turbines. A lamp behind the glass blinks as fast as the shaft turns, so the painted arrow stands still, or nearly. l: x, y, z, yaw, radius, how fast it seems to creep */
export function portholes(w: World, l: number[][]) {
  const m = new THREE.ShaderMaterial({
      uniforms: { ...U, uK: { value: l.map(() => 1) } },
      vertexColors: true,
      vertexShader:
        'varying vec2 vQ;varying vec3 vC,vWP;void main(){vQ=uv;vC=color;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec2 vQ;varying vec3 vC,vWP;uniform float uTime,uK[${l.length}];${FOG_PARS}
       void main(){vec2 p=vQ;float r=length(p);if(r>1.)discard;int i=int(vC.g+.5);float k=uK[i];float x=p.x/.62;vec3 c=vec3(.10,.045,.012)*(1.2-r);
        if(abs(x)<1.){float a=asin(clamp(x,-1.,1.)),sh=.25+.75*pow(max(cos(a),0.),.8);float g=.72+.06*sin(p.y*60.);c=vec3(.62,.38,.18)*sh*sh*g;
         float q=a-uTime*vC.r;q=mod(q+3.14159,6.28318)-3.14159;float ar=step(abs(q),.17)*step(p.y,.22)*step(-.6,p.y)+step(.22,p.y)*step(abs(q),.42*(.62-p.y)/.40)*step(p.y,.62);c=mix(c,vec3(1.,.93,.76)*sh,clamp(ar,0.,1.));}
        c*=.93+.07*sin(uTime*24.);c*=(1.-smoothstep(.86,1.,r))*k;gl_FragColor=vec4(fogApply(c+vec3(.01),vWP),1.);}`,
    }),
    q = new Builder(),
    b = w.b;
  q.use(m);
  l.forEach(([x, y, z, yaw, R, v], i) => {
    b.push().t(x, y, z).ry(yaw);
    b.use(mat(null, { rough: 0.2, metal: 0.95 }), '#c8a458');
    b.push().rx(PI / 2);
    b.cyl(0, 0, 0, R * 1.32, R * 1.32, 0.035, 28, { cap: false });
    b.cyl(0, 0.035, 0, R * 1.32, R * 1.02, 0.02, 28, { cap: false });
    b.cyl(0, -0.02, 0, R * 1.0, R * 1.02, 0.075, 28, { cap: false });
    b.pop();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + 0.2;
      b.sphere(Math.sin(a) * R * 1.17, Math.cos(a) * R * 1.17, 0.05, 0.016, 0.016, 0.012, 6, 5);
    }
    q.M.copy(b.M);
    q.tint.setRGB(v, i, 0);
    q.quad([-R, -R, 0.02], [R, -R, 0.02], [R, R, 0.02], [-R, R, 0.02], [-1, -1, 1, -1, 1, 1, -1, 1]);
    b.pop();
  });
  const g = q.build(w.scene);
  for (const c of g.children as THREE.Mesh[]) c.castShadow = false;
  return m;
}
/** a laundry cart: canvas in a steel frame, on four wheels. Along x */
export function cart(b: Builder, x: number, z: number, yaw: number, col = '#cfc4a4', full = true) {
  b.push().t(x, 0, z).ry(yaw);
  b.use(metalM(), '#6a706a');
  for (const sx of [1, -1])
    for (const sz of [1, -1]) {
      b.bar(sx * 0.5, 0.08, sz * 0.3, sx * 0.53, 0.94, sz * 0.33, 0.014, 6);
      b.cyl(sx * 0.5, 0.0, sz * 0.3, 0.045, 0.045, 0.08, 8);
    }
  for (const q of [0.14, 0.93]) {
    for (const s of [1, -1]) {
      b.bar(-0.53, q, s * 0.325, 0.53, q, s * 0.325, 0.013, 6);
      b.bar(s * 0.52, q, -0.33, s * 0.52, q, 0.33, 0.013, 6);
    }
  }
  b.use(softM(), col);
  b.surf(
    20,
    5,
    (u, v) => {
      const a = u * TAU,
        s = Math.sin(a),
        c = Math.cos(a),
        k = Math.max(Math.abs(s), Math.abs(c)),
        q = 1 - 0.12 * Math.sin(v * PI);
      return [(s / k) * (0.44 + 0.06 * v) * q, 0.15 + v * 0.76, (c / k) * (0.26 + 0.05 * v) * q];
    },
    { closed: true, us: 3, vs: 1 },
  );
  if (full) {
    const r = rng(Math.round(x * 7 + z * 3));
    for (let i = 0; i < 7; i++) {
      b.col(['#e8e2d0', '#7a8f9a', '#dcd4bc', '#5f7f8a', '#e8e2d0', '#c88a5a', '#e4dcc8'][i]);
      b.sphere(r.r(-0.32, 0.32), 0.86 + r() * 0.08, r.r(-0.14, 0.14), 0.19, 0.1, 0.14, 8, 5);
    }
  }
  b.solid(0, 0, 0, 1.08, 0.95, 0.68, { nocam: true });
  b.pop();
}
/** A place to hide, and more about it than the game asks for today: what kind it is, where the eyes are, what shuts behind you */
export const hide = (w: World, x: number, z: number, yaw: number, low: boolean, kind: 'under' | 'in' | 'behind', o: any = {}) =>
  w.hide(x, z, yaw, low, { kind, ...o });
