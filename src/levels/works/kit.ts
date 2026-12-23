// What the three workplaces share: the radio station, the archive and the dam.
// Hundreds of small lamps, dials and papers in one draw call each, rooms that know their doors, and one shadow for everything that stands still.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat, patch, U, FOG_PARS } from '../../gfx/materials';
import { haloTex, poolTex } from '../../gfx/fx';
import { RECIPES } from '../../gfx/textures';
import { paint, fit, F } from '../../kit/signs';
import * as N from '../../kit/int';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { VOICE } from '../../actors/cast';
import { ui } from '../../ui/ui';
import type { Dir } from '../../story/director';
import { clamp, damp, PI, rng, TAU, V } from '../../core/util';
import type { World, LightDef } from '../../core/world';
type G2 = CanvasRenderingContext2D;
// ---------------------------------------------------------------- materials that several things share
/* Steel that somebody paints every other year: the skin a roller leaves, one coat a shade off the next, a few scuffs */
const steel = {
  tile: 2,
  bump: 0.2,
  res: 512,
  half: true,
  g: `float f=fb(u,150.,2),g=fb(u,vec2(7.,110.),3),b=fb(u,3.,5),q=fb(u+.37,40.,4)*.72+.28*fb(u+.6,5.,3),sc=ss(.80,.87,fb(u+.2,vec2(5.,150.),3)),ch=ss(.775,.795,q);
   vec3 c=vec3(.82)*(.86+.12*b+.05*g)*(1.-.16*sc);c=mix(c,vec3(.42,.36,.29),ch*.7);return S(c,f*.10+g*.05-ch*.10,.40+.22*b+.10*g+.2*ch,0.);`,
};
RECIPES.steel ??= steel;
export const paintM = () => mat(null, { rough: 0.55, key: 'ipaint' }),
  darkM = () => mat(null, { rough: 0.45, key: 'iblack' }),
  chromeM = () => mat(null, { rough: 0.2, metal: 0.95 }),
  aluM = () => mat(null, { rough: 0.4, metal: 0.55, key: 'alu' }),
  metalM = () => mat('steel', { rough: 0.9 }),
  /** the same after thirty years without a brush: flaked down to the rust, in patches as big as a hand. For what nobody looks after */
  wornM = () => mat('metal', { rough: 0.8, bump: 0.6 }),
  woodM = () => mat('wood', { rough: 0.72, bump: 0.4 }),
  clothM = () => mat('fabric', { rough: 1, bump: 0.6 }),
  /** cotton, canvas, felt: cloth whose threads nobody can count from here */
  softM = () => mat(null, { rough: 1, key: 'soft' }),
  paneM = () => mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.2, env: 2.2, key: 'iglass' });
