// Museum glass. It shows what is in it and, a little, who is looking.
// The small cases only know where the windows and the lamps are, and reflect those. The big pane in front of the schoolroom has a real mirror behind
// it, a small one, which is drawn only while the camera is close enough to see anything in it.
import * as THREE from 'three';
import type { World } from '../../core/world';
import { FOG_PARS, U } from '../../gfx/materials';
import { E } from '../../core/engine';
import { clamp, smooth } from '../../core/util';
/** a window: 'z': in a wall that faces along z, at z = pos, from x = a to b; 'x': the other way round. `room` 0 is A, 1 is B */
export interface Win {
  k: 'x' | 'z';
  pos: number;
  a: number;
  b: number;
  y0: number;
  y1: number;
  room: 0 | 1;
}
const NW = 5,
  NL = 5,
  PARS = `varying vec3 vWP;varying vec3 vN;uniform vec4 uWA[${NW}];uniform vec4 uWB[${NW}];uniform vec4 uL[${NL}];uniform vec3 uLow,uTop,uLamp;uniform float uSun,uTime;${FOG_PARS}
float gh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
float bx(float v,float a,float b,float s){return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v));}
/* what the ray sees when it leaves the glass: a few windows with bars, a few round lamps, and otherwise a room */
vec3 around(vec3 p,vec3 r){vec3 c=vec3(0.);float room=step(p.x,-.1);
 for(int i=0;i<${NW};i++){vec4 A=uWA[i],B=uWB[i];if(A.x<0.||abs(A.w-room)>.5)continue;
  float z=A.x,q=mix(p.x,p.z,z),dq=mix(r.x,r.z,z),t=(A.y-q)/(abs(dq)<1e-4?1e-4:dq);if(t<=0.)continue;
  vec3 h=p+r*t;float u=mix(h.z,h.x,z),bl=.012+.012*t;
  float in_=bx(u,A.z,B.x,bl)*bx(h.y,B.y,B.z,bl);if(in_<=0.)continue;
  vec2 g=vec2((u-A.z)/(B.x-A.z)*2.,(h.y-B.y)/(B.z-B.y)*3.);vec2 e=abs(fract(g+.5)-.5);
  float bar=smoothstep(.01,.05+bl,e.x)*smoothstep(.01,.06+bl,e.y);
  c+=mix(uLow,uTop,clamp((h.y-B.y)/(B.z-B.y),0.,1.))*in_*bar;}
 for(int i=0;i<${NL};i++){vec4 L=uL[i];if(L.w<=0.)continue;vec3 d=L.xyz-p;float t=dot(d,r);if(t<=0.)continue;float o=length(d-r*t);c+=uLamp*L.w*(1.12-smoothstep(.08,.15,o)-.12*smoothstep(.1,.6,o));}
 return c;}
`,
  VERT =
    'varying vec3 vWP,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
  HEAD = `vec3 v=normalize(vWP-cameraPosition),n=normalize(vN);if(dot(n,v)>0.)n=-n;
 /* old glass is not flat */
 vec2 q=abs(n.y)>.5?vWP.xz:vec2(vWP.x+vWP.z,vWP.y);
 vec2 wv=(vec2(gn(q*2.3),gn(q*2.3+9.))-.5)*.022;n=normalize(n+vec3(wv.x,wv.y,wv.x*.7));
 float c=max(dot(-v,n),0.),F=.07+.93*pow(1.-c,5.);vec3 r=reflect(v,n);
 /* fingers, and a year of dust. You see them only where the light is */
 float sm=.82+.36*gn(q*vec2(5.,9.));`;
