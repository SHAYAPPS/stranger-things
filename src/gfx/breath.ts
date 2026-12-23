// Breath that can be seen. In levels that say how cold it is (`env.cold`, 0 to 1) everybody near the camera breathes out little clouds: quietly
// when they stand, hard when they have been running, in small bursts while they talk. One draw call.
import * as THREE from 'three';
import type { World } from '../core/world';
import { AIR, FOG_PARS, U } from './materials';
import { softTex } from './fx';
const N = 72,
  v = new THREE.Vector3(),
  f = new THREE.Vector3();
export class Breath {
  mesh: THREE.Mesh;
  private aP: THREE.InstancedBufferAttribute;
  private aV: THREE.InstancedBufferAttribute;
  private k = 0;
  private cold: World['env']['cold'] = 0;
  private who = new WeakMap<object, { ph: number; due: number }>();
  constructor() {
    const g = new THREE.InstancedBufferGeometry(),
      q = new THREE.PlaneGeometry(1, 1),
      a = () => {
        const b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-99), 4);
        b.setUsage(THREE.DynamicDrawUsage);
        return b;
      };
    g.index = q.index;
    g.setAttribute('position', q.attributes.position);
    g.setAttribute('uv', q.attributes.uv);
    g.setAttribute('aP', (this.aP = a()));
    g.setAttribute('aV', (this.aV = a()));
    g.instanceCount = N;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...U, tM: { value: softTex() } } as any,
        transparent: true,
        depthWrite: false,
        /* place and time of birth; which way it goes and how much of it there is */
        vertexShader: `attribute vec4 aP,aV;uniform float uTime,uWind;varying vec2 vU;varying float vA;varying vec3 vWP,vL;${AIR}
         void main(){float t=uTime-aP.w,T=1.1+.9*aV.w;if(t<0.||t>T){gl_Position=vec4(2.,2.,2.,1.);return;}float k=t/T,e=1.-exp(-t*2.6);vec3 p=aP.xyz+aV.xyz*e*.42+vec3(uWind*.05*t,.085*t+.05*t*t,uWind*.02*t);
          float s=(.035+.24*pow(k,.62))*(.7+.5*aV.w),r=aP.w*37.+t*.5;vec2 q=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy;vU=uv;vA=smoothstep(0.,.09,k)*pow(1.-k,1.7)*(.45+.55*aV.w);
          vWP=p;vL=airLight(p)+uSunC*.45;vec4 w=viewMatrix*vec4(p,1.);vA*=smoothstep(.25,.9,-w.z);w.xy+=q*s;gl_Position=projectionMatrix*w;}`,
        fragmentShader: `varying vec2 vU;varying float vA;varying vec3 vWP,vL;uniform sampler2D tM;${FOG_PARS}
         void main(){float a=texture2D(tM,vU).a*vA*.34;if(a<.003)discard;gl_FragColor=vec4(fogApply(vec3(.90,.95,1.)*vL*.42,vWP),a);}`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.visible = false;
  }
  apply(w: World) {
    this.cold = w.env.cold ?? 0;
    (this.aP.array as Float32Array).fill(-99);
    this.aP.needsUpdate = true;
    this.mesh.visible = !!this.cold;
  }
  update(w: World, cam: THREE.Vector3, dt: number) {
    const c = this.cold;
    if (!c) return;
    const t = U.uTime.value;
    let n = 0;
    for (const a of w.actors as any[]) {
      const h = a.B?.bones?.head as THREE.Object3D | undefined;
      if (!h || !a.root?.visible || a.breath === false || n > 7) continue;
      const m = h.matrixWorld.elements;
      if (Math.hypot(m[12] - cam.x, m[13] - cam.y, m[14] - cam.z) > 11) continue;
      const k = typeof c === 'number' ? c : c(a.pos);
      if (k < 0.05) continue;
      n++;
      let q = this.who.get(a);
      if (!q) this.who.set(a, (q = { ph: Math.random(), due: 0 }));
      const run = Math.min(1, (a.speed || a.an?.speed || 0) / 4),
        talk = (a.an?.talk || 0) > 0.2;
      q.ph = (q.ph + dt / (3.7 - 2.3 * run)) % 1;
      /* out for a third of the time */
      if (!(q.ph < 0.33 || talk) || t < q.due) continue;
      q.due = t + (talk ? 0.24 + Math.random() * 0.3 : 0.11);
      const H = a.look?.h ?? 1.6,
        s = talk ? 0.35 : Math.sin((q.ph / 0.33) * Math.PI) * (0.6 + 0.4 * run);
      f.set(m[8], m[9], m[10]).normalize();
      v.set(m[12], m[13], m[14])
        .addScaledVector(f, 0.072 * H)
        .addScaledVector(new THREE.Vector3(m[4], m[5], m[6]).normalize(), 0.022 * H);
      const i = this.k++ % N;
      this.aP.setXYZW(i, v.x, v.y, v.z, t);
      this.aV.setXYZW(
        i,
        f.x + (Math.random() - 0.5) * 0.25,
        f.y - 0.12 + (Math.random() - 0.5) * 0.15,
        f.z + (Math.random() - 0.5) * 0.25,
        (0.25 + 0.75 * s) * Math.sqrt(k),
      );
      this.aP.needsUpdate = this.aV.needsUpdate = true;
    }
  }
}
