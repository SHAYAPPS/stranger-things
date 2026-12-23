// Daylight through a round window with a cross in it: exactly the air between the pane and the floor, dark where the cross is, and dust that is only there while it
// is in the light. Two draw calls.
import * as THREE from 'three';
import { U } from '../../gfx/materials';
import { rng, TAU, V } from '../../core/util';
export interface ShaftO {
  /** middle of the pane, and how big it is */
  at: THREE.Vector3;
  r: number;
  /** towards the sun */
  sun: THREE.Vector3;
  /** height of the floor it lands on */
  floor: number;
  c: THREE.ColorRepresentation;
  /** how thick the air is */
  i: number;
  /** half the width of the bars, as a part of r */
  bar?: number;
  /** how many specks */
  n?: number;
  /** how bright they are */
  dust?: number;
}
const COMMON = `uniform vec3 uW,uD;uniform float uR,uFl,uBar,uTime;
 /* back along the light to the plane of the window: where in the pane did this come through? 0,0 is the middle, 1 the rim */
 vec2 pane(vec3 p){float t=(p.z-uW.z)/uD.z;return (p.xy-uD.xy*t-uW.xy)/uR;}`;
export class Shaft {
  g = new THREE.Group();
  private u: Record<string, { value: any }>;
  constructor(o: ShaftO) {
    const d = o.sun.clone().normalize().negate(),
      N = 40,
      P: number[] = [],
      I: number[] = [],
      down = (x: number, y: number) => {
        const q = V(o.at.x + x, o.at.y + y, o.at.z);
        return q.addScaledVector(d, (o.floor + 0.004 - q.y) / d.y);
      };
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU,
        x = Math.sin(a) * o.r,
        y = Math.cos(a) * o.r;
      P.push(o.at.x + x, o.at.y + y, o.at.z, ...down(x, y).toArray());
      if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const c = P.length / 3,
      mid = down(0, 0);
    P.push(...o.at.toArray(), ...mid.toArray());
    for (let i = 0; i < N; i++) I.push(c, i * 2, i * 2 + 2, c + 1, i * 2 + 3, i * 2 + 1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setIndex(I);
    geo.computeBoundingSphere();
    this.u = {
      uTime: U.uTime,
      uW: { value: o.at.clone() },
      uD: { value: d },
      uR: { value: o.r },
      uFl: { value: o.floor },
      uBar: { value: o.bar ?? 0.035 },
      uC: { value: new THREE.Color(o.c) },
      uI: { value: o.i },
      uK: { value: 1 },
      uDust: { value: o.dust ?? 1 },
      uLen: { value: mid.distanceTo(o.at) },
    };
    const air = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 vP;uniform vec3 uC;uniform float uI,uK,uLen;${COMMON}
         float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
         float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
         /* how much of the way from a to b lies behind a bar */
         vec2 slab(float o,float s){s=abs(s)<1e-4?1e-4:s;float a=(-uBar-o)/s,b=(uBar-o)/s;return vec2(min(a,b),max(a,b));}
         float cut(vec2 q,float a,float b){return max(0.,min(q.y,b)-max(q.x,a));}
         void main(){
          vec3 ro=cameraPosition,rd=normalize(vP-ro);vec2 o=pane(ro),s=pane(ro+rd)-o;
          /* the faces look inwards. From outside the near side of it is drawn, from inside the far one */
          bool in_=dot(o,o)<1.&&ro.y>uFl&&ro.z<uW.z;if(in_!=gl_FrontFacing)discard;
          float A=dot(s,s),B=dot(o,s),D=B*B-A*(dot(o,o)-1.);if(D<=0.)discard;D=sqrt(D);
          float t0=max(0.,(-B-D)/A),t1=(-B+D)/A;
          if(rd.y<0.)t1=min(t1,(uFl-ro.y)/rd.y);
          if(rd.z>0.)t1=min(t1,(uW.z-ro.z)/rd.z);
          if(t1<=t0)discard;
          vec2 a=slab(o.x,s.x),b=slab(o.y,s.y);
          float L=t1-t0-cut(a,t0,t1)-cut(b,t0,t1)+max(0.,min(min(a.y,b.y),t1)-max(max(a.x,b.x),t0));
          vec3 m=ro+rd*mix(t0,t1,.5),q=ro+rd*mix(t0,t1,.2),z=vec3(uTime*.05,-uTime*.03,uTime*.04);
          float w=.62+.42*n(m*1.7+z)+.34*n(q*4.1-z*1.6),far=clamp((m.z-uW.z)/uD.z/uLen,0.,1.);
          /* dust throws light forwards: it is brightest for whoever looks towards the window */
          float f=max(dot(rd,-uD),0.);
          gl_FragColor=vec4(uC*uK*uI*(1.-exp(-1.5*L))*w*mix(1.,.62,far)*(.6+1.1*f*f*f),1.);}`,
      }),
    );
    air.renderOrder = 4;
    air.matrixAutoUpdate = false;
    this.g.add(air);
    const n = o.n ?? 0;
    if (!n) return;
    const q = new THREE.PlaneGeometry(1, 1),
      s = new THREE.InstancedBufferGeometry(),
      r = rng(41),
      R = new Float32Array(n * 4).map(() => r());
    s.index = q.index;
    s.setAttribute('position', q.attributes.position);
    s.setAttribute('uv', q.attributes.uv);
    s.setAttribute('aR', new THREE.InstancedBufferAttribute(R, 4));
    s.instanceCount = n;
    s.boundingSphere = geo.boundingSphere!.clone();
    const specks = new THREE.Mesh(
      s,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec4 aR;varying vec2 vU;varying float vA;uniform float uK,uDust;${COMMON}
         void main(){
          /* it wanders across the pane and slowly down the light, and is seen for as long as it is in it */
          float t=uTime*(.5+aR.w);vec2 e=mod(aR.xy*2.4+vec2(.021,-.013)*t+.09*vec2(sin(t*.31+aR.z*40.),cos(t*.27+aR.x*40.)),2.4)-1.2;
          vec3 p=vec3(uW.xy+e*uR,uW.z);float l=(uFl-p.y)/uD.y;p+=uD*l*fract(aR.z+t*.0045);p.y+=.03*sin(t*.4+aR.y*30.);
          vec2 m=pane(p);float in_=smoothstep(1.,.93,length(m))*smoothstep(uBar*.8,uBar*1.8,min(abs(m.x),abs(m.y)))*step(uFl,p.y);
          vec4 v=viewMatrix*vec4(p,1.);float d=length(v.xyz),z=.0042*(.5+1.1*aR.w*aR.w),px=d*.0013,k=max(z,px);
          vA=uK*uDust*in_*smoothstep(.3,1.1,d)*min(1.,z/px)*(.25+1.6*pow(.5+.5*sin(t*(1.3+2.*aR.x)+aR.y*50.),3.));
          vU=uv;v.xy+=position.xy*k*2.2;gl_Position=projectionMatrix*v;if(vA<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
        fragmentShader:
          'varying vec2 vU;varying float vA;uniform vec3 uC;void main(){float a=smoothstep(.5,.08,length(vU-.5));gl_FragColor=vec4(uC*a*vA*2.2,1.);}',
      }),
    );
    specks.renderOrder = 5;
    specks.matrixAutoUpdate = false;
    this.g.add(specks);
  }
  /** how much of it there is just now, 0 to 1 */
  set k(v: number) {
    this.u.uK.value = v;
    this.g.visible = v > 0.004;
  }
}
