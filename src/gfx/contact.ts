// Where things stand on the ground: soft dark patches under feet, dogs, crates and cars, and along the foot of every wall.
// Two draw calls for a whole level. Nobody has to ask for them: people come from `w.actors`, the rest from the solid shapes in `w.phys`.
import * as THREE from 'three';
import type { World } from '../core/world';
import type { Col } from '../core/phys';
import { FOG_PARS, U } from './materials';
import { clamp } from '../core/util';
const MAX = 200;
const FRAG = `varying vec4 vQ;varying vec3 vWP;varying vec2 vK;${FOG_PARS}
 void main(){vec2 d=abs(vQ.xy)-vQ.zw;float o=length(max(d,0.))+min(max(d.x,d.y),0.),a=1.-smoothstep(-.3*vK.y,vK.y,o);a*=sqrt(a)*vK.x;
  vec3 f=fogApply(vec3(0.),vWP);a*=1.-clamp(dot(f,vec3(1.))/max(dot(uFogCol,vec3(1.)),1e-3),0.,1.);if(a<.004)discard;gl_FragColor=vec4(vec3(1.-a),1.);}`;
const material = (vertexShader: string) =>
  new THREE.ShaderMaterial({
    uniforms: U as any,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    blending: THREE.MultiplyBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
    vertexShader,
    fragmentShader: FRAG,
  });