/** For the picture as `docs/handbook/graphics.md` describes it: how cold a place is (breath), and at which heights its floors lie. Until that is in the game nobody reads it */
export const air = (o: { cold?: number | ((p: { x: number; z: number }) => number); floors?: number[] }): object => o;
// ---------------------------------------------------------------- little lamps
/** Every indicator lamp of a place in one draw call. Lamps sit in groups 0..15 that are switched together: `set(2, 0)`. */
export class Leds {
  k = new Float32Array(16).fill(1);
  m: THREE.ShaderMaterial;
  constructor() {
    this.m = new THREE.ShaderMaterial({
      uniforms: { ...U, uK: { value: this.k } } as any,
      vertexColors: true,
      vertexShader: `uniform float uK[16],uTime;varying vec3 vC,vWP;
       void main(){int g=int(uv.x);float r=fract(uv.x)*40.,k=uK[g];
        if(r>20.)k*=.12+.88*step(.5,fract(sin(floor(uTime*(r-20.)+uv.y*17.)*12.9898+uv.y*78.233)*43758.5453));
        else if(r>.4)k*=.08+.92*step(0.,sin(uTime*r+uv.y*6.2831));
        vC=color*(.025+.975*k);vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 vC,vWP;${FOG_PARS}void main(){gl_FragColor=vec4(fogApply(vC,vWP),1.);}`,
    });
  }
  /** one lamp facing +z. k: brightness, g: group, r: blinks so many times (above 20: chatters like a relay), ph: 0..1 out of step */
  put(
    b: Builder,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    col: any,
    k = 2.4,
    o: { g?: number; r?: number; ph?: number; d?: number } = {},
  ) {
    const c = b.cast;
    b.cast = false;
    b.use(this.m, col);
    b.tint.multiplyScalar(k);
    const u = (o.g ?? 0) + (o.r ?? 0) / 40 + 0.0004,
      v = o.ph ?? 0,
      d = o.d ?? 0.004,
      X = w / 2,
      Y = h / 2;
    const q = (p: number[][], n: number[]) => {
      const i = p.map((a) => b.v(x + a[0], y + a[1], z + a[2], n[0], n[1], n[2], u, v));
      b.tri(i[0], i[1], i[2]);
      b.tri(i[0], i[2], i[3]);
    };
    q(
      [
        [-X, -Y, d],
        [X, -Y, d],
        [X, Y, d],
        [-X, Y, d],
      ],
      [0, 0, 1],
    );
    if (d > 0.002)
      for (const [ax, ay, bx, by, nx, ny] of [
        [X, -Y, X, Y, 1, 0],
        [-X, Y, -X, -Y, -1, 0],
        [X, Y, -X, Y, 0, 1],
        [-X, -Y, X, -Y, 0, -1],
      ])
        q(
          [
            [ax, ay, d],
            [ax, ay, 0],
            [bx, by, 0],
            [bx, by, d],
          ],
          [nx, ny, 0],
        );
    b.cast = c;
  }
  set(g: number, k: number) {
    this.k[g] = k;
  }
}
// ---------------------------------------------------------------- dials
const DIAL = /* glsl */ `
uniform float uLv[48];uniform float uPow,uClk;
float sg_(vec2 p,vec2 a,vec2 b){vec2 d=b-a,q=p-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float ln_(float d,float w){float e=min(fwidth(d),.08)+1e-4;return 1.-smoothstep(w-e*.6,w+e*.6,d);}
vec4 dial(vec2 u,vec3 c){int ch=int(c.r+.5);float L=uLv[ch],st=c.g,sd=c.b,em=0.;vec3 col;
 if(st<.5){vec2 p=(u-.5)*vec2(1.6,1.),pv=vec2(0.,-.66),q=p-pv;float r=length(q),a=atan(q.x,q.y),i=step(abs(a),.74);
  col=mix(vec3(1.,.80,.46),vec3(1.,.60,.24),smoothstep(.1,.95,length(p)));
  float tk=abs(fract((a+.74)/1.48*10.+.5)-.5)*.148*r;
  col=mix(col,vec3(.75,.10,.04),step(.30,a)*step(a,.74)*ln_(abs(r-.93),.022));
  col=mix(col,vec3(.16,.08,.02),i*max(ln_(abs(r-.90),.010),step(.90,r)*step(r,1.)*ln_(tk,.008)));
  float na=mix(-.74,.74,L);vec2 d=vec2(sin(na),cos(na));col=mix(col,vec3(.07,.03,.01),ln_(sg_(p,pv,pv+d*.99),.012));em=uPow*.7;}
 else if(st<2.5){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.x,p.y);bool n=st>1.5;
  vec3 ik=n?vec3(.50,1.,.58):vec3(.06,.05,.04);col=n?vec3(.016,.018,.018):vec3(.86,.83,.74);
  float i=step(abs(a),2.37),t=(a+2.36)/4.72,bg=abs(fract(t*6.+.5)-.5)/6.*4.72*r,sm=abs(fract(t*30.+.5)-.5)/30.*4.72*r;
  float ink=i*max(step(.56,r)*step(r,.80)*ln_(bg,.030),step(.68,r)*step(r,.80)*ln_(sm,.012));
  if(sd>.5)col=mix(col,vec3(.80,.12,.05),step(sd-1.,t)*step(t,1.)*ln_(abs(r-.74),.05));
  col=mix(col,ik,ink);float na=mix(-2.36,2.36,L);vec2 d=vec2(sin(na),cos(na));float nd=ln_(sg_(p,-d*.18,d*.70),.028);
  col=mix(col,n?ik:vec3(.10,.06,.05),nd);col=mix(col,vec3(.09),ln_(r,.11));float rim=smoothstep(.86,.885,r);col=mix(col,vec3(.05),rim);
  em=n?1.05*max(ink,nd)*(1.-rim):.30*uPow*(1.-rim);}
 else if(st<3.5){float y=(u.y-.08)/.84,tk=abs(fract(y*10.+.5)-.5)/10.,w=mod(floor(y*10.+.5),5.)<.5?.55:.34;col=vec3(.90,.86,.74);
  col=mix(col,vec3(.07),step(u.x,w)*step(-.01,y)*step(y,1.01)*ln_(tk,.007));col=mix(col,vec3(.85,.12,.05),ln_(abs(u.y-(.08+.84*L)),.014)*step(.28,u.x));em=.6*uPow;}
 else if(st<4.5){vec2 p=u*vec2(3.,1.);float x=p.x+uTime*.03*uPow+sd*7.;col=vec3(.92,.88,.74);vec2 g=abs(fract(vec2(x,p.y)*8.+.5)-.5)/8.;
  col=mix(col,vec3(.42,.66,.54),.5*ln_(min(g.x,g.y),.004));float k=fract(x*.43),f=.5+.13*sin(x*2.3+sd)+.03*sin(x*19.)+.27*exp(-k*9.)*sin(k*150.);
  col=mix(col,vec3(.55,.06,.10),step(u.x,.93)*ln_(abs(p.y-f)/(1.+min(fwidth(f)/max(fwidth(x),1e-5),14.)),.0075));em=.42*uPow;}
 else{vec2 p=(u-.5)*2.;float r=length(p),a=fract(atan(p.x,p.y)/6.28318+1.),b=abs(fract(a*12.+.5)-.5)/12.*6.283*r,s=abs(fract(a*60.+.5)-.5)/60.*6.283*r;col=vec3(.90,.86,.76);
  col=mix(col,vec3(.05),max(step(.64,r)*step(r,.86)*ln_(b,.030),step(.78,r)*step(r,.86)*ln_(s,.012)));
  float T=sd>.5?sd:uClk;float h=T/43200.*6.28318,m=T/3600.*6.28318,k=floor(T)/60.*6.28318;vec2 H=vec2(sin(h),cos(h)),M=vec2(sin(m),cos(m)),S=vec2(sin(k),cos(k));
  col=mix(col,vec3(.05),max(ln_(sg_(p,-H*.1,H*.46),.05),ln_(sg_(p,-M*.12,M*.72),.036)));col=mix(col,vec3(.72,.09,.04),max(ln_(sg_(p,-S*.2,S*.80),.014),ln_(r,.05)));
  col=mix(col,vec3(.05),smoothstep(.90,.925,r));em=.10*(1.-step(.9,r));}
 return vec4(col,em);}
`;
/** Every meter, gauge, clock and chart recorder of a place in one draw call. Needles 0..47: `set(3, 0.7)`. Clocks really run: `time(1, 14)`. */
export class Dials {
  lv = new Float32Array(48).fill(0.2);
  want = new Float32Array(48).fill(0.3);
  wob = new Float32Array(48).fill(0.015);
  pow = { value: 1 };
  clk = { value: 0 };
  run = 1;
  m: THREE.MeshStandardMaterial;
  constructor(w: World) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0 });
    patch(m, {});
    const base = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.defines = { ...m.defines, USE_UV: '' };
    m.onBeforeCompile = (s, r) => {
      base.call(m, s, r);
      s.uniforms.uLv = { value: this.lv };
      s.uniforms.uPow = this.pow;
      s.uniforms.uClk = this.clk;
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', DIAL + 'void main() {')
        .replace('#include <color_fragment>', 'vec4 dl_=dial(vUv,vColor.rgb);diffuseColor.rgb=dl_.rgb;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=dl_.rgb*dl_.a;');
    };
    m.customProgramCacheKey = () => key + 'dials';
    m.userData.own = true;
    this.m = m;
    w.ups.push((dt, t) => {
      for (let i = 0; i < 48; i++)
        this.lv[i] = damp(
          this.lv[i],
          clamp(this.want[i] + this.wob[i] * Math.sin(t * (7 + i * 1.3) + i) * Math.sin(t * (3.1 + i * 0.37)), 0, 1.02),
          9,
          dt,
        );
      this.clk.value = (this.clk.value + dt * this.run) % 86400;
    });
  }
  /** where a needle wants to be, 0..1, and how nervous it is */
  set(ch: number, v: number, wob?: number) {
    this.want[ch] = v;
    if (wob !== undefined) this.wob[ch] = wob;
  }
  time(h: number, m: number, s = 0) {
    this.clk.value = (h * 3600 + m * 60 + s) % 86400;
  }
  private quad(b: Builder, x: number, y: number, z: number, w: number, h: number, ch: number, st: number, sd: number) {
    const c = b.cast;
    b.cast = false;
    b.use(this.m);
    b.tint.setRGB(ch, st, sd);
    b.pic(x, y, z, w, h);
    b.cast = c;
  }
  private disc(b: Builder, x: number, y: number, z: number, R: number, ch: number, st: number, sd: number, d: number, seg: number) {
    const c = b.cast;
    b.cast = false;
    b.use(this.m);
    b.tint.setRGB(ch, st, sd);
    const m = b.v(x, y, z + d, 0, 0, 1, 0.5, 0.5);
    let p = -1,
      q = -1;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU,
        s = Math.sin(a),
        k = Math.cos(a),
        j = b.v(x + s * R, y + k * R, z + d, 0, 0, 1, 0.5 + s * 0.5, 0.5 + k * 0.5),
        f = b.v(x + s * R, y + k * R, z + d, s, k, 0, 0.5, 1),
        g = b.v(x + s * R, y + k * R, z, s, k, 0, 0.5, 1);
      if (i) {
        b.tri(m, j, p);
        b.tri(q, f, g);
        b.tri(q, g, q + 1);
      }
      p = j;
      q = f;
    }
    b.cast = c;
  }
  /** the warm yellow kind on a sound desk */
  vu(b: Builder, x: number, y: number, z: number, w: number, ch: number) {
    this.quad(b, x, y, z, w, w * 0.62, ch, 0, 0);
  }
  /** round gauge. dark: black with marks that shine by themselves. red: where the red part begins, 0..1 */
  round(b: Builder, x: number, y: number, z: number, R: number, ch: number, o: { dark?: boolean; red?: number; d?: number } = {}) {
    this.disc(b, x, y, z, R, ch, o.dark ? 2 : 1, o.red === undefined ? 0 : 1 + o.red, o.d ?? 0.02, 18);
  }
  /** upright strip with a red pointer */
  edge(b: Builder, x: number, y: number, z: number, w: number, h: number, ch: number) {
    this.quad(b, x, y, z, w, h, ch, 3, 0);
  }
  /** paper that crawls past a pen */
  chart(b: Builder, x: number, y: number, z: number, w: number, seed = 0) {
    this.quad(b, x, y, z, w, w / 3, 0, 4, seed);
  }
  /** a wall clock that runs. at: one that stopped, at that many seconds past noon or midnight */
  clock(b: Builder, x: number, y: number, z: number, R: number, at = 0) {
    this.disc(b, x, y, z, R, 0, 5, at, 0.05, 30);
  }
}
// ---------------------------------------------------------------- paper
export type Sheet = [name: string, w: number, h: number, draw: (g: G2, w: number, h: number) => void];
/** Every notice, form, card and label of a place on one texture, so all paper is one draw call. */
export class Paper {
  at: Record<string, { u: [number, number, number, number]; a: number }> = {};
  t: THREE.Texture;
  m: THREE.MeshStandardMaterial;
  constructor(key: string, W: number, items: Sheet[]) {
    const s = items.slice().sort((a, b) => b[2] - a[2]),
      pos = new Map<Sheet, [number, number]>();
    let x = 2,
      y = 2,
      row = 0;
    for (const i of s) {
      if (x + i[1] + 2 > W) {
        x = 2;
        y += row + 2;
        row = 0;
      }
      pos.set(i, [x, y]);
      x += i[1] + 2;
      row = Math.max(row, i[2]);
    }
    const H = Math.ceil((y + row + 2) / 64) * 64;
    for (const i of s) {
      const [px, py] = pos.get(i)!;
      this.at[i[0]] = { u: [px / W, 1 - (py + i[2]) / H, (px + i[1]) / W, 1 - py / H], a: i[2] / i[1] };
    }
    this.t = paint('paper-' + key, W, H, (g) => {
      for (const i of s) {
        const [px, py] = pos.get(i)!;
        g.save();
        g.translate(px, py);
        g.beginPath();
        g.rect(0, 0, i[1], i[2]);
        g.clip();
        i[3](g, i[1], i[2]);
        g.restore();
      }
    });
    this.m = mat(null, { map: this.t, rough: 0.88, decal: true, key: 'paper-' + key });
  }
  /** upright, facing +z, centred on x,y. rz: hangs crooked. curl: the lower edge stands off the wall */
  pic(
    b: Builder,
    n: string,
    x: number,
    y: number,
    z: number,
    w: number,
    o: { rz?: number; tint?: any; curl?: number; h?: number; m?: THREE.Material } = {},
  ) {
    const { u, a } = this.at[n],
      h = o.h ?? w * a,
      c = b.cast;
    b.cast = false;
    b.use(o.m || this.m, o.tint ?? '#ffffff');
    b.push().t(x, y, z);
    if (o.rz) b.rz(o.rz);
    if (o.curl) {
      const k = 4;
      for (let i = 0; i < k; i++) {
        const f = (q: number) => o.curl! * Math.pow(1 - q, 3),
          p = i / k,
          q = (i + 1) / k,
          v = (t: number) => u[1] + (u[3] - u[1]) * t;
        b.quad(
          [-w / 2, -h / 2 + h * p, f(p)],
          [w / 2, -h / 2 + h * p, f(p)],
          [w / 2, -h / 2 + h * q, f(q)],
          [-w / 2, -h / 2 + h * q, f(q)],
          [u[0], v(p), u[2], v(p), u[2], v(q), u[0], v(q)],
        );
      }
    } else b.pic(0, 0, 0, w, h, u[0], u[1], u[2], u[3]);
    b.pop();
    b.cast = c;
  }
  /** lying on something. Its top points to -z before `yaw` turns it */
  flat(b: Builder, n: string, x: number, y: number, z: number, yaw: number, w: number, tint: any = '#ffffff') {
    const { u, a } = this.at[n],
      h = w * a,
      c = b.cast;
    b.cast = false;
    b.use(this.m, tint);
    b.push().t(x, y, z).ry(yaw);
    b.quad([-w / 2, 0, h / 2], [w / 2, 0, h / 2], [w / 2, 0, -h / 2], [-w / 2, 0, -h / 2], [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]);
    b.pop();
    b.cast = c;
  }
}
/** the ground a sheet is written on: a little uneven, a little brown at the edges */
export const sheet = (g: G2, w: number, h: number, c = '#efe6cf', seed = 1, edge = 0.16) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  const r = rng(seed * 7 + 3);
  for (let i = 0; i < (w * h) / 900; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(90,60,20,.045)';
    g.fillRect(r() * w, r() * h, r.r(2, w * 0.2), r.r(1, 3));
  }
  const q = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.56);
  q.addColorStop(0, 'rgba(110,70,20,0)');
  q.addColorStop(1, `rgba(110,70,20,${edge})`);
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
};
/** several lines, never wider than `w` */
export const write = (
  g: G2,
  l: string[],
  x: number,
  y: number,
  lh: number,
  px: number,
  w: number,
  o: { f?: string; wt?: number; c?: string; al?: CanvasTextAlign; tilt?: number } = {},
) => {
  if (o.c) g.fillStyle = o.c;
  l.forEach((t, i) => {
    if (!t) return;
    g.save();
    g.translate(x, y + i * lh);
    if (o.tilt) g.rotate(o.tilt * Math.sin(i * 2.7 + 1));
    fit(g, t, 0, 0, w, px, o.f || F.cp, o.wt ?? 400, o.al || 'left');
    g.restore();
  });
};
export const rule = (g: G2, x: number, y: number, w: number, c = 'rgba(40,30,20,.45)', lw = 1.5) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + w, y);
  g.stroke();
};
/** a drawing pin, top right corner ready to paint */
export const pin = (g: G2, x: number, y: number, c = '#b8301c', R = 5) => {
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.beginPath();
  g.arc(x + 1.5, y + 2, R, 0, 7);
  g.fill();
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, R, 0, 7);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.5)';
  g.beginPath();
  g.arc(x - R * 0.3, y - R * 0.35, R * 0.3, 0, 7);
  g.fill();
};
// ---------------------------------------------------------------- one shadow, few materials
const SKIP = /^(carpaint|carglass|lens|lensr|hills|line|paper-|acou|map|dial)/;
/** puts things of the same stuff into the same mesh, whatever shade of roughness the furniture maker asked for */
export function tidy(b: Builder) {
  const to: Record<string, () => THREE.Material> = {
    wood: woodM,
    metal: metalM,
    fabric: clothM,
    plaster: () => mat('plaster', { bump: 0.22 }),
    concrete: () => mat('concrete', { bump: 0.5 }),
    matt: paintM,
    satin: darkM,
    chrome: chromeM,
    alu: aluM,
  };
  const kind = (m: any): string | null => {
    if (!m.isMeshStandardMaterial || m.transparent || m.alphaTest || m.polygonOffset || m.side !== THREE.FrontSide || m.userData.own) return null;
    if (m.emissive.r + m.emissive.g + m.emissive.b > 0 || m.envMapIntensity !== 1 || SKIP.test(m.name) || m.color.getHex() !== 0xffffff) return null;
    if (m.map) {
      const k = m.name.split('{')[0];
      return k in to && m.name.startsWith(k + '{') ? k : null;
    }
    return m.metalness > 0.7 ? 'chrome' : m.metalness > 0.25 ? 'alu' : m.roughness > 0.48 ? 'matt' : 'satin';
  };
  const out = new Map<string, any>();
  for (const [key, g] of b.gs) {
    if (!g.i.length) continue;
    const k = kind(g.mat),
      m = k ? to[k]() : g.mat,
      id = k ? k + (g.cast ? 'c' : '') + (g.recv ? 'r' : '') : key,
      o = out.get(id);
    if (!o) {
      g.mat = m;
      out.set(id, g);
      continue;
    }
    const n = o.p.length / 3;
    for (const v of g.p) o.p.push(v);
    for (const v of g.n) o.n.push(v);
    for (const v of g.u) o.u.push(v);
    for (const v of g.c) o.c.push(v);
    for (const v of g.i) o.i.push(v + n);
  }
  b.gs.clear();
  for (const [k, g] of out) b.gs.set(k, g);
}
/** Everything standing still throws its shadow as one mesh, so each light that has shadows costs one call instead of thirty. Glass lets light through, and triangles smaller than `min` square meters are left out: nobody sees the shadow of a knob */
export function castOnce(b: Builder, parent: THREE.Object3D, min = 0.00022, part?: (x: number, z: number) => string) {
  const cs = new Map<string, { p: number[]; ix: number[] }>(),
    q = 4 * min * min;
  for (const g of b.gs.values()) {
    const m = g.mat as any;
    if (!g.cast || !g.i.length || m.isMeshBasicMaterial) continue;
    g.cast = false;
    if (m.transparent) continue;
    const a = g.p,
      tos = new Map<string, Map<number, number>>();
    for (let i = 0; i < g.i.length; i += 3) {
      const [e, f, h] = [g.i[i], g.i[i + 1], g.i[i + 2]],
        ux = a[f * 3] - a[e * 3],
        uy = a[f * 3 + 1] - a[e * 3 + 1],
        uz = a[f * 3 + 2] - a[e * 3 + 2],
        vx = a[h * 3] - a[e * 3],
        vy = a[h * 3 + 1] - a[e * 3 + 1],
        vz = a[h * 3 + 2] - a[e * 3 + 2],
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      if (nx * nx + ny * ny + nz * nz < q) continue;
      const id = part ? part((a[e * 3] + a[f * 3] + a[h * 3]) / 3, (a[e * 3 + 2] + a[f * 3 + 2] + a[h * 3 + 2]) / 3) : '';
      let o = cs.get(id),
        to = tos.get(id);
      if (!o) cs.set(id, (o = { p: [], ix: [] }));
      if (!to) tos.set(id, (to = new Map()));
      for (const i of [e, f, h]) {
        let k = to.get(i);
        if (k === undefined) {
          to.set(i, (k = o.p.length / 3));
          o.p.push(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);
        }
        o.ix.push(k);
      }
    }
  }
  const mt = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  for (const { p, ix } of cs.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    const m = new THREE.Mesh(g, mt);
    m.name = 'shadow';
    m.castShadow = true;
    m.frustumCulled = !!part;
    m.matrixAutoUpdate = false;
    m.renderOrder = -9;
    /* less than nothing: three.js then leaves the picture itself alone, and only the shadow is drawn */
    m.onBeforeRender = () => g.setDrawRange(0, -1);
    m.onBeforeShadow = () => g.setDrawRange(0, Infinity);
    parent.add(m);
  }
}
/**
 * The last line of a level: fewer meshes, one shadow, build. For a place too big for one shadow, `part` says which piece something belongs to (rooms that one lamp
 * reaches together), and `min` how small a triangle may be before its shadow is left out, in square meters.
 */
