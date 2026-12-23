// Windows let light in. Nobody has to say where they are: every pane of glass in a wall is found by its material when a level opens, then this works
// out which side the room is on, how much of the pane the sun (or the moon) really shines through, past trees, porch roofs and curtains,
// and draws the shaft it throws across the room. The walls (bounce.ts) get the daylight. One draw call.
import * as THREE from 'three';
import type { World } from '../core/world';
import { FOG_PARS, NOISE, U } from './materials';
export interface Pane {
  /** its middle, the way into the room, and to the right */
  p: THREE.Vector3;
  n: THREE.Vector3;
  x: THREE.Vector3;
  w: number;
  h: number;
  floor: number;
  /** the part the sun comes through: left, right, bottom, top in meters from the middle; and how much of the pane that is, 0 to 1 */
  open: [number, number, number, number];
  sun: number;
  /** how far it gets, and where it lands */
  L: number;
  hit: THREE.Vector3;
}
const GLASS = /^(iglass|shellglass|roomglass)/,
  COLS = 9,
  ROWS = 5;
const o = new THREE.Vector3(),
  d = new THREE.Vector3();
/** how closed in a place is: of sixteen looks round, how many end at a wall */
export function walled(w: World, p: THREE.Vector3) {
  let n = 0;
  for (let i = 0; i < 16; i++) if (w.phys.ray(p, d.set(Math.sin(i * 0.3927), 0, Math.cos(i * 0.3927)), 11) < 10.9) n++;
  return n;
}
/** every window of the rooms in this level */
export function windows(w: World): Pane[] {
  const out: Pane[] = [],
    e = w.env,
    zones = w.zones.filter((z) => z.interior);
  if (e.deep || (!e.interior && !zones.length)) return out;
  w.scene.updateMatrixWorld(true);
  const q = [0, 1, 2, 3].map(() => new THREE.Vector3());
  w.scene.traverse((m: any) => {
    if (!m.isMesh || !GLASS.test(m.material?.name || '')) return;
    const P = m.geometry.attributes.position,
      I = m.geometry.index;
    if (!I) return;
    for (let i = 0; i + 5 < I.count; i += 6) {
      const a = I.getX(i);
      if (I.getX(i + 1) !== a + 1 || I.getX(i + 5) !== a + 3) continue;
      for (let k = 0; k < 4; k++) q[k].fromBufferAttribute(P, a + k).applyMatrix4(m.matrixWorld);
      const p = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25),
        x = q[1].clone().sub(q[0]),
        W = x.length(),
        H = q[3].distanceTo(q[0]);
      if (W < 0.35 || H < 0.35 || Math.abs(x.y) > 0.05 * W || Math.abs(q[3].y - q[0].y) < 0.9 * H) continue;
      if (out.some((v) => v.p.distanceToSquared(p) < 0.02)) continue;
      x.divideScalar(W);
      const n = new THREE.Vector3(-x.z, 0, x.x),
        side = (s: number) => {
          o.copy(p).addScaledVector(n, 0.5 * s);
          if (!e.interior && !zones.some((z) => o.x > z.box[0] && o.x < z.box[2] && o.z > z.box[1] && o.z < z.box[3] && o.y > z.y0 && o.y < z.y1))
            return 0;
          return walled(w, o);
        },
        s1 = side(1),
        s2 = side(-1);
      if (Math.max(s1, s2) < 11 || s1 === s2) continue;
      if (s2 > s1) n.negate();
      const floor = w.phys.ground(p.x + n.x * 0.6, p.z + n.z * 0.6, p.y - H / 2 + 0.2, 0);
      out.push({ p, n, x, w: W, h: H, floor, open: [0, 0, 0, 0], sun: 0, L: 0, hit: new THREE.Vector3() });
    }
  });
  if (e.sun && e.sun.i > 0.2) shine(w, out, d.fromArray(e.sun.dir).normalize().clone());
  return out;
}
/** which part of every pane the sun gets through. Everything that throws a shadow is looked at once, as the sun sees it through the pane */
function shine(w: World, panes: Pane[], D: THREE.Vector3) {
  const P = panes.filter((p) => -p.n.dot(D) > 0.1 && D.y > 0.04);
  if (!P.length) return;
  const shut = P.map(() => new Uint8Array(COLS * ROWS)),
    M = new THREE.Matrix4(),
    s = new THREE.Sphere(),
    a = [0, 0, 0],
    b = [0, 0, 0],
    t = [0, 0, 0];
  w.scene.traverse((m: any) => {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.castShadow || m.material?.transparent || !m.geometry.index) return;
    const g = m.geometry as THREE.BufferGeometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    s.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld);
    const V = g.attributes.position.array as Float32Array,
      I = g.index!.array,
      st = (g.attributes.position as any).isInterleavedBufferAttribute ? 0 : 3;
    if (!st) return;
    M.copy(m.matrixWorld);
    const e = M.elements;
    P.forEach((p, k) => {
      /* is it anywhere near the way of the light? */
      o.subVectors(s.center, p.p);
      const al = o.dot(D);
      if (al < -s.radius - 0.8 || o.addScaledVector(D, -Math.max(al, 0)).length() > s.radius + p.w + p.h) return;
      const nd = D.dot(p.n),
        S = shut[k];
      for (let i = 0; i < I.length; i += 3) {
        for (let j = 0; j < 3; j++) {
          const v = I[i + j] * 3,
            x = V[v],
            y = V[v + 1],
            z = V[v + 2],
            X = e[0] * x + e[4] * y + e[8] * z + e[12] - p.p.x,
            Y = e[1] * x + e[5] * y + e[9] * z + e[13] - p.p.y,
            Z = e[2] * x + e[6] * y + e[10] * z + e[14] - p.p.z,
            T = (X * p.n.x + Z * p.n.z) / nd;
          t[j] = T;
          a[j] = (X - T * D.x) * p.x.x + (Z - T * D.z) * p.x.z;
          b[j] = Y - T * D.y;
        }
        /* behind the wall it is only what hangs right in front of the pane that counts: curtains, a blind */
        if ((t[0] < -0.6 && t[1] < -0.6 && t[2] < -0.6) || (t[0] > 45 && t[1] > 45 && t[2] > 45)) continue;
        const hw = p.w / 2,
          hh = p.h / 2;
        if ((a[0] > hw && a[1] > hw && a[2] > hw) || (a[0] < -hw && a[1] < -hw && a[2] < -hw)) continue;
        if ((b[0] > hh && b[1] > hh && b[2] > hh) || (b[0] < -hh && b[1] < -hh && b[2] < -hh)) continue;
        const den = (b[1] - b[2]) * (a[0] - a[2]) + (a[2] - a[1]) * (b[0] - b[2]);
        if (Math.abs(den) < 1e-9) continue;
        for (let r = 0; r < ROWS; r++)
          for (let c = 0; c < COLS; c++) {
            if (S[r * COLS + c]) continue;
            const x = ((c + 0.5) / COLS - 0.5) * p.w,
              y = ((r + 0.5) / ROWS - 0.5) * p.h,
              l0 = ((b[1] - b[2]) * (x - a[2]) + (a[2] - a[1]) * (y - b[2])) / den,
              l1 = ((b[2] - b[0]) * (x - a[2]) + (a[0] - a[2]) * (y - b[2])) / den;
            if (l0 < 0 || l1 < 0 || l0 + l1 > 1) continue;
            const T = l0 * t[0] + l1 * t[1] + (1 - l0 - l1) * t[2];
            if (T > 0.14 || (T < -0.06 && T > -0.6)) S[r * COLS + c] = 1;
          }
      }
    });
  });
  P.forEach((p, k) => {
    const S = shut[k],
      col = Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, (_, r) => 1 - S[r * COLS + c]).reduce((x, y) => x + y)),
      row = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => 1 - S[r * COLS + c]).reduce((x, y) => x + y)),
      c0 = col.findIndex((v) => v >= 2),
      c1 = COLS - 1 - [...col].reverse().findIndex((v) => v >= 2),
      r0 = row.findIndex((v) => v >= 3),
      r1 = ROWS - 1 - [...row].reverse().findIndex((v) => v >= 3);
    if (c0 < 0 || r0 < 0) return;
    p.open = [(c0 / COLS - 0.5) * p.w, ((c1 + 1) / COLS - 0.5) * p.w, (r0 / ROWS - 0.5) * p.h, ((r1 + 1) / ROWS - 0.5) * p.h];
    p.sun = ((p.open[1] - p.open[0]) * (p.open[3] - p.open[2])) / (p.w * p.h);
    /* down to the floor, or to the wall on the other side */
    const mid = o
      .copy(p.p)
      .addScaledVector(p.x, (p.open[0] + p.open[1]) / 2)
      .addScaledVector(p.n, 0.2);
    mid.y += (p.open[2] + p.open[3]) / 2;
    const down = (mid.y - p.floor) / D.y,
      far = w.phys.ray(mid, d.copy(D).negate(), Math.min(down, 14));
    p.hit.copy(mid).addScaledVector(D, -far);
    p.L = Math.min((p.p.y + p.open[3] - p.floor) / D.y, far < down - 0.3 ? far + 0.2 : 14);
  });
}
/** the shafts themselves: slanted boxes of light. How bright a spot is follows from how much of the box you look through */
export class Shafts {
  mesh: THREE.Mesh;
  private a: Record<string, THREE.InstancedBufferAttribute> = {};
  private N = 24;
  constructor() {
    const g = new THREE.InstancedBufferGeometry(),
      q = new THREE.BoxGeometry(2, 2, 1).translate(0, 0, 0.5);
    g.index = q.index;
    g.setAttribute('position', q.attributes.position);
    for (const [k, n] of [['aO', 4], ['aX', 4], ['aL', 3]] as const) g.setAttribute(k, (this.a[k] = new THREE.InstancedBufferAttribute(new Float32Array(this.N * n), n))); // prettier-ignore
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...U, uK: { value: 1 } } as any,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        /* middle and half height; to the right and half width; length, floor, strength */
        vertexShader: `attribute vec4 aO,aX;attribute vec3 aL;uniform vec3 uSunDir;varying vec3 vWP,vL;varying vec4 vO,vX;void main(){vO=aO;vX=aX;vL=aL;vWP=aO.xyz+aX.xyz*aX.w*position.x+vec3(0.,aO.w*position.y,0.)-uSunDir*position.z*aL.x;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
        fragmentShader: `varying vec3 vWP,vL;varying vec4 vO,vX;uniform vec3 uSunC;uniform float uK,uTime;${FOG_PARS}${NOISE}
         vec3 box(vec3 q,vec3 n,float nd){float t=dot(q,n)/nd;vec3 r=q-t*uSunDir;return vec3(dot(r,vX.xyz)/vX.w,r.y/vO.w,-t/vL.x);}
         float sp(vec3 p){vec3 q=p*vec3(11.,10.,11.)+vec3(uTime*.17,-uTime*.10,uTime*.13),i=floor(q);float r=ph_(i.xy+i.z*17.3);return step(.86,r)*smoothstep(.16,.02,length(fract(q)-.5-.3*(vec3(ph_(i.yz+3.),ph_(i.zx+7.),ph_(i.xy+11.))-.5)))*(.5+.5*sin(uTime*(.7+r)+r*60.));}
         void main(){vec3 n=vec3(-vX.z,0.,vX.x),rd=normalize(vWP-cameraPosition);float nd=dot(uSunDir,n);vec3 a=box(cameraPosition-vO.xyz,n,nd),b=box(rd,n,nd);
          vec3 iv=1./(b+vec3(equal(b,vec3(0.)))*1e-5),lo=(vec3(-1.,-1.,0.)-a)*iv,hi=(vec3(1.)-a)*iv,m0=min(lo,hi),m1=max(lo,hi);float t0=max(max(m0.x,max(m0.y,m0.z)),0.),t1=min(m1.x,min(m1.y,m1.z));
          if(rd.y<0.)t1=min(t1,(vL.y-cameraPosition.y)/rd.y);float T=t1-t0;if(T<=0.)discard;vec3 p=cameraPosition+rd*(t0+T*.5);float s=clamp(a.z+b.z*(t0+T*.5),0.,1.);
          float smoke=pv_(p.xz*1.3+vec2(uTime*.05,p.y*1.1))*.6+pv_(p.xy*2.9-vec2(uTime*.04,p.z*1.7))*.4,g=(1.-exp(-T*.55))*(.62+.76*smoke)*mix(1.,.35,s)*(1.+2.2*pow(max(dot(rd,uSunDir),0.),4.));
          float ds=length(p-cameraPosition),dust=(sp(cameraPosition+rd*(t0+T*.3))+sp(p)+sp(cameraPosition+rd*(t0+T*.75)))*(1.-smoothstep(3.,8.,ds))*smoothstep(.0,.25,T);gl_FragColor=vec4(uSunC*(g*.030+dust*.10)*vL.z*uK*smoothstep(.1,1.2,ds),1.);}`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.visible = false;
  }
  apply(w: World, panes: Pane[]) {
    let n = 0;
    for (const p of panes) {
      if (p.sun < 0.08 || n >= this.N) continue;
      const [l, r, b, t] = p.open,
        c = o.copy(p.p).addScaledVector(p.x, (l + r) / 2);
      this.a.aO.setXYZW(n, c.x, c.y + (b + t) / 2, c.z, (t - b) / 2);
      this.a.aX.setXYZW(n, p.x.x, 0, p.x.z, (r - l) / 2);
      this.a.aL.setXYZ(n++, p.L, p.floor, Math.min(1, 0.45 + p.sun * 0.55));
    }
    for (const k in this.a) this.a[k].needsUpdate = true;
    (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = n;
    (this.mesh.material as THREE.ShaderMaterial).uniforms.uK.value = w.env.shafts ?? 1;
    this.mesh.visible = n > 0;
  }
}
