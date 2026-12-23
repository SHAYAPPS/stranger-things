import * as THREE from 'three';
import { U, CAUSTIC, FOG_PARS } from './materials';
export interface SkyDef {
  top: any;
  mid: any;
  low: any;
  sun?: number[];
  sunCol?: any;
  sunSize?: number;
  stars?: number;
  cloud?: number;
  cloudCol?: any;
  cloudLit?: any;
  moon?: number[];
  moonI?: number;
  ground?: any;
}
const mkUni = () => ({
  uTop: { value: new THREE.Color() },
  uMid: { value: new THREE.Color() },
  uLow: { value: new THREE.Color() },
  uSun: { value: new THREE.Vector3(0, 1, 0) },
  uSunCol: { value: new THREE.Color() },
  uSS: { value: 1 },
  uStars: { value: 0 },
  uCloud: { value: 0 },
  uCC: { value: new THREE.Color() },
  uCL: { value: new THREE.Color() },
  uMoon: { value: new THREE.Vector3(0, -1, 0) },
  uMI: { value: 0 },
  uGround: { value: new THREE.Color() },
  uTime: U.uTime,
});
const FS = /* glsl */ `
uniform vec3 uTop,uMid,uLow,uSun,uSunCol,uCC,uCL,uMoon,uGround;uniform float uSS,uStars,uCloud,uMI,uTime;varying vec3 vD;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float y=d.y;
 vec3 c=mix(uMid,uTop,pow(smoothstep(0.,.75,y),.62));c=mix(uLow,c,smoothstep(-.02,.24,y));
 float s=max(dot(d,uSun),0.);c+=uSunCol*(pow(s,6.)*.22+pow(s,40.)*.55+smoothstep(1.-.0006*uSS,1.-.0004*uSS,s)*14.);
 if(uStars>0.){vec3 a=abs(d);vec2 q=a.y>max(a.x,a.z)?d.xz/a.y:(a.x>a.z?d.yz/a.x:d.xy/a.z);q*=70.;vec2 i=floor(q);float r=h(i+3.*step(a.x,a.z));vec2 o=vec2(h(i+7.),h(i+13.))-.5;float st=smoothstep(.10*r+.02,.0,length(fract(q)-.5-o*.7))*step(.80,r);c+=uStars*st*(.6+.4*sin(uTime*(1.+3.*r)+r*90.))*mix(vec3(.7,.8,1.),vec3(1.,.85,.7),fract(r*17.))*smoothstep(.02,.35,y);}
 if(uMI>0.){float m=dot(d,uMoon);float disc=smoothstep(.99945,.99955,m);vec3 t=normalize(cross(uMoon,vec3(0,1,0))),b=cross(t,uMoon);vec2 q=vec2(dot(d,t),dot(d,b))*40.;c=mix(c,vec3(1.,.95,.84)*(1.6+.9*fb(q*1.6+3.))*uMI,disc);c+=vec3(.55,.66,.9)*uMI*(pow(max(m,0.),300.)*.35+pow(max(m,0.),24.)*.06);}
 if(uCloud>0.&&y>.01){vec2 q=d.xz/(y+.14)*1.1+vec2(uTime*.004,0.);float f=fb(q),g=fb(q*2.7+f);float k=smoothstep(1.-uCloud,1.35-uCloud,f*.75+g*.42);float lit=pow(max(dot(d,uSun),0.),3.);vec3 cc=mix(uCC,uCL,clamp(lit*.8+.35*(g-.3),0.,1.));c=mix(c,cc,k*smoothstep(.01,.18,y)*.92);}
 c=mix(uGround,c,smoothstep(-.06,.0,y));gl_FragColor=vec4(c,1.);}
`;
const VS = 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}';
export class Sky {
  mesh: THREE.Mesh;
  u = mkUni();
  envRT: THREE.WebGLRenderTarget | null = null;
  constructor(public r: THREE.WebGLRenderer) {
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
  }
  set(d: SkyDef) {
    const u = this.u;
    u.uTop.value.set(d.top);
    u.uMid.value.set(d.mid);
    u.uLow.value.set(d.low);
    u.uSun.value.fromArray(d.sun || [0, -1, 0]).normalize();
    u.uSunCol.value.set(d.sunCol ?? 0);
    u.uSS.value = d.sunSize ?? 1;
    u.uStars.value = d.stars ?? 0;
    u.uCloud.value = d.cloud ?? 0;
    u.uCC.value.set(d.cloudCol ?? d.mid);
    u.uCL.value.set(d.cloudLit ?? d.mid);
    if (d.moon) {
      u.uMoon.value.fromArray(d.moon).normalize();
      u.uMI.value = d.moonI ?? 1;
    } else u.uMI.value = 0;
    u.uGround.value.set(d.ground ?? d.low);
    const s = new THREE.Scene(),
      m = this.mesh.clone();
    s.add(m);
    const g = new THREE.PMREMGenerator(this.r);
    this.envRT?.dispose();
    this.envRT = g.fromScene(s, 0.02, 0.1, 10);
    g.dispose();
    return this.envRT.texture;
  }
}
/** the lake from below: a rippling ceiling of light over the drowned town */
export function waterCeiling(y: number, size: number, col: any, moon = [20, -30]) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uC: { value: new THREE.Color(col) }, uMn: { value: new THREE.Vector2(moon[0], moon[1]) } } as any,
    side: THREE.DoubleSide,
    depthWrite: false,
    transparent: true,
    vertexShader: 'varying vec3 vWP;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vWP;uniform float uTime;uniform vec3 uC;uniform vec2 uMn;${FOG_PARS}${CAUSTIC}
    void main(){vec2 p=vWP.xz;float a=caus(p*.16,uTime*.35),b=caus(p*.41+3.,uTime*.5);float d=length(p-uMn);float g=exp(-d*d*.0022);vec3 c=uC*(.18+.8*a+.35*b)*(.35+2.6*g)+vec3(.75,.95,1.)*g*g*(.5+2.2*a);vec3 o=fogApply(c,mix(cameraPosition,vWP,.62));float e=1.-smoothstep(.55,1.,length((vWP.xz-cameraPosition.xz)/${(size * 0.5).toFixed(1)}));gl_FragColor=vec4(o,e);}`,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 1, 1), m);
  q.rotation.x = Math.PI / 2;
  q.position.y = y;
  q.renderOrder = -5;
  return q;
}
/** the lake from above: animated normals, sky reflection, sun/moon glitter and long smeared lamp reflections */
export function lake(
  w: number,
  d: number,
  o: { deep: any; shallow?: any; sky: any; low: any; glit?: any; lamps?: number[][]; chop?: number; shore?: (x: number, z: number) => number },
) {
  const L = 12,
    lp = Array.from({ length: L }, () => new THREE.Vector3(0, -99, 0)),
    lc = Array.from({ length: L }, () => new THREE.Color(0, 0, 0));
  (o.lamps || []).slice(0, L).forEach((l, i) => {
    lp[i].set(l[0], l[1], l[2]);
    lc[i].setRGB(l[3], l[4], l[5]);
  });
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uD: { value: new THREE.Color(o.deep) },
      uS: { value: new THREE.Color(o.sky) },
      uL: { value: new THREE.Color(o.low) },
      uG: { value: new THREE.Color(o.glit ?? 0) },
      uCh: { value: o.chop ?? 1 },
      uLP: { value: lp },
      uLC: { value: lc },
    } as any,
    transparent: true,
    vertexShader:
      'attribute float aD;varying float vDp;varying vec3 vWP;void main(){vDp=aD;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vWP;varying float vDp;uniform float uTime,uCh;uniform vec3 uD,uS,uL,uG,uLP[${L}],uLC[${L}];${FOG_PARS}
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float w(vec2 p){float t=uTime;return n(p*.55+vec2(t*.22,t*.13))*.55+n(p*1.35-vec2(t*.31,-t*.18))*.28+n(p*3.6+vec2(-t*.5,t*.62))*.13+n(p*8.+vec2(t*.9,-t*.7))*.05;}
    void main(){vec2 p=vWP.xz;float ds=length(vWP-cameraPosition);float e=.05+ds*.004;float a=w(p);vec2 g=vec2(w(p+vec2(e,0.))-a,w(p+vec2(0.,e))-a)/e;g*=uCh*.34/(1.+ds*.012);vec3 N=normalize(vec3(-g.x,1.,-g.y));vec3 V=normalize(cameraPosition-vWP);
     float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 Rr=reflect(-V,N);Rr.y=abs(Rr.y);vec3 sk=mix(uL,uS,pow(clamp(Rr.y,0.,1.),.55));vec3 c=mix(uD*(.6+.5*a),sk,clamp(fr*1.15,0.,1.));
     float sp=max(dot(Rr,uSunDir),0.);c+=uG*(pow(sp,220.)*9.+pow(sp,24.)*.22);
     for(int i=0;i<${L};i++){vec3 q=uLP[i];if(q.y<-50.)continue;vec3 D=q-vWP;float dl=length(D);vec3 dn=D/dl;float k=max(dot(normalize(vec3(Rr.x,Rr.y*.42,Rr.z)),normalize(vec3(dn.x,dn.y*.42,dn.z))),0.);c+=uLC[i]*pow(k,160.)*(2.6/(1.+dl*.045));}
     float foam=smoothstep(.32,.0,vDp+.12*sin(uTime*.8+p.x*.6+p.y*.4)-.10*a)*smoothstep(-.02,.06,vDp);c+=foam*uL*.30*smoothstep(.45,.75,n(p*5.+uTime*.3));
     float al=smoothstep(.0,.55,vDp)*.5+.5*smoothstep(0.,.22,vDp);al=max(al,fr);al*=smoothstep(-.01,.05,vDp);gl_FragColor=vec4(fogApply(c,vWP),al);}`,
  });
  const gx = new THREE.PlaneGeometry(w, d, 160, 160);
  gx.rotateX(-Math.PI / 2);
  const n = gx.attributes.position.count,
    a = new Float32Array(n).fill(9);
  gx.setAttribute('aD', new THREE.BufferAttribute(a, 1));
  const mesh = new THREE.Mesh(gx, m);
  mesh.renderOrder = 2;
  (mesh as any).fit = (ox: number, oy: number, oz: number, height: (x: number, z: number) => number) => {
    mesh.position.set(ox, oy, oz);
    const P = gx.attributes.position;
    for (let i = 0; i < n; i++) a[i] = oy - height(P.getX(i) + ox, P.getZ(i) + oz);
    gx.attributes.aD.needsUpdate = true;
    return mesh;
  };
  return mesh as unknown as THREE.Mesh & { fit: (ox: number, oy: number, oz: number, h: (x: number, z: number) => number) => THREE.Mesh };
}
