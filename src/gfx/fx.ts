import * as THREE from 'three';
import { U, FOG_PARS } from './materials';
import { canvasTex } from './textures';
import { canvas, rng, TAU } from '../core/util';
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
     void main(){float e=abs(dot(normalize(vN),vV));float a=pow(e,1.7)*pow(1.-vT,1.4)*smoothstep(0.,.02,vT);a*=.55+.9*n(vWP*1.6+vec3(uTime*.12,-uTime*.05,uTime*.08));float f=dot(fogApply(vec3(0.),vWP),vec3(1.))/max(dot(uFogCol,vec3(1.)),1e-4);gl_FragColor=vec4(uC*a*uI*(1.-f*.8),1.);}`,
  });
  const q = new THREE.Mesh(g, m);
  q.userData.i = i;
  q.renderOrder = 4;
  q.castShadow = false;
  return q;
}
/** GPU-driven drifting specks in a box that follows the camera: leaves, silt, snow-ash, embers, rain */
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
  const k = o.kind || 'dot';
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uBox: { value: new THREE.Vector3().fromArray(box) },
      uCen: { value: new THREE.Vector3() },
      uC: { value: new THREE.Color(o.c) },
      uSz: { value: o.size },
      uVel: { value: new THREE.Vector3().fromArray(o.vel) },
      uSw: { value: o.swirl ?? 0.4 },
      uOp: { value: o.op ?? 1 },
      uLit: { value: new THREE.Color(1, 1, 1) },
    } as any,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    defines: { [k.toUpperCase()]: 1 },
    vertexShader: `attribute vec4 aR;uniform vec3 uBox,uCen,uVel;uniform float uTime,uSz,uSw;varying vec2 vU;varying vec4 vR;varying vec3 vWP;varying float vF;
     void main(){vec3 p=aR.xyz*uBox+uVel*uTime*(.6+.8*aR.w);p+=uSw*vec3(sin(uTime*(.5+aR.x)+aR.w*40.),.4*sin(uTime*(.7+aR.z)+aR.y*30.),cos(uTime*(.6+aR.y)+aR.x*50.));p=mod(p-uCen+uBox*.5,uBox)-uBox*.5+uCen;vU=uv;vR=aR;vWP=p;vec3 e=abs(p-uCen)/(uBox*.5);vF=1.-smoothstep(.7,1.,max(e.x,max(e.y,e.z)));float s=uSz*(.5+aR.w);
     #ifdef LEAF
      float a=uTime*(1.+2.*aR.x)+aR.y*20.,b=uTime*(.7+1.5*aR.z)+aR.x*20.;vec3 l=vec3(position.x*s,position.y*s*1.4,0.);l=vec3(l.x*cos(a),l.y,l.x*sin(a));l=vec3(l.x,l.y*cos(b)-l.z*sin(b),l.y*sin(b)+l.z*cos(b));gl_Position=projectionMatrix*viewMatrix*vec4(p+l,1.);
     #elif defined(RAIN)
      vec3 v=normalize(uVel);vec3 sd=normalize(cross(v,p-cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(p+sd*position.x*s*.05+v*position.y*s*3.,1.);
     #else
      vec4 w=viewMatrix*vec4(p,1.);w.xy+=position.xy*s;gl_Position=projectionMatrix*w;
     #endif
     }`,
    fragmentShader: `varying vec2 vU;varying vec4 vR;varying vec3 vWP;varying float vF;uniform vec3 uC,uLit;uniform float uOp,uTime;${FOG_PARS}
     void main(){vec2 q=vU-.5;float a;vec3 c=uC;
     #ifdef LEAF
      a=step(length(q*vec2(1.7,1.)+vec2(.12*sin(vU.y*6.),0.)),.42);c*=mix(vec3(.75,.35,.12),vec3(1.1,.75,.25),vR.x)*(.6+.6*vR.y);c*=uLit;
     #elif defined(RAIN)
      a=.35*(1.-abs(q.x)*2.)*(1.-abs(q.y)*2.);
     #else
      a=smoothstep(.5,.0,length(q));a*=a*(.35+.65*vR.w)*(.6+.4*sin(uTime*(.6+vR.x)+vR.y*30.));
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
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  me.renderOrder = 6;
  (me as any).follow = (c: THREE.Vector3) => m.uniforms.uCen.value.copy(c);
  return me as unknown as THREE.Mesh & { follow(c: THREE.Vector3): void };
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
    vertexShader:
      'attribute vec4 aR;uniform float uTime,uSz;varying vec2 vU;varying float vF;varying vec3 vWP;void main(){vec3 p=aR.xyz;p.x+=sin(uTime*.05+aR.w*30.)*5.;p.z+=cos(uTime*.04+aR.w*20.)*4.;float s=uSz*(.6+.8*aR.w);p.y+=s*.14;vU=uv;if(aR.w>.5)vU.x=1.-vU.x;vec4 w=viewMatrix*vec4(p,1.);vF=smoothstep(2.5,11.,-w.z)*(.6+.4*sin(uTime*.2+aR.w*50.));w.xy+=position.xy*s;vWP=p;gl_Position=projectionMatrix*w;}',
    fragmentShader: `varying vec2 vU;varying float vF;varying vec3 vWP;uniform sampler2D tM;uniform vec3 uC;uniform float uOp;${FOG_PARS}void main(){float a=texture2D(tM,vU).a*vF*uOp;if(a<.003)discard;vec3 rd=normalize(vWP-cameraPosition);float s=pow(max(dot(rd,uSunDir),0.),6.);gl_FragColor=vec4(mix(uC,uFogSun,s*.7),a);}`,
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
      depthWrite: false,
      vertexShader: `attribute vec4 aR;attribute vec3 aC;uniform vec3 uP[${K}];uniform float uTime,uSz,uPath,uOn,uSp,uWd;varying float vA;varying vec3 vWP;varying vec2 vQ;
       vec3 pth(float t){float f=clamp(t,0.,.9999)*${(K - 1).toFixed(1)};int i=int(floor(f));return mix(uP[i],uP[min(i+1,${K - 1})],fract(f));}
       vec3 pos(float t){vec3 p;if(uPath>.5){float s=fract(aR.x+t*(.045+.03*aR.y)*uSp);p=pth(s);float a=t*(1.5+2.*aR.z)+aR.w*40.;float R=(.25+1.5*aR.y*aR.y)*uWd*(.4+.6*sin(s*3.14));p+=vec3(sin(a)*R,.5*sin(a*1.3+aR.z*9.)*R+.4*R,cos(a*.9)*R);}
        else{float a=t*(2.2+3.*aR.x)*(aR.w>.5?1.:-1.)+aR.y*40.;float R=.10+.42*aR.z*(.7+.3*sin(t*1.7+aR.x*20.));p=aC+vec3(sin(a)*R,.16*sin(t*(3.+2.*aR.y)+aR.z*30.)+.08*sin(a*2.7),cos(a*1.13)*R);}return p;}
       void main(){vec3 p=pos(uTime),q=pos(uTime+.03);vec3 f=normalize(q-p+vec3(0.,1e-4,1e-4)),s=normalize(cross(vec3(0,1,0),f)),u=cross(f,s);float fl=sin(uTime*(26.+14.*aR.y)+aR.x*50.)*1.05;float ax=abs(position.x);vec3 l=s*position.x*cos(fl)+u*ax*sin(fl)-f*position.z;float z=uSz*(.6+.8*aR.w)*mix(.46,1.05,smoothstep(.8,7.,length(p-cameraPosition)));vA=step(aR.x*.999,uOn);vQ=vec2(ax,position.z);vWP=p+l*z;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);if(aR.x>uOn)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `varying float vA;varying vec2 vQ;varying vec3 vWP;uniform vec3 uCo;uniform float uGl;${FOG_PARS}
       /* a forewing, a hindwing and a small furry body, with a dark hem and one eye spot */
       void main(){vec2 q=vQ-vec2(.5,-.27),a=vec2(q.x*.92+q.y*-.39,q.x*.39+q.y*.92)/vec2(.56,.255);float f=1.-dot(a,a);vec2 b=(vQ-vec2(.33,.2))/vec2(.35,.36);float h=1.-dot(b,b),m=max(f,h),bo=1.-dot(vQ/vec2(.085,.34),vQ/vec2(.085,.34));if(max(m,bo)<0.)discard;
        vec3 c=uCo*(.5+.5*smoothstep(0.,.28,m));c*=1.-.32*smoothstep(.1,.0,abs(f-.42))-.4*smoothstep(.022,.012,length(vQ-vec2(.62,-.3))-.045);c=mix(c,uCo*vec3(.62,.5,.36),step(m,bo)*.8);c*=1.+uGl*1.5;gl_FragColor=vec4(uGl>0.?c:fogApply(c,vWP),1.);}`,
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
/** big soft shafts for the drowned town */
export function shafts(n: number, area: number[], y0: number, h: number, c: any, op: number, seed = 8) {
  const g = new THREE.Group(),
    r = rng(seed),
    geo = new THREE.PlaneGeometry(1, 1);
  for (let i = 0; i < n; i++) {
    const m = new THREE.ShaderMaterial({
      uniforms: { ...U, uC: { value: new THREE.Color(c) }, uO: { value: op * r.r(0.5, 1) }, uS: { value: r() * 40 } } as any,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader:
        'varying vec2 vU;varying vec3 vWP;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec2 vU;varying vec3 vWP;uniform vec3 uC;uniform float uO,uS,uTime;${FOG_PARS}void main(){float x=vU.x-.5;float b=.5+.5*sin(x*26.+uS+uTime*.3)*sin(x*11.-uTime*.21+uS);float a=smoothstep(.5,.05,abs(x))*pow(vU.y,1.3)*b*uO*(.7+.3*sin(uTime*.4+uS));a*=smoothstep(1.,6.,length(vWP-cameraPosition));gl_FragColor=vec4(uC*a,1.);}`,
    });
    const q = new THREE.Mesh(geo, m);
    q.scale.set(r.r(3, 8), h, 1);
    q.position.set(r.r(area[0], area[2]), y0 + h / 2, r.r(area[1], area[3]));
    q.rotation.set(0, r() * TAU, r.r(-0.14, 0.14));
    q.renderOrder = 4;
    g.add(q);
  }
  return g;
}
