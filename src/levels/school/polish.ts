// Floor polish. A waxed floor shows the lamps above it and the bright doors at its end, long and soft, and that is most of what a school
// looks like. Mirrors are expensive, so this one only knows what there is to see: a few lamps and one doorway. Everything else stays matt.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
export interface Polish {
  m: THREE.MeshStandardMaterial;
  /** lamps on the ceiling: x, z and how bright (0 is off) */
  lamps: THREE.Vector3[];
  /** colour and brightness of the light in the doorway */
  door: THREE.Color;
  /** colour of the lamps */
  lamp: THREE.Color;
  /** 0 dull, 1 waxed yesterday */
  wax: { value: number };
}
const N = 8;
/**
 * `half`: half the length (along x) and width of a lamp; `ceil` its height. `gate`: the doorway, as the x of a wall that faces along x,
 * and its edges z0, z1, y0, y1
 */
export function polish(
  key: string,
  kind: string,
  o: { rough?: number; half?: [number, number]; ceil: number; gate: [x: number, z0: number, z1: number, y0: number, y1: number]; bump?: number },
): Polish {
  const m = mat(kind, { rough: o.rough ?? 0.62, env: 0.12, bump: o.bump ?? 0.35, key: 'polish:' + key }) as any;
  if (!m.userData.polish) {
    const P: Polish = {
        m,
        lamps: Array.from({ length: N }, () => new THREE.Vector3(0, 0, 0)),
        door: new THREE.Color(0, 0, 0),
        lamp: new THREE.Color('#dcefe2'),
        wax: { value: 1 },
      },
      was = m.onBeforeCompile,
      D = m.customProgramCacheKey();
    m.userData.polish = P;
    m.onBeforeCompile = (s: any, r: any) => {
      was(s, r);
      Object.assign(s.uniforms, {
        uPL: { value: P.lamps },
        uPC: { value: P.lamp },
        uPD: { value: P.door },
        uPW: P.wax,
        uPG: { value: new THREE.Vector4(o.gate[1], o.gate[2], o.gate[3], o.gate[4]) },
        uPX: { value: new THREE.Vector4(o.gate[0], o.ceil, o.half?.[0] ?? 0.62, o.half?.[1] ?? 0.09) },
      });
      s.fragmentShader = s.fragmentShader
        .replace(
          'void main() {',
          `uniform vec3 uPL[${N}],uPC,uPD;uniform vec4 uPG,uPX;uniform float uPW;
float pH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float pN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pH(i),pH(i+vec2(1,0)),f.x),mix(pH(i+vec2(0,1)),pH(i+vec2(1,1)),f.x),f.y);}
float pB(float v,float a,float b,float s){return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v));}
void main() {`,
        )
        .replace(
          '#include <opaque_fragment>',
          `{
 vec3 vd=normalize(vWP-cameraPosition);
 /* the wax is never quite flat, and it is worn where everybody walks */
 vec2 wo=vec2(pN(vWP.xz*1.7)-.5,pN(vWP.xz*1.7+19.)-.5)*.016+vec2(pN(vWP.xz*9.)-.5,pN(vWP.xz*9.+7.)-.5)*.005;
 vec3 nn=normalize(vec3(wo.x,1.,wo.y)),rr=reflect(vd,nn);
 float cs=max(dot(-vd,nn),0.),fr=.045+.955*pow(1.-cs,5.),wx=uPW*(.62+.38*smoothstep(.25,.7,pN(vWP.xz*vec2(.35,1.9)+3.)));
 vec3 lt=vec3(0.);
 if(rr.y>.002){float tc=(uPX.y-vWP.y)/rr.y;vec2 h=vWP.xz+rr.xz*tc;float bl=.03+.035*tc;
  for(int i=0;i<${N};i++){vec3 q=uPL[i];if(q.z<=0.)continue;lt+=uPC*q.z*pB(h.x,q.x-uPX.z,q.x+uPX.z,bl)*pB(h.y,q.y-uPX.w,q.y+uPX.w,bl*.6);}}
 if(rr.x*(uPX.x-vWP.x)>0.){float td=(uPX.x-vWP.x)/rr.x;vec3 h=vWP+rr*td;float bl=.05+.012*td,mz=(uPG.x+uPG.y)*.5;
  lt+=uPD*pB(h.z,uPG.x,uPG.y,bl)*pB(h.y,uPG.z,uPG.w,bl)*(1.-.75*pB(h.z,mz-.06,mz+.06,bl*.5));}
 outgoingLight=outgoingLight*(1.-fr*.35*wx)+lt*fr*wx;
}
#include <opaque_fragment>`,
        );
    };
    m.customProgramCacheKey = () => D + 'POLISH';
  }
  return m.userData.polish;
}