/** what is worth a patch: something solid that stands on the ground, seen, and is neither a floor nor a hidden fence */
const stands = (c: Col, land: number) => {
  if (c.k === 2 || c.off || c.y1 - c.y0 < 0.22 || (c.hw > 5 && c.hd > 5)) return false;
  return c.k === 1 ? c.hw < 2.5 : c.y0 > land - 0.35;
};
export class Contact {
  g = new THREE.Group();
  private still: THREE.Mesh | null = null;
  private move: THREE.Mesh;
  private aP: THREE.InstancedBufferAttribute;
  private aS: THREE.InstancedBufferAttribute;
  private aK: THREE.InstancedBufferAttribute;
  private mS = material(
    `attribute vec4 aQ;attribute vec2 aK;varying vec4 vQ;varying vec3 vWP;varying vec2 vK;void main(){vQ=aQ;vK=aK;vWP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  );
  /** how dark: without corner shading in the lens the patches have to do more */
  k = 1;
  constructor() {
    const g = new THREE.InstancedBufferGeometry(),
      a = (n: number) => {
        const q = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n);
        q.setUsage(THREE.DynamicDrawUsage);
        return q;
      };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    /* place and turn, half size and which way the ground leans, darkness and softness */
    g.setAttribute('aP', (this.aP = a(4)));
    g.setAttribute('aS', (this.aS = a(4)));
    g.setAttribute('aK', (this.aK = a(2)));
    g.instanceCount = 0;
    this.move = new THREE.Mesh(
      g,
      material(
        `attribute vec4 aP,aS;attribute vec2 aK;varying vec4 vQ;varying vec3 vWP;varying vec2 vK;void main(){vec2 q=position.xz*(aS.xy+aK.y);vQ=vec4(q,aS.xy);vK=aK;float c=cos(aP.w),s=sin(aP.w);vec2 o=vec2(q.x*c+q.y*s,q.y*c-q.x*s);vWP=vec3(aP.x+o.x,aP.y+dot(o,aS.zw)+.012,aP.z+o.y);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
      ),
    );
    this.move.frustumCulled = false;
    this.move.renderOrder = 1;
    this.g.add(this.move);
  }
  /** once for every level: everything in it that stays where it is */
  apply(w: World, strong: boolean) {
    this.k = strong ? 1.35 : 1;
    if (this.still) {
      this.still.geometry.dispose();
      this.still.removeFromParent();
      this.still = null;
    }
    const p: number[] = [],
      q: number[] = [],
      k: number[] = [],
      ix: number[] = [],
      ph = w.phys,
      was = new Set<string>();
    for (const c of ph.cols) {
      const land = ph.height(c.x, c.z);
      if (!stands(c, land)) continue;
      const id = [c.x, c.z, c.hw, c.hd].map((v) => v.toFixed(2)).join();
      if (was.has(id)) continue;
      was.add(id);
      const wall = c.k === 0 && Math.min(c.hw, c.hd) < 0.2 && c.y1 - c.y0 > 1.6,
        soft = c.k === 1 ? 0.16 + c.hw * 0.7 : wall ? 0.4 : clamp(0.14 + Math.min(c.hw, c.hd) * 0.45, 0.16, 0.6),
        dark = (c.k === 1 ? 0.6 : wall ? 0.34 : 0.6) * this.k,
        hw = c.hw + soft,
        hd = c.hd + soft,
        y0 = Math.max(land, c.y0),
        nx = clamp(Math.ceil(hw), 1, 24),
        nz = clamp(Math.ceil(hd), 1, 24),
        b = p.length / 3;
      for (let j = 0; j <= nz; j++)
        for (let i = 0; i <= nx; i++) {
          const x = ((2 * i) / nx - 1) * hw,
            z = ((2 * j) / nz - 1) * hd,
            X = c.x + x * c.c + z * c.s,
            Z = c.z - x * c.s + z * c.c,
            /* where the patch hangs over an edge it stays at the height the thing stands on */
            g = ph.ground(X, Z, y0 + 0.12, 0);
          p.push(X, (g < y0 - 0.3 ? y0 : g) + 0.012, Z);
          q.push(x, z, c.k === 1 ? c.hw * 0.75 : c.hw, c.k === 1 ? c.hw * 0.75 : c.hd);
          k.push(dark, soft);
          if (i < nx && j < nz) {
            const v = b + j * (nx + 1) + i;
            ix.push(v, v + nx + 1, v + 1, v + 1, v + nx + 1, v + nx + 2);
          }
        }
    }
    if (!ix.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 4));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 2));
    g.setIndex(ix);
    this.still = new THREE.Mesh(g, this.mS);
    this.still.frustumCulled = false;
    this.still.renderOrder = 1;
    this.g.add(this.still);
  }
  private n = 0;
  private put(w: World, x: number, y: number, z: number, yaw: number, hw: number, hd: number, soft: number, dark: number) {
    if (this.n >= MAX || dark < 0.02) return;
    const h = w.phys.height,
      e = 0.35,
      i = this.n++;
    this.aP.setXYZW(i, x, y, z, yaw);
    /* on a floor or a pavement the ground is level, on the land it leans */
    if (y - h(x, z) > 0.12) this.aS.setXYZW(i, hw, hd, 0, 0);
    else this.aS.setXYZW(i, hw, hd, (h(x + e, z) - h(x - e, z)) / (2 * e), (h(x, z + e) - h(x, z - e)) / (2 * e));
    this.aK.setXY(i, Math.min(dark, 0.92), soft);
  }
  /** once a frame: people, animals and whatever solid moves */
  update(w: World, cam: THREE.Vector3) {
    this.n = 0;
    for (const a of w.actors as any[]) {
      const r = a.root as THREE.Object3D;
      if (!r?.visible || !r.parent) continue;
      const at = r.position,
        near = Math.hypot(at.x - cam.x, at.z - cam.z);
      if (near > 45 || Math.abs(at.y - cam.y) > 14) continue;
      const B = a.B?.bones,
        yaw = a.yaw ?? 0,
        H = a.look?.h ?? 1.6;
      if (!B?.ftL) {
        const g = w.phys.ground(at.x, at.z, at.y + 0.3);
        this.put(w, at.x, g, at.z, yaw, 0.07, 0.26, 0.2, 0.62 * this.k * clamp(1 - (at.y - g) / 0.6));
        continue;
      }
      /* under the body: dark when somebody sits or crouches low, light when they jump */
      const hip = B.hips?.matrixWorld.elements,
        hx = hip ? hip[12] : at.x,
        hz = hip ? hip[14] : at.z,
        off = Math.hypot(hx - at.x, hz - at.z) < 1.5,
        g = w.phys.ground(at.x, at.z, at.y + 0.3),
        up = clamp(1 - (at.y - g) / 0.9);
      this.put(w, off ? hx : at.x, g, off ? hz : at.z, yaw, 0.1 * H, 0.06 * H, 0.24 * H, 0.46 * this.k * up);
      if (near < 16)
        for (const f of [B.ftL, B.ftR]) {
          const m = f.matrixWorld.elements,
            x = m[12] + Math.sin(yaw) * 0.035 * H,
            z = m[14] + Math.cos(yaw) * 0.035 * H;
          if (Math.hypot(x - at.x, z - at.z) > 1.5) continue;
          const y = w.phys.ground(x, z, at.y + 0.3);
          this.put(w, x, y, z, yaw, 0.018 * H, 0.055 * H, 0.055 * H, 0.66 * this.k * clamp(1.25 - (m[13] - y - 0.055 * H) / 0.1));
        }
    }
    for (const c of w.phys.dyn) {
      if (c.off || c.k === 2 || c.y1 - c.y0 < 0.22) continue;
      this.put(w, c.x, w.phys.height(c.x, c.z), c.z, Math.atan2(c.s, c.c), c.hw, c.hd, 0.4, 0.55 * this.k);
    }
    (this.move.geometry as THREE.InstancedBufferGeometry).instanceCount = this.n;
    this.move.visible = this.n > 0;
    this.aP.needsUpdate = this.aS.needsUpdate = this.aK.needsUpdate = this.n > 0;
  }
}