export function finish(w: World, o: { part?: (x: number, z: number) => string; min?: number } = {}) {
  tidy(w.b);
  castOnce(w.b, w.scene, o.min, o.part);
  return w.build();
}
/** the same for something that has a builder of its own. cast false: throws no shadow at all */
export function pack(b: Builder, parent: THREE.Object3D, cast = true) {
  tidy(b);
  if (cast) castOnce(b, parent);
  const g = b.build(parent);
  if (!cast) for (const m of g.children) m.castShadow = false;
  return g;
}
// ---------------------------------------------------------------- rooms, doors, sound and light
interface Link {
  a: string;
  b: string;
  d?: { a: number };
  k: number;
  see: boolean;
  pane?: boolean;
}
interface KeyAt {
  r: string;
  p: number[];
  t: number[];
  c: any;
  i: number;
  ang: number;
  far: number;
  l?: LightDef;
  f?: () => number;
}
/** Which room is where and what joins them. Lamps in rooms nobody can see leave the pool, sounds are muffled by shut doors, and the one lamp with shadows follows you from room to room. */
export class Plan {
  rooms: { n: string; b: number[]; y0: number; y1: number }[] = [];
  links: Link[] = [];
  /** the room the player is in, and the one the camera is in. 'out' is outdoors */
  here = '';
  cam = '';
  private w: World;
  private lamps: { l: LightDef; r: string; p: number }[] | null = null;
  private snd: { r: string; n: string; v: number; o: any; f?: () => number; l?: ReturnType<typeof A.loop>; k: number }[] = [];
  private keys: KeyAt[] = [];
  private kn: KeyAt | null = null;
  private ki = 0;
  private T = 0;
  constructor(w: World) {
    this.w = w;
    w.ups.push((dt) => this.tick(dt));
    w.disposables.push({ dispose: () => this.snd.forEach((s) => s.l?.stop(0.4)) });
  }
  room(n: string, x0: number, z0: number, x1: number, z1: number, y0 = -1, y1 = 4) {
    this.rooms.push({ n, b: [x0, z0, x1, z1], y0, y1 });
    return this;
  }
  /** a door, an arch (k: how much sound comes through) or a window. see false: light does not matter through it */
  link(a: string, b: string, o: { d?: { a: number }; k?: number; see?: boolean; pane?: boolean } = {}) {
    this.links.push({ a, b, d: o.d, k: o.k ?? (o.d ? 0.85 : 0.9), see: o.see !== false, pane: o.pane });
    return this;
  }
  at(p: THREE.Vector3) {
    for (const r of this.rooms) if (p.x > r.b[0] && p.x < r.b[2] && p.z > r.b[1] && p.z < r.b[3] && p.y > r.y0 && p.y < r.y1) return r.n;
    return 'out';
  }
  /** something that hums in a room. f: how loud right now, 0..1 */
  hear(r: string, n: string, v: number, p: number[], o: { f?: () => number; r?: number } = {}) {
    this.snd.push({ r, n, v, o: { p: V(p[0], p[1], p[2]), r: o.r }, f: o.f, k: -1 });
    return this;
  }
  /** the light with shadows for a room: from p to t. l: goes out with that lamp */
  key(r: string, p: number[], t: number[], c: any, i: number, ang: number, far: number, o: { l?: LightDef; f?: () => number } = {}) {
    this.keys.push({ r, p, t, c, i, ang, far, ...o });
    if (!this.w.key) this.w.key = { p: V(p[0], p[1], p[2]), t: V(t[0], t[1], t[2]), c, i: 0, ang, r: far };
    return this;
  }
  private wide(l: Link) {
    return l.d ? 0.09 + (l.k - 0.09) * clamp(Math.abs(l.d.a) / 1.1) : l.k;
  }
  /** how well you hear room b from room a, 0..1 */
  ear(a: string) {
    const k: Record<string, number> = { [a]: 1 };
    for (let i = 0; i < 5; i++)
      for (const l of this.links) {
        const q = this.wide(l);
        k[l.b] = Math.max(k[l.b] || 0, (k[l.a] || 0) * q);
        k[l.a] = Math.max(k[l.a] || 0, (k[l.b] || 0) * q);
      }
    return k;
  }
  /** which rooms can be seen from room a, and through how many openings */
  private eye(a: string, s: Map<string, number>, n = 0) {
    if ((s.get(a) ?? 9) <= n) return;
    s.set(a, n);
    if (n === 2) return;
    for (const l of this.links) {
      if (!l.see || (l.d && !l.pane && Math.abs(l.d.a) < 0.1)) continue;
      if (l.a === a) this.eye(l.b, s, n + 1);
      else if (l.b === a) this.eye(l.a, s, n + 1);
    }
  }
  private tick(dt: number) {
    const w = this.w;
    if (!this.lamps) this.lamps = w.lights.filter((l) => !l.noPool).map((l) => ({ l, r: this.at(l.p), p: l.pri ?? 1 }));
    if ((this.T -= dt) <= 0) {
      this.T = 0.12;
      this.cam = this.at(E.cam.position);
      this.here = E.player.a ? this.at(E.player.pos) : this.cam;
      const s = new Map<string, number>();
      this.eye(this.cam, s);
      if (!E.cine) this.eye(this.here, s);
      /* there are six lights for all of them: first come those of the room itself */
      for (const q of this.lamps) {
        const n = s.get(q.r);
        q.l.noPool = n === undefined;
        q.l.pri = q.p * [1.7, 1, 0.65][n ?? 2];
      }
      if (A.c) {
        const k = this.ear(E.cine ? this.cam : this.here);
        for (const q of this.snd) {
          const v = q.v * (k[q.r] || 0) * (q.f ? q.f() : 1);
          if (!q.l) q.l = A.loop(q.n, { ...q.o, v });
          else if (Math.abs(v - q.k) > 0.004) q.l.vol(v, 0.2);
          q.k = v;
        }
      }
    }
    if (!this.keys.length) return;
    const P = E.pool.key,
      r = E.cine ? this.cam : this.here,
      f = E.cine ? E.cam.position : E.player.pos;
    let n: KeyAt | null = null,
      bd = 1e9;
    for (const k of this.keys)
      if (k.r === r) {
        const d = Math.hypot(k.t[0] - f.x, k.t[2] - f.z);
        if (d < bd) {
          bd = d;
          n = k;
        }
      }
    if (n !== this.kn) {
      this.ki = damp(this.ki, 0, 16, dt);
      if (this.ki < 0.06 || !this.kn) {
        this.kn = n;
        this.ki = 0;
        if (n) {
          P.position.set(n.p[0], n.p[1], n.p[2]);
          P.target.position.set(n.t[0], n.t[1], n.t[2]);
          P.angle = n.ang;
          P.distance = n.far;
          P.color.set(n.c);
        }
      }
    } else this.ki = damp(this.ki, 1, 8, dt);
    const k = this.kn;
    P.intensity = k ? k.i * this.ki * (k.l ? k.l.v : 1) * (k.f ? k.f() : 1) : 0;
    P.shadow.autoUpdate = P.intensity > 0.02;
  }
}
// ---------------------------------------------------------------- doors
/** An ordinary swinging door (`N.Door`) with a frame around a real pane of glass, or a steel one. Everything `N.Door` can do works. */
export function leaf(
  w: World,
  x: number,
  y: number,
  z: number,
  yaw: number,
  o: {
    w?: number;
    h?: number;
    col?: string;
    dir?: number;
    /** pane: bottom, top, distance from the edges. null: none */ pane?: [number, number, number] | null;
    steel?: boolean;
    kick?: string;
    knob?: string;
    more?: (b: Builder, W: number, H: number) => void;
    snd?: number;
    /** anybody may open and shut it, once doors can do that by themselves */ use?: boolean;
    /** rattles until somebody calls `open()` on it or sets `locked` to false */ locked?: boolean;
  } = {},
) {
  const W = o.w ?? 0.88,
    H = o.h ?? 2.03,
    T = 0.045,
    /* `use` and `kind` belong to the newer doors that anybody may open; the plain ones take no notice of them */
    d = new N.Door(w, x, y, z, yaw, {
      w: W,
      h: H,
      dir: o.dir,
      use: o.use,
      kind: o.steel ? 'metal' : o.pane === null ? 'wood' : 'glass',
      locked: o.locked,
    } as any),
    b = new Builder(),
    c = o.col || '#b88a5c',
    p = o.pane === undefined ? ([1.0, 1.82, 0.14] as [number, number, number]) : o.pane;
  b.use(o.steel ? metalM() : mat('wood', { rough: 0.6, bump: 0.5 }), c);
  if (p) {
    b.box(p[2] / 2, 0, 0, p[2], H, T);
    b.box(W - p[2] / 2, 0, 0, p[2], H, T);
    b.box(W / 2, 0, 0, W - 2 * p[2], p[0], T);
    b.box(W / 2, p[1], 0, W - 2 * p[2], H - p[1], T);
    b.col(new THREE.Color(c).multiplyScalar(0.6));
    for (const s of [1, -1]) {
      for (const q of [p[0], p[1]]) b.box(W / 2, q - 0.012, s * (T / 2 + 0.004), W - 2 * p[2] + 0.03, 0.024, 0.01);
      for (const q of [p[2], W - p[2]]) b.box(q, p[0], s * (T / 2 + 0.004), 0.024, p[1] - p[0], 0.01);
    }
    b.cast = false;
    b.use(paneM(), '#9ab4c0');
    b.pic(W / 2, (p[0] + p[1]) / 2, 0.004, W - 2 * p[2], p[1] - p[0]);
    b.quad([W - p[2], p[0], -0.004], [p[2], p[0], -0.004], [p[2], p[1], -0.004], [W - p[2], p[1], -0.004]);
    b.cast = true;
  } else b.box(W / 2, 0, 0, W, H, T);
  if (!o.steel && p) {
    b.use(mat('wood', { rough: 0.6, bump: 0.5 }), new THREE.Color(c).multiplyScalar(0.76));
    for (const s of [1, -1]) b.box(W / 2, 0.2, s * (T / 2 + 0.002), W - 0.3, Math.max(0.1, p[0] - 0.36), 0.008);
  }
  b.cast = false;
  b.use(chromeM(), o.kick || '#a8a08a');
  if (o.kick !== '') for (const s of [1, -1]) b.box(W / 2, 0.03, s * (T / 2 + 0.003), W - 0.08, 0.16, 0.004);
  b.col(o.knob || '#c9a85a');
  for (const s of [1, -1]) {
    b.box(W * 0.92, 0.93, s * (T / 2 + 0.003), 0.045, 0.16, 0.006);
    b.sphere(W * 0.92, 1.0, s * (T / 2 + 0.045), 0.027, 0.027, 0.027, 10, 7);
  }
  for (const q of [0.2, 1.0, 1.78]) b.cyl(0.0, q, T / 2 + 0.002, 0.009, 0.009, 0.09, 6);
  o.more?.(b, W, H);
  d.h.clear();
  tidy(b);
  d.h.add(b.build());
  if (o.locked) {
    /* whoever opens it from the story has the key: from then on it is an ordinary door */
    const q = d as any,
      op = d.open.bind(d);
    q.locked = true;
    d.open = (k?: number) => {
      q.locked = false;
      return op(k);
    };
  }
  const v = o.snd ?? 0.5;
  d.onSnd = (op) => ((d as any).voice ? (d as any).voice(op) : A.sfx(op ? 'door' : 'shut', { v, p: d.p, r: o.steel ? 0.82 : 1 }));
  return d;
}
/** lets the player open and shut a door. Until `N.Door` does that by itself. Returns: put the prompt away */
export function doorUse(s: Dir, d: N.Door, o: { r?: number; k?: number; id?: string; name?: string; locked?: () => Promise<void> | void } = {}) {
  /* doors that belong to everybody have a prompt of their own */
  if ((d as any).free) return () => {};
  const id = o.id || `door ${d.p.x.toFixed(1)},${d.p.z.toFixed(1)}`,
    lab = () => (d.t ? 'Close' : (d as any).locked ? 'Try' : 'Open') + (o.name ? ` the ${o.name}` : ' the door');
  return s.side(
    d.p.clone(),
    lab(),
    () => {
      if (!d.t && (d as any).locked) {
        A.sfx('rattle', { v: 0.4, p: d.p });
        return o.locked?.();
      }
      if (d.t) d.close();
      else d.open(o.k ?? 1.5);
      const i = s.w.inter.find((q) => q.id === id);
      if (i) i.label = lab();
    },
    { r: o.r ?? 1.15, id, again: true },
  );
}
// ---------------------------------------------------------------- lamps
/** Many far lamps in one draw call. Each still has a `material.opacity` of its own, so scenes can light them one by one. */
export function farLamps(l: { p: number[]; s: number; c: any; o: number }[]) {
  const n = l.length,
    g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 1),
    a = new Float32Array(n * 4),
    c = new Float32Array(n * 4),
    col = new THREE.Color();
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  l.forEach((e, i) => {
    a.set([e.p[0], e.p[1], e.p[2], e.s], i * 4);
    col.set(e.c);
    c.set([col.r, col.g, col.b, e.o], i * 4);
  });
  const C = new THREE.InstancedBufferAttribute(c, 4);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('aC', C);
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { tH: { value: haloTex() } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader:
        'attribute vec4 aP,aC;varying vec2 vU;varying vec3 vC;void main(){vU=uv;vC=aC.rgb*aC.a;vec4 w=viewMatrix*vec4(aP.xyz,1.);w.xy+=position.xy*aP.w;gl_Position=aC.a<.002?vec4(2.,2.,2.,1.):projectionMatrix*w;}',
      fragmentShader: 'varying vec2 vU;varying vec3 vC;uniform sampler2D tH;void main(){gl_FragColor=vec4(vC*texture2D(tH,vU).a,1.);}',
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 5;
  return {
    mesh: m,
    list: l.map((e, i) => ({
      position: V(e.p[0], e.p[1], e.p[2]),
      material: {
        get opacity() {
          return c[i * 4 + 3];
        },
        set opacity(v: number) {
          if (c[i * 4 + 3] === v) return;
          c[i * 4 + 3] = v;
          C.needsUpdate = true;
        },
      },
    })),
  };
}
/** a small radio that somebody has switched on: the one broadcast of the valley, and Vic's words at the foot of the screen while nobody else is talking */
export const onAir = (s: Dir, p: THREE.Vector3, list: string, v = 0.6) =>
  A.radio([p], {
    list,
    v,
    ref: 1.4,
    onTalk: (_who, text, sec) => {
      if (s.line || E.cine || E.cam.position.distanceTo(p) > 7) return;
      ui.sub(VOICE.vic.n, VOICE.vic.c, text);
      s.bg(s.wait(sec).then(() => void (s.line || ui.subOff())));
    },
  });
