// Sunlight you can see: the air in a room, lit through a row of windows. A slanted box behind the glass is walked through in a few steps,
// and at every step the shader asks whether the sun gets there (glass, or a bar, or a paper leaf?).
import * as THREE from 'three';
import type { World } from '../../core/world';
import { FOG_PARS, U } from '../../gfx/materials';
export interface BeamO {
  /** lower left corner of the lit wall, seen from inside, and the two edges of it */
  o: THREE.Vector3;
  a: THREE.Vector3;
  b: THREE.Vector3;
  /** where the light goes, as long as it goes */
  d: THREE.Vector3;
  c: string;
  i: number;
  /** GLSL: how much light comes through at p (0..1 along a, 0..1 up b); q is the same in metres */
  mask: string;
  /** the walls and the floor it ends at: x0, y0, z0, x1, y1, z1 */
  room: [number, number, number, number, number, number];
  steps?: number;
}
export function beam(w: World, o: BeamO) {
  const W = o.a.length(),
    H = o.b.length(),
    M = new THREE.Matrix4().makeBasis(o.a, o.b, o.d).setPosition(o.o),
    g = new THREE.BoxGeometry(1, 1, 1);
  g.translate(0.5, 0.5, 0.5);
  if (M.determinant() < 0) {
    const ix = g.index!.array as Uint16Array;
    for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  }
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uM: { value: M.clone().invert() },
      uC: { value: new THREE.Color(o.c) },
      uI: { value: o.i },
      uA: { value: new THREE.Vector3(...o.room.slice(0, 3)) },
      uB: { value: new THREE.Vector3(...o.room.slice(3, 6)) },
    } as any,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    vertexShader: 'varying vec3 vWP;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vWP;uniform mat4 uM;uniform vec3 uC,uA,uB;uniform float uI,uTime;${FOG_PARS}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float bar(float v,float n,float w){float q=abs(fract(v*n+.5)-.5)/n;return smoothstep(w*.35,w,q);}
float sunAt(vec2 p,vec2 q){${o.mask}}
void main(){
 vec3 dw=vWP-cameraPosition;float L=length(dw);dw/=L;
 vec3 ro=(uM*vec4(vWP,1.)).xyz,rd=(uM*vec4(dw,0.)).xyz;
 vec3 iv=1./(rd+vec3(1e-6)),t1=max((vec3(0.)-ro)*iv,(vec3(1.)-ro)*iv);float T=min(t1.x,min(t1.y,t1.z));
 vec3 wv=1./(dw+vec3(1e-6)),w1=max((uA-vWP)*wv,(uB-vWP)*wv);T=min(T,min(w1.x,min(w1.y,w1.z)));
 if(T<=0.)discard;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;
 const int N=${o.steps ?? 9};
 for(int k=0;k<N;k++){float t=T*(float(k)+j)/float(N);vec3 p=ro+rd*t,x=vWP+dw*t;
  float e=smoothstep(1.,.45,p.z)*smoothstep(0.,.02,p.z);
  s+=sunAt(p.xy,p.xy*vec2(${W.toFixed(3)},${H.toFixed(3)}))*e*(.55+.9*n3(x*1.9+vec3(uTime*.05,-uTime*.03,uTime*.04)));}
 float a=s/float(N)*(1.-exp(-T*.55));
 /* brighter when you look towards the window */
 float f=max(dot(dw,normalize(uSunDir)),0.);a*=.55+1.6*f*f*f;
 gl_FragColor=vec4(uC*a*uI,1.);}`,
  });
  const q = new THREE.Mesh(g, m);
  q.matrixAutoUpdate = false;
  q.matrix.copy(M);
  q.renderOrder = 5;
  q.frustumCulled = false;
  q.castShadow = false;
  w.scene.add(q);
  w.disposables.push(m);
  return q;
}
