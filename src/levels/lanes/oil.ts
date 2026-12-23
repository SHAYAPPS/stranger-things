// Six lanes of maple and pine under oil. The oil is why you see everything twice.
import * as THREE from 'three';
import { patch } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas, rng } from '../../core/util';
import type { Mirror } from './reflect';
/** where things are along a lane. The foul line is at z = FOUL, the first pin at HEAD, and there is nothing after PIT */
export const FOUL = -1,
  HEAD = -13.6,
  PIT = -15,
  LEN = FOUL - PIT,
  LANE = 1.05,
  /** middle of each lane, one to six */
  LX = [-4.53, -2.67, -0.93, 0.93, 2.67, 4.53],
  /** middle of each pair, where the balls come back */
  PX = [-3.6, 0, 3.6];
let tex: THREE.CanvasTexture | null = null;
/** one lane, boards, arrows and dots, foul line at the bottom */
function boards() {
  if (tex) return tex;
  const W = 512,
    H = 2048,
    [c, g] = canvas(W, H),
    r = rng(39),
    n = 39,
    bw = W / n,
    Y = (m: number) => H - (m / LEN) * H,
    split = 3.9;
  const plank = (x: number, y0: number, y1: number, pine: boolean) => {
    const l = r.r(0, 1),
      h = pine ? 31 + l * 5 : 29 + l * 6,
      s = pine ? 52 + l * 8 : 44 + l * 9,
      v = pine ? 55 + l * 9 : 62 + l * 9;
    g.fillStyle = `hsl(${h} ${s}% ${v}%)`;
    g.fillRect(x, y0, bw + 0.6, y1 - y0);
    /* grain */
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = `rgba(96,52,18,${r.r(0.04, pine ? 0.2 : 0.11)})`;
      g.lineWidth = r.r(0.4, 1.3);
      const q = x + r() * bw;
      g.beginPath();
      g.moveTo(q, y0);
      g.bezierCurveTo(q + r.r(-1.4, 1.4), y0 + (y1 - y0) * 0.33, q + r.r(-1.4, 1.4), y0 + (y1 - y0) * 0.66, q, y1);
      g.stroke();
    }
    g.fillStyle = 'rgba(58,30,10,.42)';
    g.fillRect(x, y0, 0.8, y1 - y0);
  };
  for (let i = 0; i < n; i++) {
    const x = i * bw,
      j = r.r(-0.5, 0.5) * (i % 2 ? 0.7 : -0.7);
    plank(x, Y(split + j), H, false);
    plank(x, 0, Y(split + j), true);
    /* the pin deck is maple again */
    plank(x, 0, Y(HEAD_AT - 0.5 + (i % 2) * 0.3), false);
  }
  /* seven arrows, and dots to put your foot on */
  g.fillStyle = '#5a2c14';
  for (let i = -3; i <= 3; i++) {
    const x = W / 2 + i * 5 * bw,
      y = Y(3.55 - Math.abs(i) * 0.26);
    g.beginPath();
    g.moveTo(x, y - 26);
    g.lineTo(x + 6.5, y + 8);
    g.lineTo(x, y + 2);
    g.lineTo(x - 6.5, y + 8);
    g.fill();
  }
  for (const m of [1.6])
    for (const i of [-8, -6, -4, 4, 6, 8]) {
      g.beginPath();
      g.ellipse(W / 2 + i * 2.1 * bw, Y(m), 4.4, 2.6, 0, 0, 7);
      g.fill();
    }
  /* thirty-five years of heavy things put down in the same place */
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(70,38,14,${r.r(0.04, 0.16)})`;
    g.beginPath();
    g.ellipse(W / 2 + r.r(-0.34, 0.34) * W, Y(r.r(0.15, 1.3)), r.r(3, 9), r.r(2, 5), 0, 0, 7);
    g.fill();
  }
  tex = canvasTex(c, { repeat: true });
  tex.anisotropy = 8;
  return tex;
}
const HEAD_AT = FOUL - HEAD;
/**
 * The floor of a bowling alley. Vertex colour: r tints, g is how much oil there is, b how much light reaches it.
 * Uv: u across one lane (repeats), v from the foul line (0) to the end (1)
 */
export function oiled(
  m: Mirror,
  l: { uLane: { value: number }; uDeck: { value: number }; uWall: { value: number }; uKey: { value: number }; uPair: { value: THREE.Vector3 } },
) {
  const q = new THREE.MeshStandardMaterial({ map: boards(), roughness: 0.42, metalness: 0, envMapIntensity: 0.35 });
  patch(q, {});
  const f = q.onBeforeCompile;
  q.onBeforeCompile = (s, r) => {
    f.call(q, s, r);
    Object.assign(s.uniforms, m.u, l);
    s.vertexShader =
      'attribute vec2 oil;varying vec2 vOil;uniform mat4 uMir;varying vec4 vM;varying vec2 vLu;\n' +
      s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvOil=oil;vLu=uv;vM=uMir*vec4(vWP,1.);');
    s.fragmentShader =
      'uniform sampler2D tMir;uniform float uMirOn,uLane,uDeck,uWall,uKey;uniform vec3 uPair;varying vec2 vOil;varying vec4 vM;varying vec2 vLu;\n' +
      s.fragmentShader
        /* the lamp that stands in for the wall must not shine in the oil itself: the wall is already in there, and it can be read */
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=1.-uKey;')
        .replace(
          '#include <opaque_fragment>',
          `{
  vec3 V_=normalize(vWP-cameraPosition);float c_=clamp(-V_.y,0.,1.);
  float bd=floor(vLu.x*39.);float h_=fract(sin(bd*12.9898)*43758.5453);float h2_=fract(sin(bd*78.233)*43758.5453);
  /* oil lies thick in the middle and thins out towards the pins and the gutters */
  float o_=vOil.x;float dry=1.-smoothstep(.6,.78,vLu.y+.04*(h_-.5));
  float mid=1.-.35*smoothstep(.3,.5,abs(fract(vLu.x)-.5));
  float gl=mix(.5,1.,dry*mid);
  float F=(.045+.955*pow(1.-c_,4.6))*o_*mix(.62,.96,gl);
  outgoingLight*=vOil.y;
  /* the hidden lamps over the lanes, the one over the pins, and whatever is written on the wall */
  float z_=vWP.z;float lp=.22;for(int i=0;i<4;i++){float d_=(z_-(-3.3-3.15*float(i)))/1.35;lp+=.62*exp(-d_*d_);}
  float in_=step(z_,-1.2)*.75+.25*smoothstep(1.6,-1.2,z_);
  float x_=vWP.x;float pr_=mix(mix(uPair.x,uPair.y,smoothstep(-2.5,-1.5,x_)),uPair.z,smoothstep(1.5,2.5,x_));
  outgoingLight+=diffuseColor.rgb*vec3(1.,.84,.6)*(uLane*pr_*lp*.62*in_+uWall*.34*exp((z_+12.8)*-.22)*step(z_,-1.));
  outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.78)*uDeck*pr_*1.15*smoothstep(-11.9,-13.3,z_);
  if(uMirOn>.5){
   vec2 q_=vM.xy/vM.w;q_.x+=(h_-.5)*.0052+(h2_-.5)*.0016;
   float d_=length(vWP-cameraPosition);
   float bl=mix(2.6,.7,gl*o_);
   vec3 r_=texture2D(tMir,q_,bl).rgb*.4+texture2D(tMir,q_+vec2(0.,.006),bl+.6).rgb*.24+texture2D(tMir,q_-vec2(0.,.006),bl+.6).rgb*.2+texture2D(tMir,q_+vec2(0.,.02),bl+1.6).rgb*.16;
   r_=min(r_,vec3(6.));
   outgoingLight=mix(outgoingLight,r_,F);
  }else outgoingLight=mix(outgoingLight,vec3(.34,.24,.15)*vOil.y,F*.6);
 }