export class Glass {
  /** every pane but the big one: use it like any other material, one draw call for all of them */
  m: THREE.ShaderMaterial;
  /** the panes with the mirror in them */
  big: THREE.ShaderMaterial;
  /** draw calls the mirror has cost in the last frame it was drawn */
  calls = 0;
  /** 0 to 1: how strongly the mirror shows (it fades by itself when the camera is far away) */
  k = 1;
  /** left out of the mirror: the pane itself, what is behind it, and whatever else would be a waste */
  skip: THREE.Object3D[] = [];
  private rt: THREE.WebGLRenderTarget | null = null;
  private cam = new THREE.PerspectiveCamera();
  private on: { value: number };
  private n = 0;
  private lamps: THREE.Vector4[];
  constructor(
    public w: World,
    /** the plane of the big pane: z, and its box x0, y0, x1, y1 */ public p: { z: number; x0: number; y0: number; x1: number; y1: number },
    wins: Win[],
  ) {
    const A = wins.map((q) => new THREE.Vector4(q.k === 'x' ? 0 : 1, q.pos, q.a, q.room)),
      B = wins.map((q) => new THREE.Vector4(q.b, q.y0, q.y1, 0));
    while (A.length < NW) {
      A.push(new THREE.Vector4(-1, 0, 0, 0));
      B.push(new THREE.Vector4());
    }
    this.lamps = Array.from({ length: NL }, () => new THREE.Vector4(0, 0, 0, 0));
    const uniforms = {
        ...U,
        uWA: { value: A },
        uWB: { value: B },
        uL: { value: this.lamps },
        uLow: { value: new THREE.Color('#ffc070').multiplyScalar(4.2) },
        uTop: { value: new THREE.Color('#d8c8b0').multiplyScalar(2.2) },
        uLamp: { value: new THREE.Color('#ffd49a').multiplyScalar(5) },
        uSun: { value: 1 },
        uM: { value: null as THREE.Texture | null },
        uMP: { value: new THREE.Matrix4() },
        uMK: { value: 0 },
      } as any,
      o = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms };
    this.on = uniforms.uMK;
    this.m = new THREE.ShaderMaterial({
      ...o,
      vertexShader: VERT,
      fragmentShader: `${PARS}void main(){${HEAD}gl_FragColor=vec4(around(vWP,r)*F*sm+uLow*.004*gn(q*21.),1.);}`,
    });
    this.big = new THREE.ShaderMaterial({
      ...o,
      vertexShader: VERT,
      fragmentShader: `${PARS}uniform sampler2D uM;uniform mat4 uMP;uniform float uMK;void main(){${HEAD}
 vec4 s=uMP*vec4(vWP,1.);vec2 uv=s.xy/s.w+wv*.35;
 vec3 far=around(vWP,r),near_=min(texture2D(uM,uv).rgb,vec3(6.));
 gl_FragColor=vec4(mix(far*F,near_*(F*1.15+.035),uMK)*sm+uLow*.003*gn(q*21.),1.);}`,
    });
    w.disposables.push(this.m, this.big, { dispose: () => this.rt?.dispose() });
  }
  /** a round lamp that shows in the glass; k is how bright (0: off) */
  lamp(i: number, x: number, y: number, z: number, k = 1) {
    this.lamps[i]?.set(x, y, z, k);
    return this;
  }
  /** the light that comes through the windows: near the sill and near the top */
  sky(low: THREE.ColorRepresentation, li: number, top: THREE.ColorRepresentation, ti: number) {
    (this.m.uniforms.uLow.value as THREE.Color).set(low).multiplyScalar(li);
    (this.m.uniforms.uTop.value as THREE.Color).set(top).multiplyScalar(ti);
  }
  /** once a frame, after the camera has moved */
  update() {
    const c = E.cam,
      p = this.p,
      r = E.r,
      u = this.big.uniforms,
      front = c.position.z > p.z,
      dx = Math.max(p.x0 - c.position.x, 0, c.position.x - p.x1),
      far = Math.hypot(dx, Math.abs(c.position.z - p.z)),
      k = this.k * (1 - smooth(6.5, 8.5, far));
    this.on.value = 0;
    if (!r || E.q.dens < 0.5 || k <= 0.01) return;
    /* is any of it in the picture? */
    box.min.set(p.x0, p.y0, p.z - 0.01);
    box.max.set(p.x1, p.y1, p.z + 0.01);
    fr.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    if (!fr.intersectsBox(box)) return;
    this.on.value = k;
    if (E.q.dens < 1 && this.rt && this.n++ % 2) return;
    const s = clamp((E.q.dens >= 1 ? 0.5 : 0.34) * r.domElement.width, 160, 900) | 0,
      h = Math.max(90, (s / c.aspect) | 0);
    if (!this.rt || this.rt.width !== s || this.rt.height !== h) {
      this.rt?.dispose();
      this.rt = new THREE.WebGLRenderTarget(s, h, { type: THREE.HalfFloatType, samples: 0 });
    }
    // ---- a camera on the other side
    const m = this.cam,
      sg = front ? 1 : -1;
    c.updateMatrixWorld();
    m.position.copy(c.position);
    m.position.z = 2 * p.z - c.position.z;
    c.getWorldDirection(a);
    b.set(0, 1, 0).transformDirection(c.matrixWorld);
    a.z *= -1;
    b.z *= -1;
    m.up.copy(b);
    m.lookAt(a.add(m.position));
    /* the crowd asks for the angle, to know how small people are in the picture */
    m.fov = c.fov;
    m.near = c.near;
    m.far = c.far;
    m.updateMatrixWorld();
    m.projectionMatrix.copy(c.projectionMatrix);
    u.uMP.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    /* nothing that stands behind the glass may get into the mirror: cut it off along the pane */
    pl.set(a.set(0, 0, sg), -sg * p.z).applyMatrix4(m.matrixWorldInverse);
    v4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
    const e = m.projectionMatrix.elements;
    q4.set((Math.sign(v4.x) + e[8]) / e[0], (Math.sign(v4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    v4.multiplyScalar(2 / v4.dot(q4));
    e[2] = v4.x;
    e[6] = v4.y;
    e[10] = v4.z + 1 - 0.003;
    e[14] = v4.w;
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    // ---- and one picture from there
    const hid: THREE.Object3D[] = [],
      hide = (o: THREE.Object3D) => {
        if (o.visible) {
          o.visible = false;
          hid.push(o);
        }
      };
    if (front) this.skip.forEach(hide);
    /* somebody inside the case, seen from outside: behind the pane, and cut off anyway */
    for (const q of this.w.actors) if (q.root && q.root.position.z > p.z !== front) hide(q.root);
    const old = r.getRenderTarget(),
      sh = r.shadowMap.autoUpdate,
      n0 = r.info.render.calls,
      sky = E.sky.mesh.position.clone();
    this.big.visible = this.m.visible = false;
    r.shadowMap.autoUpdate = false;
    E.sky.mesh.position.copy(m.position);
    try {
      r.setRenderTarget(this.rt);
      r.clear();
      r.render(this.w.scene, m);
      this.calls = r.info.render.calls - n0;
      u.uM.value = this.rt.texture;
    } finally {
      /* whatever happened: nothing in this room may stay hidden because of a mirror */
      r.setRenderTarget(old);
      E.sky.mesh.position.copy(sky);
      r.shadowMap.autoUpdate = sh;
      this.big.visible = this.m.visible = true;
      for (const o of hid) o.visible = true;
    }
  }
}
const box = new THREE.Box3(),
  fr = new THREE.Frustum(),
  pm = new THREE.Matrix4(),
  pl = new THREE.Plane(),
  a = new THREE.Vector3(),
  b = new THREE.Vector3(),
  v4 = new THREE.Vector4(),
  q4 = new THREE.Vector4();
