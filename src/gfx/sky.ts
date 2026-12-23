import * as THREE from 'three';
import { U, CAUSTIC, FOG_PARS, NOISE } from './materials';
export interface SkyDef {
  top: any;
  mid: any;
  low: any;
  sun?: number[];
  sunCol?: any;
  sunSize?: number;
  /** how many stars can be seen, 0 to 1. Above 0.8 the pale band across the sky comes out as well */
  stars?: number;
  cloud?: number;
  cloudCol?: any;
  cloudLit?: any;
  /** thin cloud, very high, drawn out by the wind: 0 to 1 */
  high?: number;
  moon?: number[];
  moonI?: number;
  /** how much of the moon is lit. 1 is full; at the end of October 1986 it is thin and rises after midnight */
  phase?: number;
  /** northern lights over the lake, 0 to 1. `E.sky.aurora` moves them */
  aurora?: number;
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
  uHigh: { value: 0 },
  uCC: { value: new THREE.Color() },
  uCL: { value: new THREE.Color() },
  uMoon: { value: new THREE.Vector3(0, -1, 0) },
  uMI: { value: 0 },
  uML: { value: new THREE.Vector3(0, 0, 1) },
  uAur: { value: 0 },
  uGround: { value: new THREE.Color() },
  uTime: U.uTime,
  uPx: U.uPx,
});
const FS = /* glsl */ `
uniform vec3 uTop,uMid,uLow,uSun,uSunCol,uCC,uCL,uMoon,uML,uGround;uniform float uSS,uStars,uCloud,uHigh,uMI,uAur,uTime,uPx;varying vec3 vD;
${NOISE}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*pv_(p);p=mat2(1.62,1.22,-1.22,1.62)*p+7.1;a*=.5;}return s;}
/* a few bright ones and a great many faint ones, each in its own color. None is ever smaller than a dot of the picture, or it would flicker */
vec3 stars(vec3 d){vec3 a=abs(d),c=vec3(0.);float f=a.y>max(a.x,a.z)?1.:a.x>a.z?2.:3.;vec2 q=f<1.5?d.xz/a.y:f<2.5?d.yz/a.x:d.xy/a.z;float hz=1.-clamp(d.y,0.,1.);
 for(int k=0;k<2;k++){float g=k==0?30.:85.;vec2 p=q*g+f*37.+(d.x+d.y+d.z>0.?0.:500.),i=floor(p);float r=ph_(i),th=k==0?.80:.62;if(r<th)continue;float m=(r-th)/(1.-th);
  vec2 o=(vec2(ph_(i+7.3),ph_(i+13.1))-.5)*.7;float l=length(fract(p)-.5-o)/g,R=k==0?.0010+.0012*pow(m,8.):.0007,Rp=max(R,uPx*.85);
  float mg=k==0?.34+2.8*pow(m,7.):.13+.26*m*m;c+=mg*smoothstep(Rp,Rp*.1,l)*pow(R/Rp,1.25)*(1.-.55*hz*hz*(.5+.5*sin(uTime*(3.+6.*r)+r*90.)))*mix(vec3(.70,.82,1.),vec3(1.,.78,.56),pow(ph_(i+3.7),2.2));}
 return c;}
/* sheets of light that hang along the lines of the earth: a bright lower edge, rays that reach up out of it, green below and violet above. The start of
   every line of sight is shifted a little, so that the steps cannot be seen */
vec3 aurora(vec3 d){vec3 s=vec3(0.);float t=uTime*.03,ds=d.y+.10,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<24;i++){float f=(float(i)+j)/24.;vec2 p=d.xz*(1.+f*.8)/ds;
  float w=pv_(p*.36+vec2(t,-t*.4))*2.2+pv_(p*.95-t)*.6,r=abs(pv_(vec2(p.x*.50+w,p.y*.85+w*.6+t))-.5),a=pv_(vec2((p.x+w*.7)*10.+t*4.,(p.y-w)*2.2)),e=smoothstep(.0,.05,f)*exp(-f*(2.2+3.2*a));
  s+=mix(vec3(.13,1.,.52),vec3(.60,.20,.86),smoothstep(.12,.75,f))*smoothstep(.058,.0,r)*(.22+1.5*a*a)*e;}
 return s*.17*smoothstep(.03,.24,d.y)*smoothstep(-.25,.55,d.z)*smoothstep(1.,.6,d.y);}
void main(){vec3 d=normalize(vD);float y=d.y;
 vec3 c=mix(uMid,uTop,pow(smoothstep(0.,.75,y),.62));c=mix(uLow,c,smoothstep(-.02,.24,y));
 float s=max(dot(d,uSun),0.);c+=uSunCol*(pow(s,6.)*.22+pow(s,40.)*.55+smoothstep(1.-.0006*uSS,1.-.0004*uSS,s)*14.);
 if(uStars>0.&&y>0.){float hz=smoothstep(.0,.30,y);c+=uStars*stars(d)*hz;if(uStars>.8){float b=dot(d,vec3(.58,.36,-.73));vec2 q=vec2(atan(d.z,d.x)*2.,b*4.);float f=fb(q*1.6+3.);c+=(uStars-.8)*vec3(.50,.58,.80)*.30*exp(-b*b*14.)*smoothstep(.25,.85,f)*(1.-.75*smoothstep(.45,.7,fb(q*2.4+20.))*exp(-b*b*90.))*hz;}}
 if(uAur>0.&&y>0.)c+=uAur*aurora(d);
 if(uMI>0.){float m=dot(d,uMoon);vec3 t=normalize(cross(uMoon,vec3(0,1,0))),b=cross(t,uMoon);vec2 q=vec2(dot(d,t),dot(d,b))/.0325;float r2=dot(q,q);
  if(r2<1.1&&m>0.){vec3 N=vec3(q,sqrt(max(0.,1.-r2)));float lit=smoothstep(-.03,.16,dot(N,uML)),disc=smoothstep(1.02,.95,sqrt(r2));vec3 face=vec3(1.,.95,.84)*(1.5+1.0*fb(q*1.7+3.));c=mix(c,c*.55+face*uMI*(.006+lit),disc);}
  float br=.35+.65*clamp(uML.z*.5+.5,0.,1.);c+=vec3(.55,.66,.9)*uMI*br*(pow(max(m,0.),300.)*.35+pow(max(m,0.),24.)*.06);}
 if(uHigh>0.&&y>.015){vec2 q=d.xz/(y+.11);q=vec2(q.x*.83+q.y*.56,q.y*.83-q.x*.56);q.x+=uTime*.0025;float w=fb(q*.42+9.),f=fb(vec2(q.x*.5+w*1.5,q.y*2.6+w*2.6)),g=fb(vec2(q.x*1.7+f,q.y*8.+w*7.));
  float k=smoothstep(.36,.80,f*.72+g*.36)*uHigh*smoothstep(.015,.20,y);vec3 cc=mix(uCL,vec3(dot(uCL,vec3(.34))),.35)*1.06+uSunCol*(.30*pow(s,5.)+.5*pow(s,60.));c=mix(c,cc,k*.62);}
 if(uCloud>0.&&y>.01){vec2 q=d.xz/(y+.14)*1.1+vec2(uTime*.004,0.);float f=fb(q),g=fb(q*2.7+f),e=f*.75+g*.42;float k=smoothstep(1.-uCloud,1.35-uCloud,e);
  /* the side towards the sun is light, the belly is dark */
  vec2 sd=uSun.xz/max(length(uSun.xz),.05)*.16;float rel=clamp((e-(fb(q+sd)*.75+g*.42))*3.2,-.5,.6);float lit=pow(s,3.);vec3 cc=mix(uCC,uCL,clamp(lit*.8+.35*(g-.3)+rel*(.55+.6*lit)+.12,0.,1.));
  cc+=uSunCol*(pow(s,14.)*.35*(1.-k)+pow(s,420.)*2.6+pow(s,2600.)*5.*(1.-.6*k));c=mix(c,cc,k*smoothstep(.01,.18,y)*mix(.92,1.,smoothstep(.9985,.9995,s)));}
 c=mix(uGround,c,smoothstep(-.06,.0,y));gl_FragColor=vec4(c,1.);}
`;
const VS = 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}';
export class Sky {
  mesh: THREE.Mesh;
  u = mkUni();
  /** what makes light out of a sky: one for the whole game, its shaders take longer to make than its pictures */
  private gen: THREE.PMREMGenerator | null = null;
  /** the light of the last few skies, the newest last: a level that is built again finds its own */
  private kept = new Map<string, THREE.WebGLRenderTarget>();
  /** how many are kept (4 MB each) */
  keep = 6;
  /** the whole sky as a small picture in six parts, for water to look into */
  private cube = new THREE.WebGLCubeRenderTarget(192, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });
  constructor(public r: THREE.WebGLRenderer) {
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
  }
  /** northern lights, 0 to 1: green curtains over the lake. The season has them once */
  aurora(k: number) {
    this.u.uAur.value = k;
    if (Math.abs(k - this.north) < 0.09 && (k > 0 || !this.north)) return;
    this.north = k; // the water sees them too
    this.look();
  }
  private north = 0;
  private small = new THREE.Scene();
  private look() {
    const was = this.r.getRenderTarget();
    new THREE.CubeCamera(0.1, 10, this.cube).update(this.r, this.small);
    this.r.setRenderTarget(was);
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
    u.uHigh.value = d.high ?? 0;
    u.uAur.value = d.aurora ?? 0;
    u.uCC.value.set(d.cloudCol ?? d.mid);
    u.uCL.value.set(d.cloudLit ?? d.mid);
    if (d.moon) {
      u.uMoon.value.fromArray(d.moon).normalize();
      u.uMI.value = d.moonI ?? 1;
      const c = 2 * (d.phase ?? 0.24) - 1,
        q = Math.sqrt(Math.max(0, 1 - c * c));
      u.uML.value.set(-0.78 * q, -0.62 * q, c);
    } else u.uMI.value = 0;
    u.uGround.value.set(d.ground ?? d.low);
    if (!this.small.children.length) {
      const m = this.mesh.clone();
      m.layers.set(0);
      this.small.add(m);
    }
    const key = JSON.stringify(d);
    let e = this.kept.get(key);
    if (e) this.kept.delete(key);
    else e = (this.gen ??= new THREE.PMREMGenerator(this.r)).fromScene(this.small, 0.02, 0.1, 10);
    this.kept.set(key, e);
    for (const [k, o] of this.kept) {
      if (this.kept.size <= this.keep) break;
      o.dispose();
      this.kept.delete(k);
    }
    this.north = d.aurora ?? 0;
    this.look();
    U.tSky.value = this.cube.texture;
    return e.texture;
  }
  /** the graphics chip has lost everything: nothing that was made is still there */
  forget() {
    for (const o of this.kept.values()) o.dispose();
    this.kept.clear();
    this.gen?.dispose();
    this.gen = null;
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
type Lake = THREE.Mesh & {
  /** put it into the land: how deep it is everywhere */
  fit: (ox: number, oy: number, oz: number, h: (x: number, z: number) => number) => THREE.Mesh;
  /** a ring that runs outwards: a fish, a drop, a stone, an oar. `size` 0.3 a drop, 1 a stone */
  ring: (x: number, z: number, size?: number) => void;
};
/**
 * The lake from above: long slow swell, places the wind has touched and places it has not, the real sky in it (and, at high quality, the pier,
 * the boats and the shore, see mirror.ts), sun or moon on the water, lamps as broken streaks, rings, and an edge that wets the stones.
 * `lamps`: [x, y, z, r, g, b]. `chop`: 1 a breeze, 0.3 hardly any. `deep`, `sky`, `low` and `glit` are the water's own color, the sky at low quality, and the light on it
 */
export function lake(
  w: number,
  d: number,
  o: { deep: any; shallow?: any; sky: any; low: any; glit?: any; lamps?: number[][]; chop?: number; shore?: (x: number, z: number) => number },
) {
  const L = 12,
    lp = Array.from({ length: L }, () => new THREE.Vector3(0, -99, 0)),
    lc = Array.from({ length: L }, () => new THREE.Color(0, 0, 0)),
    rg = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0));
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
      uRg: { value: rg },
    } as any,
    transparent: true,
    vertexShader:
      'attribute float aD;varying float vDp;varying vec3 vWP;void main(){vDp=aD;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vWP;varying float vDp;uniform float uTime,uCh,uRain,uMk,uMy,uGust;uniform vec3 uD,uS,uL,uG,uLP[${L}],uLC[${L}];uniform vec4 uRg[6];uniform samplerCube tSky;uniform sampler2D tMir;uniform mat4 uMir;${FOG_PARS}${NOISE}
    /* soft noise that knows its own slope */
    vec2 sl(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),v=30.*f*f*(f*(f-2.)+1.);float a=ph_(i),b=ph_(i+vec2(1,0)),c=ph_(i+vec2(0,1)),d=ph_(i+vec2(1,1));return v*(vec2(b-a,c-a)+(a-b-c+d)*u.yx);}
    /* a light over the water draws a streak towards you: hardly wider than the light, long, and broken by every wave */
    float glint(vec3 r,vec3 D,float sa,float se){vec2 a=normalize(r.xz),b=normalize(D.xz);float x=(a.x*b.y-a.y*b.x)/sa,y=(r.y-D.y)/se;return dot(a,b)>0.?exp(-x*x-y*y):0.;}
    void main(){vec2 p=vWP.xz;vec3 E=cameraPosition-vWP;float ds=length(E),t=uTime;vec3 V=E/ds;
     float calm=smoothstep(.30,.72,pv_(p*.035+vec2(t*.012,-t*.008))*.7+pv_(p*.11-t*.02)*.3),f1=1./(1.+ds*.018),f2=1./(1.+ds*.06),ch=uCh*(1.+1.5*uGust);
     vec2 g=sl(p*.21+vec2(t*.085,t*.05))*.0105+sl(p*.57+vec2(-t*.16,t*.12))*.0110;mat2 R=mat2(.8,.6,-.6,.8);
     g+=(sl(R*p*1.55+vec2(t*.33,-t*.21))*R)*.0125*f1*(.35+.65*calm);g+=(sl(R*p*4.1+vec2(-t*.62,t*.7))*R)*.0115*f1*calm;g+=sl(p*10.5+vec2(t*1.1,-t*.9))*.0085*f2*calm;g*=ch*1.6;
     if(uRain>0.)g+=rip_(p*.8,t)*uRain*.20*f2;
     for(int i=0;i<6;i++){vec4 r=uRg[i];float a=t-r.z;if(a<0.||a>7.)continue;vec2 q=p-r.xy;float l=length(q),e=l-a*.62;g+=q/max(l,.01)*sin(e*9.)*exp(-e*e*2.6)*r.w*.16*exp(-a*.55);}
     vec3 N=normalize(vec3(-g.x,1.,-g.y));float nv=max(dot(N,V),0.),fr=.02+.98*pow(1.-nv,5.);vec3 r=reflect(-V,N);r.y=abs(r.y)+.004;
     /* far away a dot of the picture holds many waves: what they show runs together */
     vec3 sk=textureLod(tSky,r,clamp(ds*.018,0.,2.4)).rgb;float mk=uMk*smoothstep(.6,.2,abs(vWP.y-uMy));
     if(mk>0.){vec4 q=uMir*vec4(vWP,1.);vec2 uv=q.xy/q.w+(viewMatrix*vec4(N.x,0.,N.z,0.)).xy*vec2(.55,1.)*(.35+.65*f1)+vec2(0.,-length(N.xz)*.10);vec4 M=textureLod(tMir,clamp(uv,.002,.998),clamp(ds*.03,0.,2.));vec2 ed=smoothstep(vec2(.0),vec2(.03),uv)*smoothstep(vec2(1.),vec2(.97),uv);sk=mix(sk,M.rgb,mk*ed.x*ed.y);}
     float bed=1.-exp(-max(vDp,0.)*1.7);vec3 c=mix(uD*(.62+.5*calm)+uL*.05*(1.-bed),sk,clamp(fr*1.06,0.,1.));
     float sp=max(dot(r,uSunDir),0.),far=1.-f1;vec3 r2=reflect(-V,normalize(vec3(-g.x*2.,1.,-g.y*2.)));r2.y=abs(r2.y);c+=uG*(glint(r2,uSunDir,.020+.03*far,.09+.10*uSunDir.y)*8.+pow(sp,70.)*.22+pow(sp,12.)*.05)*(.25+.75*fr+.2);
     for(int i=0;i<${L};i++){vec3 q=uLP[i];if(q.y<-50.)continue;vec3 D=q-vWP;float dl=length(D);D/=dl;c+=uLC[i]*glint(r,D,.011+.012*far+.05/(1.+dl),.10+.12*D.y)*(1.2+2.6*fr)*mix(1.,.3,mk)/(1.+dl*.03);}
     /* it breathes at the edge: a thin bright line, and a film of water that comes and goes */
     float ed=vDp+.030*sin(t*.7+p.x*.5+p.y*.35)+.018*sin(t*1.3+p.x*1.9),ln=smoothstep(.013,.003,abs(ed-.014))*smoothstep(.30,.65,pv_(p*3.2+vec2(t*.2,0.)));c+=ln*(uL*.18+sk*.16);
     float al=smoothstep(-.004,.02,ed)*mix(.30,1.,smoothstep(.0,.75,ed));al=max(al,fr*smoothstep(-.004,.03,ed));gl_FragColor=vec4(fogApply(c,vWP),al);}`,
  });
  const gx = new THREE.PlaneGeometry(w, d, 160, 160);
  gx.rotateX(-Math.PI / 2);
  const n = gx.attributes.position.count,
    a = new Float32Array(n).fill(9);
  gx.setAttribute('aD', new THREE.BufferAttribute(a, 1));
  const mesh = new THREE.Mesh(gx, m) as unknown as Lake;
  mesh.renderOrder = 2;
  mesh.userData.lake = true;
  let k = 0,
    next = 4;
  mesh.ring = (x, z, size = 0.6) => {
    rg[k++ % 6].set(x, z, U.uTime.value, size);
  };
  /* every now and then a fish */
  mesh.onBeforeRender = (_r, _s, cam) => {
    const t = U.uTime.value;
    if (t < next) return;
    if (t < next + 20) {
      const e = cam.matrixWorld.elements,
        q = 6 + Math.random() * 22,
        s = (Math.random() - 0.5) * q * 0.9;
      mesh.ring(e[12] - e[8] * q + e[0] * s, e[14] - e[10] * q + e[2] * s, 0.25 + Math.random() * 0.45);
    }
    next = t + 5 + Math.random() * 14;
  };
  mesh.fit = (ox, oy, oz, height) => {
    mesh.position.set(ox, oy, oz);
    const P = gx.attributes.position;
    for (let i = 0; i < n; i++) a[i] = oy - height(P.getX(i) + ox, P.getZ(i) + oz);
    gx.attributes.aD.needsUpdate = true;
    mesh.userData.fit = true;
    return mesh;
  };
  return mesh;
}