#include <opaque_fragment>`,
        );
  };
  q.customProgramCacheKey = () => 'lanes oil';
  q.name = 'lanes oil';
  return q;
}
/** a flat piece of that floor */
export function planks(
  ps: { x: number; w: number; z0: number; z1: number; y?: number; oil: number; light: [number, number]; v?: [number, number] }[],
  m: THREE.Material,
) {
  const p: number[] = [],
    u: number[] = [],
    o: number[] = [],
    ix: number[] = [];
  for (const q of ps) {
    const n = Math.max(1, Math.round((q.z0 - q.z1) / 1.2)),
      k = q.w / LANE,
      b = p.length / 3,
      [v0, v1] = q.v || [(FOUL - q.z0) / LEN, (FOUL - q.z1) / LEN];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        z = q.z0 + (q.z1 - q.z0) * t;
      for (const s of [0, 1]) {
        p.push(q.x + (s - 0.5) * q.w, q.y ?? 0, z);
        u.push(0.5 + (s - 0.5) * k, v0 + (v1 - v0) * t);
        o.push(q.oil, q.light[0] + (q.light[1] - q.light[0]) * t);
      }
      if (i) ix.push(b + i * 2 - 2, b + i * 2 - 1, b + i * 2 + 1, b + i * 2 - 2, b + i * 2 + 1, b + i * 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setAttribute('oil', new THREE.Float32BufferAttribute(o, 2));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      p.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setIndex(ix);
  const w = new THREE.Mesh(g, m);
  w.receiveShadow = true;
  return w;
}