/** several strip lights with the same tag as one mesh. Each entry: x, y, z, yaw */
export function tubes(
  w: World,
  l: number[][],
  o: {
    L?: number;
    i?: number;
    r?: number;
    c?: string;
    tag?: string;
    fl?: LightDef['fl'];
    on?: boolean;
    k?: number;
    pri?: number;
    cage?: boolean;
  } = {},
) {
  const L = o.L ?? 1.2,
    c = o.c || '#dcefe2',
    b = w.b,
    q = new Builder(),
    out: LightDef[] = [];
  q.use(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(o.k ?? 3.2) }));
  for (const [x, y, z, yaw] of l) {
    b.push().t(x, y, z).ry(yaw);
    b.use(paintM(), '#c8c8c0');
    b.box(0, -0.06, 0, L + 0.1, 0.06, 0.2);
    for (const s of [1, -1]) b.box(s * (L / 2 + 0.02), -0.11, 0, 0.03, 0.06, 0.16);
    if (o.cage) {
      b.use(metalM(), '#4a544e');
      for (let i = 0; i <= 6; i++) b.box(-L / 2 + (i * L) / 6, -0.125, 0, 0.006, 0.075, 0.2);
      for (const s of [1, 0, -1]) b.box(0, -0.13, s * 0.09, L, 0.006, 0.006);
    }
    q.M.copy(b.M);
    for (const s of [1, -1]) {
      q.push()
        .t(-L / 2, -0.085, s * 0.05)
        .rz(-PI / 2);
      q.cyl(0, 0, 0, 0.017, 0.017, L, 8);
      q.pop();
    }
    const p = b.world(0, -0.2, 0);
    b.pop();
    const d = w.light(0, 0, 0, c, o.i ?? 13, o.r ?? 8, { tag: o.tag, fl: o.fl, pri: o.pri });
    d.p.copy(p);
    d.on = o.on !== false;
    out.push(d);
  }
  out[0].mesh = q.build(w.scene).children as THREE.Mesh[];
  return out;
}
/** how loud somebody near p is talking right now, 0..1 */
export function voiceAt(w: World, p: THREE.Vector3, r: number, t: number) {
  for (const a of w.actors)
    if (a.an?.talk > 0 && a.pos && a.pos.distanceTo(p) < r)
      return 0.5 + 0.5 * Math.abs(Math.sin(t * 9.7) * Math.sin(t * 6.1 + 1)) * (0.6 + 0.4 * Math.sin(t * 2.3));
  return 0;
}
/** says one thing after another each time it is called, in the words of whoever is playing. '*' is for everybody else */
export function remarks(s: Dir, l: Record<string, (string | [string, any])[]>) {
  let n = 0;
  return () => {
    const id = E.player.a?.id || 'june',
      a = l[id] || l['*'];
    if (!a?.length) return Promise.resolve();
    const q = a[Math.min(n++, a.length - 1)];
    return typeof q === 'string' ? s.say(id, q) : s.say(id, q[0], q[1]);
  };
}
/** a texture of record spines (upper half) and of tape boxes (lower half), one metre wide */
export function spineTex() {
  const t = paint('w-spines', 2048, 512, (g, w) => {
    const r = rng(77),
      c1 = ['#7a2f2a', '#2f4a5a', '#c9a24a', '#e0d4b4', '#3f5a40', '#6a3f5a', '#c8602f', '#23282c', '#8a7a5a', '#a8b0a4', '#d8cdb0', '#4a3a5a'],
      c2 = ['#e8d8b0', '#d8c8a0', '#a87a5a', '#7a8a84', '#e4dcc4', '#c4b088'];
    g.fillStyle = '#14100c';
    g.fillRect(0, 0, w, 512);
    for (let x = 0; x < w;) {
      const d = r.r(7, 12),
        h = r.r(236, 252);
      g.fillStyle = r.pick(c1);
      g.fillRect(x, 256 - h, d - 1.4, h);
      g.fillStyle = 'rgba(255,255,255,.22)';
      g.fillRect(x, 256 - h, 1.2, h);
      g.fillStyle = r() < 0.6 ? 'rgba(250,240,215,.75)' : 'rgba(20,14,8,.7)';
      const y = 256 - h + r.r(12, 60);
      for (let k = 0; k < r.i(8, 22); k++) g.fillRect(x + d * 0.26, y + k * 6, d * 0.36, r.r(1.5, 4.5));
      x += d;
    }
    for (let x = 0; x < w;) {
      const d = r.r(27, 33);
      g.fillStyle = r.pick(c2);
      g.fillRect(x, 262, d - 2, 250);
      g.fillStyle = 'rgba(255,255,255,.25)';
      g.fillRect(x, 262, 2, 250);
      g.fillStyle = '#f0e8d4';
      g.fillRect(x + 4, 292, d - 10, 120);
      g.fillStyle = 'rgba(30,30,60,.75)';
      for (let k = 0; k < r.i(9, 15); k++) g.fillRect(x + 8, 298 + k * 7, d - 18 - r() * 4, 3);
      if (r() < 0.3) {
        g.fillStyle = r.pick(['#b8301c', '#2f5a8a', '#3f7a50']);
        g.fillRect(x + 4, 440, d - 10, 20);
      }
      x += d;
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
const spineM = () => mat(null, { map: spineTex(), rough: 0.62, key: 'w-spines' });
/** a row of things standing on a shelf, facing +z: records (31 cm high) or tape boxes (27 cm). Cheap: a few faces */
export function row(
  b: Builder,
  x0: number,
  x1: number,
  y: number,
  z: number,
  kind: 'records' | 'tapes',
  seed: number,
  h = kind === 'records' ? 0.315 : 0.27,
) {
  const r = rng(seed * 13 + 5),
    c = b.cast,
    v0 = kind === 'records' ? 0.5 : 0,
    v1 = kind === 'records' ? 1 : 0.49;
  b.cast = false;
  b.use(spineM());
  let x = x0;
  while (x < x1 - 0.03) {
    const w = Math.min(x1 - x, r.r(0.12, 0.42)),
      u = r(),
      dz = r.r(-0.014, 0.006),
      k = r.r(0.82, 1.08);
    b.tint.setScalar(k);
    b.pic(x + w / 2, y + h / 2, z + dz, w, h, u, v0, u + w, v1);
    b.tint.setScalar(k * 0.5);
    b.quad(
      [x, y + h, z + dz],
      [x + w, y + h, z + dz],
      [x + w, y + h, z + dz - 0.24],
      [x, y + h, z + dz - 0.24],
      [u, v1 - 0.01, u + w, v1 - 0.01, u + w, v1, u, v1],
    );
    b.tint.setScalar(k * 0.7);
    for (const [q, s] of [
      [x, -1],
      [x + w, 1],
    ])
      b.quad(
        s < 0 ? [q, y, z + dz - 0.24] : [q, y, z + dz],
        s < 0 ? [q, y, z + dz] : [q, y, z + dz - 0.24],
        s < 0 ? [q, y + h, z + dz] : [q, y + h, z + dz - 0.24],
        s < 0 ? [q, y + h, z + dz - 0.24] : [q, y + h, z + dz],
        [u, v0, u + 0.004, v0, u + 0.004, v1, u, v1],
      );
    x += w;
    if (r() < 0.16) x += r.r(0.02, 0.09);
  }
  b.cast = c;
}
/** the boards of a shelf, W wide and H high, facing +z. Returns the height of each board */
export function shelving(
  b: Builder,
  W: number,
  H: number,
  n: number,
  D = 0.33,
  col = '#8a6038',
  o: { back?: boolean; steel?: boolean; solid?: boolean } = {},
) {
  b.use(o.steel ? metalM() : woodM(), col);
  for (const s of [1, -1]) b.box(s * (W / 2 - 0.012), 0, 0, 0.025, H, D);
  if (o.back !== false) b.box(0, 0, -D / 2 + 0.006, W, H, 0.012);
  const y: number[] = [];
  for (let i = 0; i <= n; i++) {
    const q = i === 0 ? 0.06 : (i * (H - 0.03)) / n;
    b.box(0, q, 0, W - 0.04, 0.025, D);
    if (i < n) y.push(q + 0.025);
  }
  if (o.solid !== false) b.solid(0, 0, 0, W, H, D, { nocam: false });
  return y;
}
/** a table or floor lamp with a cloth shade that really goes dark when the lamp is off */
export function clothLamp(
  w: World,
  p: [number, number, number, number],
  k: 'table' | 'floor',
  o: { i?: number; r?: number; c?: string; on?: boolean; tag?: string; shade?: string; pri?: number } = {},
) {
  const l = N.lamp(w, p, k, { ...o, on: false }),
    c = o.c || '#ffbe78',
    q = new Builder();
  l.on = o.on !== false;
  q.use(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(c).multiplyScalar(0.62),
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  q.lathe(
    p[0],
    p[1] + (k === 'floor' ? 1.37 : 0.34),
    p[2],
    [
      [0.192, 0],
      [0.112, 0.24],
    ],
    20,
  );
  l.mesh = [...(Array.isArray(l.mesh) ? l.mesh : l.mesh ? [l.mesh] : []), ...(q.build(w.scene).children as THREE.Mesh[])];
  return l;
}
/** something that turns or moves by itself: a group of its own with as few meshes as possible */
export function part(w: World, x: number, y: number, z: number, f: (b: Builder) => void, cast = false) {
  const b = new Builder(),
    g = new THREE.Group();
  f(b);
  tidy(b);
  const q = b.build(g);
  for (const m of q.children) m.castShadow = cast && m.castShadow;
  g.position.set(x, y, z);
  w.scene.add(g);
  return g;
}
/** a wall of steel wire on posts, from a to b, `y1` high */
export function wire(b: Builder, ax: number, az: number, bx: number, bz: number, y1 = 2.3, o: { step?: number; y0?: number; col?: any } = {}) {
  const l = Math.hypot(bx - ax, bz - az),
    n = Math.round(l / (o.step ?? 0.085)),
    y0 = o.y0 ?? 0.06;
  b.use(metalM(), o.col ?? '#5a645c');
  b.push()
    .t(ax, 0, az)
    .ry(Math.atan2(-(bz - az), bx - ax));
  for (let i = 1; i < n; i++) b.box((i * l) / n, y0, 0, 0.007, y1 - y0, 0.007);
  for (let i = 0; i <= 8; i++) b.box(l / 2, y0 + (i * (y1 - y0)) / 8 - 0.004, 0.004, l, 0.008, 0.007);
  for (const x of [0, l]) b.box(x, 0, 0, 0.045, y1 + 0.03, 0.045);
  b.box(l / 2, y1, 0, l, 0.04, 0.04);
  b.pop();
}

/** Things you may touch, with a label that says what will happen next. `add` offers one, `off` puts them all away again. Nothing is offered through a wall: a thing belongs to the room of the level's `Plan` that it is in. `at`: another room, or '' for all of them */
export function touch(s: Dir) {
  const l: (() => void)[] = [],
    O = s.w.obj,
    plan = [O.house, O.plan].find((p) => p instanceof Plan) as Plan | undefined,
    all: { id: string; r: number; room: string }[] = [];
  if (plan)
    l.push(
      s.hook(() => {
        const here = E.player.a ? plan.at(E.player.pos) : '';
        for (const n of all) {
          const i = s.w.inter.find((x) => x.id === n.id);
          if (i) i.r = !n.room || n.room === here ? n.r : 0;
        }
      }),
    );
  return {
    l,
    add(
      p: THREE.Vector3,
      label: string | (() => string),
      f: () => Promise<void> | void,
      q: { r?: number; id: string; again?: boolean; at?: string },
    ) {
      const lab = () => (typeof label === 'string' ? label : label()),
        name = () => {
          const i = s.w.inter.find((x) => x.id === q.id);
          if (i) i.label = lab();
        };
      all.push({ id: q.id, r: q.r ?? 1.35, room: q.at ?? plan?.at(p) ?? '' });
      l.push(
        s.side(
          p.clone(),
          lab(),
          async () => {
            await f();
            name();
          },
          { r: 1.35, again: true, ...q },
        ),
      );
      return name;
    },
    off: () => l.splice(0).forEach((f) => f()),
  };
}
/** one very small moth going round something, for places where no moth can be. `on(true)` lets it in */
export function tinyMoth(w: World, p: THREE.Vector3, R = 0.05, size = 0.011) {
  const g = new THREE.Group(),
    geo = new THREE.PlaneGeometry(size, size * 1.25).rotateX(-PI / 2).translate(size / 2, 0, 0),
    m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe6b8').multiplyScalar(1.5), side: THREE.DoubleSide }),
    a = new THREE.Mesh(geo, m),
    b = new THREE.Mesh(geo, m);
  b.scale.x = -1;
  g.add(a, b);
  g.visible = false;
  w.scene.add(g);
  const at = (t: number) =>
      V(
        p.x + Math.sin(t * 3.1) * R * (0.75 + 0.25 * Math.sin(t * 1.3)),
        p.y + R * 0.45 * Math.sin(t * 4.3 + 1),
        p.z + Math.cos(t * 2.7) * R * (0.8 + 0.2 * Math.sin(t * 1.9)),
      ),
    s = { g, on: (v: boolean) => (g.visible = v), p };
  w.ups.push((_dt, t) => {
    if (!g.visible) return;
    const q = at(t);
    g.position.copy(q);
    g.lookAt(at(t + 0.03));
    a.rotation.z = Math.sin(t * 34) * 0.95;
    b.rotation.z = -a.rotation.z;
  });
  return s;
}
/** something that opens and shuts, with everything a door can do: `open(k)`, `close()`, `snap(k)`, `k`. f puts the parts where they belong at k */
export interface Moves {
  k: number;
  t: number;
  open(k?: number): void;
  close(): void;
  snap(k?: number): void;
}
export function mover(w: World, f: (k: number) => void, o: { v?: number; col?: { off?: boolean }; snd?: (open: boolean) => void } = {}): Moves {
  const m: Moves = {
    k: 0,
    t: 0,
    open(k = 1) {
      if (k > 0.2 && m.t <= 0.2) o.snd?.(true);
      if (k <= 0.2 && m.t > 0.2) o.snd?.(false);
      m.t = k;
      if (o.col) o.col.off = k > 0.5;
    },
    close: () => m.open(0),
    snap(k = 1) {
      m.t = m.k = k;
      if (o.col) o.col.off = k > 0.5;
      f(k);
    },
  };
  f(0);
  w.ups.push((dt) => {
    if (m.k === m.t) return;
    m.k = damp(m.k, m.t, o.v ?? 5, dt);
    if (Math.abs(m.k - m.t) < 0.0015) m.k = m.t;
    f(m.k);
  });
  return m;
}
/** the light of lamps on a floor, all in one draw call. Each entry: x, y, z, width (, depth). Give it to one of the lamps as its `decal` */
export function floorLight(w: World, l: number[][], c: any, o = 0.5) {
  const b = new Builder(),
    m = new THREE.MeshBasicMaterial({
      map: poolTex(),
      color: c,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: o,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
  b.use(m);
  for (const [x, y, z, s, d = s] of l)
    b.quad(
      [x - s / 2, y + 0.008, z + d / 2],
      [x + s / 2, y + 0.008, z + d / 2],
      [x + s / 2, y + 0.008, z - d / 2],
      [x - s / 2, y + 0.008, z - d / 2],
      [0, 0, 1, 0, 1, 1, 0, 1],
    );
  const q = b.build(w.scene).children[0] as THREE.Mesh;
  q.userData.o = o;
  q.renderOrder = 1;
  q.castShadow = q.receiveShadow = false;
  return q;
}
/** round lamps in cages under a ceiling, one switch for all of them. Each entry: x, y (the ceiling), z. floor: how high the ground is */
export function jars(
  w: World,
  l: number[][],
  o: {
    c?: string;
    i?: number;
    r?: number;
    tag?: string;
    fl?: LightDef['fl'];
    on?: boolean;
    k?: number;
    pri?: number;
    /** height of the floor, and how wide and bright the light on it is */ floor?: number;
    size?: number;
    bright?: number;
    /** hangs on a rod so long */ rod?: number;
    shade?: string;
  } = {},
) {
  const b = w.b,
    c = o.c || '#ffd59a',
    q = new Builder(),
    out: LightDef[] = [],
    R = o.rod ?? 0;
  q.use(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(o.k ?? 3.2) }));
  for (const [x, y, z] of l) {
    b.push().t(x, y - R, z);
    if (R) {
      b.use(metalM(), '#3a423c');
      b.cyl(0, 0, 0, 0.012, 0.012, R, 6);
    }
    b.use(metalM(), '#4a544e');
    b.cyl(0, -0.05, 0, 0.09, 0.09, 0.05, 12);
    b.use(darkM(), o.shade || '#3f5f52');
    b.lathe(
      0,
      -0.12,
      0,
      [
        [0.25, 0],
        [0.24, 0.018],
        [0.09, 0.075],
      ],
      18,
    );
    b.use(paintM(), '#e8e4d4');
    b.lathe(
      0,
      -0.121,
      0,
      [
        [0.09, 0.07],
        [0.24, 0.012],
        [0.25, 0],
      ],
      18,
    );
    b.use(metalM(), '#4a544e');
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI;
      b.tube(
        [
          [Math.cos(a) * 0.095, -0.1, Math.sin(a) * 0.095],
          [Math.cos(a) * 0.09, -0.2, Math.sin(a) * 0.09],
          [0, -0.262, 0],
          [-Math.cos(a) * 0.09, -0.2, -Math.sin(a) * 0.09],
          [-Math.cos(a) * 0.095, -0.1, -Math.sin(a) * 0.095],
        ],
        0.004,
        4,
        false,
      );
    }
    q.M.copy(b.M);
    q.lathe(
      0,
      0,
      0,
      [
        [0.001, -0.24],
        [0.05, -0.222],
        [0.074, -0.17],
        [0.07, -0.08],
      ],
      14,
    );
    const p = b.world(0, -0.34, 0);
    b.pop();
    const d = w.light(0, 0, 0, c, o.i ?? 10, o.r ?? 7, { tag: o.tag, fl: o.fl, pri: o.pri });
    d.p.copy(p);
    d.on = o.on !== false;
    out.push(d);
  }
  out[0].mesh = q.build(w.scene).children as THREE.Mesh[];
  if (o.floor !== undefined)
    out[0].decal = floorLight(
      w,
      l.map(([x, , z]) => [x, o.floor!, z, o.size ?? 3.4]),
      c,
      o.bright ?? 0.22,
    );
  return out;
}
/** a wheel to turn a valve with: axis +z, R big */
export const wheel = (b: Builder, x: number, y: number, z: number, R: number, col = '#b03424', n = 5) => {
  b.push().t(x, y, z);
  b.use(metalM(), col);
  const p: number[][] = [];
  for (let i = 0; i <= 18; i++) p.push([Math.sin((i / 18) * TAU) * R, Math.cos((i / 18) * TAU) * R, 0]);
  b.tube(p, R * 0.095, 6, false);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    b.bar(0, 0, -0.01, Math.sin(a) * R, Math.cos(a) * R, 0, R * 0.06, 5);
  }
  b.push()
    .t(0, 0, -R * 0.5)
    .rx(PI / 2);
  b.cyl(0, 0, 0, R * 0.11, R * 0.11, R * 0.62, 8);
  b.pop();
  b.pop();
};
/** a barrel. Origin on the floor */
export const drum = (b: Builder, x: number, y: number, z: number, col = '#4a6a78', R = 0.29, H = 0.88, solid = true) => {
  b.use(wornM(), col);
  b.cyl(x, y, z, R, R, H, 20, { cap: false, solid: solid ? { nocam: true } : false });
  for (const q of [0.005, H * 0.33, H * 0.66, H - 0.025]) b.cyl(x, y + q, z, R * 1.035, R * 1.035, 0.022, 20, { cap: false });
  b.col(new THREE.Color(col).multiplyScalar(0.8));
  b.cyl(x, y + H - 0.018, z, R * 0.98, R * 0.98, 0.002, 20);
  b.col('#c8c4b4');
  b.cyl(x + R * 0.55, y + H - 0.016, z, 0.035, 0.035, 0.018, 10);
};
