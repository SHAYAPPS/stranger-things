import * as THREE from 'three';
import { AIR, FOG_PARS, U } from './materials';
import { canvasTex, LEAF } from './textures';
import { wetPanes } from './glass';
import { canvas, clamp, rng, TAU } from '../core/util';
import { E } from '../core/engine';
let _halo: THREE.Texture, _soft: THREE.Texture, _pool: THREE.Texture;
export const haloTex = () => {
  if (_halo) return _halo;
  const [c, g] = canvas(128, 128);
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.08, 'rgba(255,255,255,.62)');
  r.addColorStop(0.25, 'rgba(255,255,255,.18)');
  r.addColorStop(0.55, 'rgba(255,255,255,.045)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return (_halo = canvasTex(c));
};
export const softTex = () => {
  if (_soft) return _soft;
  const [c, g] = canvas(256, 256),
    r = rng(4);
  for (let i = 0; i < 46; i++) {
    const x = 128 + r.r(-60, 60),
      y = 128 + r.r(-36, 36),
      R = r.r(26, 64);
    const q = g.createRadialGradient(x, y, 0, x, y, R);
    q.addColorStop(0, 'rgba(255,255,255,.085)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 256, 256);
  }
  return (_soft = canvasTex(c));
};
export const poolTex = () => {
  if (_pool) return _pool;
  const [c, g] = canvas(128, 128);
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,.9)');
  r.addColorStop(0.3, 'rgba(255,255,255,.5)');
  r.addColorStop(0.65, 'rgba(255,255,255,.14)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return (_pool = canvasTex(c));
};
export function halo(color: any, size: number, o = 1) {
  const m = new THREE.SpriteMaterial({
    map: haloTex(),
    color,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: o,
    fog: false,
  });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  s.userData.o = o;
  s.renderOrder = 5;
  return s;
}
/** pool of light on the ground under a lamp (cheap, always on) */
export function pool(color: any, size: number, o = 0.5) {
  const m = new THREE.MeshBasicMaterial({
    map: poolTex(),
    color,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: o,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
  q.rotation.x = -Math.PI / 2;
  q.userData.o = o;
  q.renderOrder = 1;
  return q;
}
/** dusty cone of light */
export function cone(color: any, r: number, h: number, i = 0.35, r0 = 0.08) {
  const g = new THREE.CylinderGeometry(r0, r, h, 28, 1, true);
  g.translate(0, -h / 2, 0);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uC: { value: new THREE.Color(color) }, uI: { value: i }, uH: { value: h } } as any,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader:
      'varying vec3 vN,vV,vWP;varying float vT;uniform float uH;void main(){vT=clamp(-position.y/uH,0.,1.);vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vN,vV,vWP;varying float vT;uniform vec3 uC;uniform float uI,uTime;${FOG_PARS}
     float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
     void main(){float e=abs(dot(normalize(vN),vV));float a=pow(e,1.7)*pow(1.-vT,1.4)*smoothstep(0.,.02,vT);a*=.55+.9*n(vWP*1.6+vec3(uTime*.12,-uTime*.05,uTime*.08));vec3 q=vWP*vec3(13.,11.,13.)+vec3(uTime*.35,uTime*.22,-uTime*.28),i=floor(q);float r=h(i),ds=length(vWP-cameraPosition);a+=step(.80,r)*smoothstep(.17,.03,length(fract(q)-.5-.3*(vec3(h(i+3.),h(i+7.),h(i+11.))-.5)))*(1.-smoothstep(5.,13.,ds))*(1.-vT)*smoothstep(.25,.7,e)*2.2;float f=dot(fogApply(vec3(0.),vWP),vec3(1.))/max(dot(uFogCol,vec3(1.)),1e-4);gl_FragColor=vec4(uC*a*uI*(1.-f*.8),1.);}`,
  });
  const q = new THREE.Mesh(g, m);
  q.userData.i = i;
  q.renderOrder = 4;
  q.castShadow = false;
  return q;
}
/** the outline of a leaf that has dried and curled: 1 at the edge */
const DRY = `${LEAF}float dry(vec2 p,float s){if(abs(p.x)<.013&&p.y<-.05&&p.y>-.5)return .4;return leaf((p+vec2(0.,.09))/.55,s);}
float vein(vec2 p){p.y+=.09;float a=abs(atan(p.x,p.y));return smoothstep(.022,.004,length(p)*min(min(a,abs(a-.93)),abs(a-1.86)));}`;
const LEAFY = `vec3 leafCol(vec4 r){vec3 c=r.x<.3?vec3(.50,.19,.05):r.x<.6?vec3(.58,.33,.08):r.x<.85?vec3(.42,.13,.045):vec3(.30,.19,.09);return c*(.75+.5*r.y);}`;
type Follow = { follow(c: THREE.Vector3 | THREE.Object3D): void };
/**
 * specks that drift through a box round the camera: leaves, dust, silt, rain. The graphics chip moves them; all of it is one draw.
 * `follow(E.cam)` once a frame (a place will do as well as a thing). They are lit by the sky, the sun and the lamps they float past.
 * 'leaf' also has gusts: now and then the wind takes a dozen leaves off the ground and past you (`U.uGust`).
 * 'rain' also has splashes on the ground, and rings on puddles and water
 */
export function motes(
  n: number,
  box: number[],
  o: { c: any; size: number; vel: number[]; swirl?: number; add?: boolean; kind?: 'dot' | 'leaf' | 'rain' | 'silt'; op?: number },
) {
  const g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 1);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  const r = rng(n + 3),
    a = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) a[i] = r();
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const k = o.kind || 'dot',
    off = new THREE.Vector3(),
    vel = new THREE.Vector3().fromArray(o.vel);
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uBox: { value: new THREE.Vector3().fromArray(box) },
      uCen: { value: new THREE.Vector3() },
      uC: { value: new THREE.Color(o.c) },
      uSz: { value: o.size },
      uVel: { value: vel },
      uOff: { value: off },
      uSw: { value: o.swirl ?? 0.4 },
      uOp: { value: o.op ?? 1 },
    } as any,
    transparent: true,
    depthWrite: k === 'leaf',
    side: THREE.DoubleSide,
    blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    defines: { [k.toUpperCase()]: 1 },
    vertexShader: `attribute vec4 aR;uniform vec3 uBox,uCen,uVel,uOff,uSunDir;uniform float uTime,uSz,uSw;varying vec2 vU;varying vec4 vR;varying vec3 vWP,vL;varying float vF;${AIR}
     void main(){vec3 p=aR.xyz*uBox+uOff*(.6+.8*aR.w);p+=uSw*vec3(sin(uTime*(.5+aR.x)+aR.w*40.),.4*sin(uTime*(.7+aR.z)+aR.y*30.),cos(uTime*(.6+aR.y)+aR.x*50.));p=mod(p-uCen+uBox*.5,uBox)-uBox*.5+uCen;vU=uv;vR=aR;vWP=p;vec3 e=abs(p-uCen)/(uBox*.5);vF=1.-smoothstep(.7,1.,max(e.x,max(e.y,e.z)));float s=uSz*(.5+aR.w);
     vec4 c=viewMatrix*vec4(p,1.);float px=-c.z*uPx*2./projectionMatrix[1][1];vL=airLight(p);
     #ifdef LEAF
      float a=uTime*(1.+2.*aR.x)+aR.y*20.,b=uTime*(.7+1.5*aR.z)+aR.x*20.;vec3 l=vec3(position.x*s,position.y*s*1.15,0.);l.z=l.x*l.x*3./s;l=vec3(l.x*cos(a)-l.z*sin(a),l.y,l.x*sin(a)+l.z*cos(a));l=vec3(l.x,l.y*cos(b)-l.z*sin(b),l.y*sin(b)+l.z*cos(b));
      vec3 nn=vec3(-sin(a),-cos(a)*sin(b),cos(a)*cos(b));vL+=uSunC*(.25+.75*abs(dot(nn,uSunDir)));gl_Position=projectionMatrix*viewMatrix*vec4(p+l,1.);
     #elif defined(RAIN)
      /* as long as a drop falls while the shutter is open, as thick as a drop, and never thinner than the picture can show */
      vec3 v=normalize(uVel);vec3 sd=normalize(cross(v,p-cameraPosition));float w0=.0042+.0035*aR.x,w=max(w0,px*1.15);vF*=min(1.,w0/w*1.6)*smoothstep(.3,1.4,-c.z);vL+=uSunC*.3;gl_Position=projectionMatrix*viewMatrix*vec4(p+sd*position.x*w+v*position.y*(.24+.3*aR.w),1.);
     #else
      float z=max(s,px*1.5);vF*=s*s/(z*z)*smoothstep(.12,.7,-c.z);vL+=uSunC*.5;c.xy+=position.xy*z;gl_Position=projectionMatrix*c;
     #endif
     }`,
    fragmentShader: `varying vec2 vU;varying vec4 vR;varying vec3 vWP,vL;varying float vF;uniform vec3 uC;uniform float uOp,uTime;${FOG_PARS}${DRY}${LEAFY}
     void main(){vec2 q=vU-.5;float a;vec3 c=uC;
     #ifdef LEAF
      float z=dry(q,vR.w);a=step(z,1.);c=leafCol(vR)*(.7+.3*z)*(1.-.28*vein(q))*vL*.36;
     #elif defined(RAIN)
      a=(1.-abs(q.x)*1.6)*smoothstep(.5,.1,abs(q.y));c*=.16+vL*.30;
     #else
      a=smoothstep(.5,.0,length(q));a*=a*(.35+.65*vR.w)*(.6+.4*sin(uTime*(.6+vR.x)+vR.y*30.));c*=min(.42+vL*.55,vec3(3.));
     #endif
     a*=vF*uOp;if(a<.004)discard;
     #ifdef ADDB
      gl_FragColor=vec4(c*a,1.);
     #else
      gl_FragColor=vec4(fogApply(c,vWP),a);
     #endif
     }`,
  });
  if (o.add) (m.defines as any).ADDB = 1;
  const me = new THREE.Mesh(g, m) as unknown as THREE.Mesh & Follow;
  me.frustumCulled = false;
  me.renderOrder = 6;
  const more = k === 'leaf' ? gusts(vel) : k === 'rain' ? splashes(o.c) : null;
  if (more) me.add(more.mesh);
  let last = U.uTime.value,
    panes: ((p: THREE.Vector3) => void) | null = null;
  me.follow = (c) => {
    const p = (c as THREE.Object3D).isObject3D ? (c as THREE.Object3D).position : (c as THREE.Vector3),
      dt = clamp(U.uTime.value - last, 0, 0.4);
    last = U.uTime.value;
    m.uniforms.uCen.value.copy(p);
    off.addScaledVector(vel, dt * (k === 'leaf' ? 1 + 3.5 * U.uGust.value : 1));
    if (k === 'rain') {
      U.uRain.value = me.visible ? clamp((m.uniforms.uOp.value as number) * 1.6) : 0;
      if (E.world) (panes ||= wetPanes(E.world))(p);
    }
    more?.up(p, dt);
  };
  return me;
}
/** the wind gets up, takes some leaves off the ground, carries them past and lets them go */
function gusts(vel: THREE.Vector3) {
  const N = 18,
    g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 1),
    r = rng(77),
    a = new Float32Array(N * 4),
    from = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  for (let i = 0; i < a.length; i++) a[i] = r();
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('aF', from);
  g.instanceCount = N;
  const w = new THREE.Vector3(vel.x, 0, vel.z);
  if (w.length() < 0.05) w.set(1, 0, 0.3);
  w.normalize();
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uT: { value: 0 }, uW: { value: w } } as any,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aR;attribute vec3 aF;uniform vec3 uW,uSunDir;uniform float uT;varying vec2 vU;varying vec4 vR;varying vec3 vWP,vL;${AIR}
     void main(){float t=clamp((uT-aR.x*.9)/(2.6+1.6*aR.y),0.,1.),f=t*t*(3.-2.*t);vec3 p=aF+uW*f*(5.+5.*aR.z);float up=sin(3.1416*pow(t,.7));p.y+=up*(.35+1.5*aR.w*aR.w);float s=(1.-.5*aR.y)*.10,k=6.2831*(1.5+2.*aR.z)*f+aR.w*30.;p+=vec3(-uW.z,0.,uW.x)*sin(k*.6)*.5*up;
      float a=k,b=1.5708+up*(k*.8+1.);vec3 l=vec3(position.x*s,position.y*s*1.15,0.);l.z=l.x*l.x*3./s;l=vec3(l.x*cos(a)-l.y*sin(a),l.x*sin(a)+l.y*cos(a),l.z);l=vec3(l.x,l.y*cos(b)-l.z*sin(b),l.y*sin(b)+l.z*cos(b));vU=uv;vR=aR;vWP=p+l;vL=airLight(p)+uSunC*.6;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
    fragmentShader: `varying vec2 vU;varying vec4 vR;varying vec3 vWP,vL;${FOG_PARS}${DRY}${LEAFY}void main(){float z=dry(vU-.5,vR.w);if(z>1.)discard;gl_FragColor=vec4(fogApply(leafCol(vR)*(.7+.3*z)*vL*.36,vWP),1.);}`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.visible = false;
  let t = -r.r(5, 14);
  return {
    mesh,
    up(p: THREE.Vector3, dt: number) {
      t += dt;
      if (t > 0 && !mesh.visible) {
        const e = E.world,
          y0 = E.player?.mode !== 'none' && !E.cine ? E.player.pos.y : p.y - 1.4;
        for (let i = 0; i < N; i++) {
          const s = r.r(-3.4, 3.4),
            b = r.r(1.5, 5.5),
            x = p.x - w.x * b - w.z * s,
            z = p.z - w.z * b + w.x * s;
          from.setXYZ(i, x, (e ? e.phys.ground(x, z, y0 + 0.3) : 0) + 0.02, z);
        }
        from.needsUpdate = true;
        mesh.visible = true;
      }
      if (t > 5.2) {
        t = -r.r(11, 34);
        mesh.visible = false;
      }
      m.uniforms.uT.value = Math.max(0, t);
      U.uGust.value = t > 0 ? Math.sin(Math.PI * clamp(t / 4.4)) ** 2 * (0.7 + 0.3 * Math.sin(t * 5)) : 0;
    },
  };
}
/** where drops hit the ground: small rings and a few flecks thrown up, near enough to see */
function splashes(c: any) {
  const N = 70,
    g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 1),
    r = rng(31),
    at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-99), 4);
  at.setUsage(THREE.DynamicDrawUsage);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  g.setAttribute('aS', at);
  g.instanceCount = N;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uC: { value: new THREE.Color(c) } } as any,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: `attribute vec4 aS;uniform float uTime;varying vec2 vU;varying float vT;varying vec3 vWP,vL;${AIR}void main(){float t=(uTime-aS.w)/.34;vT=t;vU=uv*2.-1.;float s=(t<0.||t>1.)?0.:.05+.13*sqrt(t);vWP=aS.xyz+vec3(position.x*s*1.6,.012,position.y*s*1.6);vL=airLight(aS.xyz)+uSunC*.3;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
    fragmentShader: `varying vec2 vU;varying float vT;varying vec3 vWP,vL;uniform vec3 uC;${FOG_PARS}void main(){float d=length(vU),r=smoothstep(.16,.04,abs(d-.78))+smoothstep(.30,.0,d)*(1.-vT)*.8;float a=r*(1.-vT)*.5;if(a<.01)discard;gl_FragColor=vec4(fogApply(uC*(.16+vL*.30),vWP),a);}`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  let i = 0,
    due = 0;
  return {
    mesh,
    up(p: THREE.Vector3, dt: number) {
      const w = E.world;
      if (!w) return;
      due = Math.min(6, due + dt * (N / 0.36));
      let n = 0;
      for (; due > 1; due--, i = (i + 1) % N, n++) {
        const a = r() * TAU,
          d = 0.6 + 6.5 * Math.sqrt(r()),
          x = p.x + Math.cos(a) * d,
          z = p.z + Math.sin(a) * d;
        at.setXYZW(i, x, w.phys.ground(x, z, p.y + 0.2, 0), z, U.uTime.value + r() * 0.05);
      }
      if (n) at.needsUpdate = true;
    },
  };
}
/** low rolling banks of mist */
export function mist(n: number, area: number[], y: number, size: number, c: any, op: number, seed = 5) {
  const g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 0.5);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  const r = rng(seed),
    a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    a[i * 4] = r.r(area[0], area[2]);
    a[i * 4 + 1] = y + r.r(0, 0.8);
    a[i * 4 + 2] = r.r(area[1], area[3]);
    a[i * 4 + 3] = r();
  }
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uC: { value: new THREE.Color(c) }, uSz: { value: size }, uOp: { value: op }, tM: { value: softTex() } } as any,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 aR;uniform float uTime,uSz;varying vec2 vU;varying float vF;varying vec3 vWP,vL;${AIR}void main(){vec3 p=aR.xyz;p.x+=sin(uTime*.05+aR.w*30.)*5.;p.z+=cos(uTime*.04+aR.w*20.)*4.;float s=uSz*(.6+.8*aR.w);p.y+=s*.14;vU=uv;if(aR.w>.5)vU.x=1.-vU.x;vec4 w=viewMatrix*vec4(p,1.);vF=smoothstep(2.5,11.,-w.z)*(.6+.4*sin(uTime*.2+aR.w*50.));w.xy+=position.xy*s;vWP=p;vL=lamps((inverse(viewMatrix)*w).xyz);gl_Position=projectionMatrix*w;}`,
    fragmentShader: `varying vec2 vU;varying float vF;varying vec3 vWP,vL;uniform sampler2D tM;uniform vec3 uC;uniform float uOp;${FOG_PARS}void main(){float a=texture2D(tM,vU).a*vF*uOp;if(a<.003)discard;vec3 rd=normalize(vWP-cameraPosition);float s=pow(max(dot(rd,uSunDir),0.),6.);gl_FragColor=vec4(mix(uC,uFogSun,s*.7)+vL*.07,a);}`,
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  me.renderOrder = 7;
  return me;
}
/** moths: the only honest thing in Marrow. orbit points, or stream along a path */
export class Moths {
  mesh: THREE.Mesh;
  m: THREE.ShaderMaterial;
  on = 1;
  constructor(n: number, o: { path?: THREE.Vector3[]; size?: number; glow?: number; c?: any } = {}) {
    const g = new THREE.InstancedBufferGeometry(),
      P = [0, 0, -0.72, 1.06, 0, -0.72, 1.06, 0, 0.68, 0, 0, 0.68, 0, 0, -0.72, -1.06, 0, -0.72, -1.06, 0, 0.68, 0, 0, 0.68];
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
    const r = rng(99),
      a = new Float32Array(n * 4),
      c = new Float32Array(n * 3);
    for (let i = 0; i < n * 4; i++) a[i] = r();
    g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4));
    g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3));
    g.instanceCount = n;
    const pa = o.path || [];
    const K = 24,
      pts = pa.length ? new THREE.CatmullRomCurve3(pa).getSpacedPoints(K - 1) : Array.from({ length: K }, () => new THREE.Vector3());
    this.m = new THREE.ShaderMaterial({
      uniforms: {
        ...U,
        uSz: { value: o.size ?? 0.045 },
        uP: { value: pts },
        uPath: { value: pa.length ? 1 : 0 },
        uGl: { value: o.glow ?? 0 },
        uCo: { value: new THREE.Color(o.c ?? '#e9dcc0') },
        uOn: { value: 1 },
        uSp: { value: 1 },
        uWd: { value: 1 },
      } as any,
      side: THREE.DoubleSide,
      transparent: true,
      /* near: wings that beat, lit from the lamp they circle and shining through. Far off: a spark that never gets smaller than the eye can hold */
      vertexShader: `attribute vec4 aR;attribute vec3 aC;uniform vec3 uP[${K}];uniform float uTime,uSz,uPath,uOn,uSp,uWd,uPx,uGl;varying float vA,vFar,vB;varying vec3 vWP;varying vec2 vQ;varying float vR;
       vec3 pth(float t){float f=clamp(t,0.,.9999)*${(K - 1).toFixed(1)};int i=int(floor(f));return mix(uP[i],uP[min(i+1,${K - 1})],fract(f));}
       vec3 pos(float t){vec3 p;if(uPath>.5){float s=fract(aR.x+t*(.045+.03*aR.y)*uSp);p=pth(s);float a=t*(1.5+2.*aR.z)+aR.w*40.;float R=(.25+1.5*aR.y*aR.y)*uWd*(.4+.6*sin(s*3.14));p+=vec3(sin(a)*R,.5*sin(a*1.3+aR.z*9.)*R+.4*R,cos(a*.9)*R);}
        else{float a=t*(2.2+3.*aR.x)*(aR.w>.5?1.:-1.)+aR.y*40.;float R=.10+.42*aR.z*(.7+.3*sin(t*1.7+aR.x*20.));p=aC+vec3(sin(a)*R,.16*sin(t*(3.+2.*aR.y)+aR.z*30.)+.08*sin(a*2.7),cos(a*1.13)*R);}return p;}
       void main(){vec3 p=pos(uTime),q=pos(uTime+.03);vec3 f=normalize(q-p+vec3(0.,1e-4,1e-4)),s=normalize(cross(vec3(0,1,0),f)),u=cross(f,s);float ph=uTime*(26.+14.*aR.y)+aR.x*50.,fl=sin(ph)*1.05;float ax=abs(position.x),ds=length(p-cameraPosition);vec3 l=s*position.x*cos(fl)+u*ax*sin(fl)-f*position.z;float z=uSz*(.6+.8*aR.w)*mix(.46,1.05,smoothstep(.8,7.,ds));
        float S=2.1*z*projectionMatrix[1][1]/(ds*uPx*2.);vFar=smoothstep(11.,5.,S);z*=max(1.,(3.1+1.6*aR.w)/S);l=mix(l,vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*position.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*position.z*1.4,vFar);
        vec3 h=p-aC;float e=uPath>.5?1.:.34+.24/(.10+dot(h,h)*1.6);vB=mix(min(e,1.15)*.72,e*(.35+1.5*pow(.5+.5*sin(ph*.37+aR.z*9.),2.))*(1.4+uGl),vFar);
        vA=step(aR.x*.999,uOn);vR=aR.z;vQ=vec2(ax,position.z);vWP=p+l*z;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);if(aR.x>uOn)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `varying float vA,vFar,vB,vR;varying vec2 vQ;varying vec3 vWP;uniform vec3 uCo;uniform float uGl;${FOG_PARS}
       float ed(vec2 p,vec2 a,vec2 b){vec2 e=normalize(b-a),d=p-a;return d.x*e.y-d.y*e.x;}
       /* a moth, not a butterfly: long front wings swept back, small ones behind them, a thick coat, combs for feelers; bands, a dark hem and an eye on every wing */
       void main(){vec2 q=vec2(vQ.x,-vQ.y);vec3 tone=uCo*(vR<.55?vec3(1.):vR<.82?vec3(.80,.66,.50):vec3(.62,.58,.56)),c;float al=1.;
        if(vFar>.5){al=smoothstep(1.,.15,length(vQ/vec2(1.05,.72)));c=tone;}
        else{float o=ed(q,vec2(1.03,.40),vec2(.74,-.26))+.010*sin(q.y*38.),f=min(min(ed(q,vec2(.03,.17),vec2(1.03,.40))+.055*sin(q.x*3.1),o),ed(q,vec2(.74,-.26),vec2(.03,-.12))+.02*sin(q.x*4.));
         vec2 k=(q-vec2(.34,-.30))/vec2(.38,.35);float h=(1.-dot(k,k)+.07*sin(atan(k.y,k.x)*12.))*.18,y=(q.y+.10)/.44,w=.105*sqrt(max(0.,1.-y*y))*(1.-.30*smoothstep(.05,-.5,q.y)),b=abs(y)<1.?w+.008*sin(q.y*150.+q.x*80.)-q.x:-1.;
         float t=(q.y-.28)/.34,x=.02+.26*t*t,an=t>0.&&t<1.?max(step(abs(q.x-x),.012),step(abs(q.x-x),.055*(1.-t))*step(.45,fract(q.y*34.))):0.;
         if(max(max(f,h),max(b,an-.5))<0.)discard;
         if(f>0.){float r=length(q-vec2(.56,.11));c=tone*(.70+.45*smoothstep(0.,.5,q.x))*(1.-.45*smoothstep(.045,.02,o))*(1.-.30*smoothstep(.022,.010,abs(o-.13-.012*sin(q.y*30.))))*(1.-.34*smoothstep(.026,.012,abs(o-.33-.02*sin(q.y*21.))));c*=r<.075?(r>.052?.36:r>.022?1.25:.22):1.;c*=.8+.2*smoothstep(0.,.03,f);}
         else{float r=length(q-vec2(.40,-.34));c=tone*.80*(1.-.42*smoothstep(.040,.018,h))*(1.-.28*smoothstep(.018,.008,abs(h-.075)));c*=r<.060?(r>.040?.40:r>.018?1.2:.25):1.;c*=1.-.35*smoothstep(-.07,.0,f);}
         if(b>0.)c=tone*vec3(.66,.52,.38)*(.72+.38*sin(q.y*46.)*step(q.y,-.02)*.5+.5*b/max(w,.02));else if(an>.5&&f<0.)c=tone*vec3(.50,.40,.30);}
        c*=vB*(1.+uGl*mix(.4,1.5,vFar));gl_FragColor=vec4(uGl>0.?c:fogApply(c,vWP),al);}`,
    });
    this.mesh = new THREE.Mesh(g, this.m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
  }
  centres(p: THREE.Vector3[], per: number) {
    const a = this.mesh.geometry.getAttribute('aC') as THREE.InstancedBufferAttribute;
    for (let i = 0; i < a.count; i++) {
      const q = p[Math.floor(i / per)];
      if (q) a.setXYZ(i, q.x, q.y, q.z);
      else a.setXYZ(i, 0, -999, 0);
    }
    a.needsUpdate = true;
    return this;
  }
}
/** big soft shafts for the drowned town. One draw */
export function shafts(n: number, area: number[], y0: number, h: number, c: any, op: number, seed = 8) {
  const r = rng(seed),
    g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 1),
    a = new Float32Array(n * 4),
    b = new Float32Array(n * 4);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  for (let i = 0; i < n; i++) {
    /* strength and seed first, then width, place, turn and lean */
    const o = op * r.r(0.5, 1),
      s = r() * 40,
      w = r.r(3, 8);
    a.set([r.r(area[0], area[2]), r.r(area[1], area[3]), r() * TAU, r.r(-0.14, 0.14)], i * 4);
    b.set([w, o, s, 0], i * 4);
  }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4));
  g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uC: { value: new THREE.Color(c) }, uY: { value: new THREE.Vector2(y0 + h / 2, h) } } as any,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader:
      'attribute vec4 aA,aB;uniform vec2 uY;varying vec2 vU,vS;varying vec3 vWP;void main(){vU=uv;vS=aB.yz;vec2 p=vec2(position.x*aB.x,position.y*uY.y);p=vec2(p.x*cos(aA.w)-p.y*sin(aA.w),p.x*sin(aA.w)+p.y*cos(aA.w));vWP=vec3(aA.x+p.x*cos(aA.z),uY.x+p.y,aA.y-p.x*sin(aA.z));gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}',
    /* seen from its edge a sheet of light is a line, so it goes out there */
    fragmentShader: `varying vec2 vU,vS;varying vec3 vWP;uniform vec3 uC;uniform float uTime;${FOG_PARS}void main(){float x=vU.x-.5;vec3 V=cameraPosition-vWP;float ds=length(V);vec3 n=normalize(cross(dFdx(vWP),dFdy(vWP)));float b=.5+.5*sin(x*26.+vS.y+uTime*.3)*sin(x*11.-uTime*.21+vS.y);float a=smoothstep(.5,.05,abs(x))*pow(vU.y,1.3)*b*vS.x*(.7+.3*sin(uTime*.4+vS.y));a*=smoothstep(1.,6.,ds)*smoothstep(.05,.45,abs(dot(n,V))/ds);gl_FragColor=vec4(uC*a,1.);}`,
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  me.renderOrder = 4;
  return me;
}
