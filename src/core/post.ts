import * as THREE from 'three';
import { U } from '../gfx/materials';
import { STOCKS } from '../gfx/film';
import { mirror } from '../gfx/mirror';
import { rng } from './util';
/** scene -> corners -> glow -> focus -> film. Hand-rolled so it can scale down on weak GPUs. */
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const S = (fs: string, u: any) =>
  new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: VS,
    fragmentShader: 'precision highp float;varying vec2 vUv;\n' + fs,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
  });
/** three layers of film grain: round, soft, no two spots alike, and never lighter or darker on the whole */
function grain() {
  const N = 256,
    r = rng(24),
    d = new Uint8Array(N * N * 4),
    a = new Float32Array(N * N);
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < a.length; i++) a[i] = r() + r() + r() + r() - 2;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const at = (i: number, j: number) => a[((y + j) & (N - 1)) * N + ((x + i) & (N - 1))];
        const v = at(0, 0) * 1.3 + (at(1, 0) + at(-1, 0) + at(0, 1) + at(0, -1)) * 0.42 - (at(2, 1) + at(-2, -1) + at(1, -2) + at(-1, 2)) * 0.3;
        d[(y * N + x) * 4 + k] = Math.max(0, Math.min(255, 128 + v * 78));
      }
  }
  for (let i = 3; i < d.length; i += 4) d[i] = 255;
  const t = new THREE.DataTexture(d, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** how out of focus something is, 0 to 1. In front of the focus it goes faster, as with a real lens */
const COC = `float L(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
   float coc(float z){float d=z-uFoc,r=d<0.?min(uRng,uFoc*.8):uRng;return clamp((abs(d)-r*.25)/r,0.,1.)*uDof;}`;
const tv = new THREE.Vector3();
export class Post {
  rt!: THREE.WebGLRenderTarget;
  ao!: THREE.WebGLRenderTarget;
  ao2!: THREE.WebGLRenderTarget;
  mips: THREE.WebGLRenderTarget[] = [];
  ups: THREE.WebGLRenderTarget[] = [];
  /** the picture out of focus, half size */
  df!: THREE.WebGLRenderTarget;
  /** where the sun reaches through, a quarter of the size */
  ry!: THREE.WebGLRenderTarget;
  q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  sc = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  w = 1;
  h = 1;
  useAO = true;
  msaa = 4;
  bloom = true;
  /** a real blur for what is out of focus; without it, a cheap one */
  lens = true;
  /** the player's own brightness setting */
  bright = 1;
  /** the room you are in, eased by the engine */
  zone = 1;
  /** the picture as if somebody had recorded it off their television, 0 to 1 */
  tape = 0;
  /** a film never lies quite still in the gate. 0 for people who feel that */
  weave = 1;
  /** may the sun reach through trees and mist? One small pass, and only while it is in the picture */
  rays = true;
  private stock = STOCKS.plain;
  // grade
  p = {
    exposure: 1,
    bloom: 0.35,
    thresh: 1.0,
    sat: 1,
    contrast: 1.04,
    lift: new THREE.Color(0, 0, 0),
    gain: new THREE.Color(1, 1, 1),
    shadow: new THREE.Color(0.5, 0.5, 0.5),
    high: new THREE.Color(0.5, 0.5, 0.5),
    vig: 0.35,
    grain: 0.05,
    ca: 0.0,
    ao: 1,
    dof: 0,
    focus: 5,
    range: 6,
    warp: 0,
    flash: 0,
    mono: 0,
    /** how far the sun or the moon reaches through trees and mist when you look towards it */
    shafts: 0.5,
  };
  /** a level's own numbers for the lens and the film. What it does not name goes back to the usual */
  grade(o: any, grain: boolean) {
    const q: any = {
        exposure: 1,
        bloom: 0.42,
        thresh: 1,
        sat: 1.05,
        contrast: 1.05,
        lift: '#000',
        gain: '#fff',
        shadow: '#808080',
        high: '#808080',
        vig: 0.42,
        grain: 0.05,
        ca: 0,
        ao: 1,
        warp: 0,
        shafts: 0.5,
        ...o,
      },
      P: any = this.p;
    this.stock = STOCKS[q.stock] || STOCKS.plain;
    delete q.stock;
    if (!grain) q.grain = 0;
    for (const k in q)
      if (P[k]?.isColor) {
        P[k].set(q[k]);
        if (k === 'shadow' || k === 'high') P[k].convertLinearToSRGB();
      } else P[k] = q[k];
  }
  mAO = S(
    `uniform sampler2D tD;uniform mat4 uPi;uniform mat4 uP;uniform vec2 uR;uniform float uT;
   vec3 pos(vec2 u){float d=texture2D(tD,u).x;vec4 p=uPi*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
   float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
   void main(){float d0=texture2D(tD,vUv).x;if(d0>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=pos(vUv);vec2 e=1./uR;vec3 dx=pos(vUv+vec2(e.x,0.))-p,dx2=p-pos(vUv-vec2(e.x,0.));vec3 dy=pos(vUv+vec2(0.,e.y))-p,dy2=p-pos(vUv-vec2(0.,e.y));if(abs(dx2.z)<abs(dx.z))dx=dx2;if(abs(dy2.z)<abs(dy.z))dy=dy2;vec3 n=normalize(cross(dx,dy));
    float a=ign(gl_FragCoord.xy)*6.2831,o=0.;float R=.62;float sr=clamp(R*uP[1][1]*.5/-p.z,.006,.16);const int N=10;for(int i=0;i<N;i++){float f=(float(i)+.5)/float(N);float r=sr*sqrt(f),t=a+f*6.2831*2.4;vec2 u=vUv+vec2(cos(t)*uR.y/uR.x,sin(t))*r;vec3 v=pos(u)-p;float l=dot(v,v);o+=max(0.,dot(v,n)-.02+p.z*.0009)/sqrt(l+.0006)*smoothstep(R*R*1.7,0.,l);}
    float k=.2+.8*clamp(1.-o*1.55/float(N),0.,1.);gl_FragColor=vec4(mix(k,1.,smoothstep(28.,60.,-p.z)));}`,
    {
      tD: { value: null },
      uPi: { value: new THREE.Matrix4() },
      uP: { value: new THREE.Matrix4() },
      uR: { value: new THREE.Vector2() },
      uT: { value: 0 },
    },
  );
  mBlur = S(
    `uniform sampler2D tA,tD;uniform vec2 uR,uDir;uniform vec2 uNF;float L(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
   void main(){float d=L(texture2D(tD,vUv).x),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=vUv+uDir*float(i)/uR;float k=exp(-float(i*i)*.12)*exp(-abs(L(texture2D(tD,u).x)-d)*3./(1.+d*.1));s+=texture2D(tA,u).r*k;w+=k;}gl_FragColor=vec4(s/w);}`,
    {
      tA: { value: null },
      tD: { value: null },
      uR: { value: new THREE.Vector2() },
      uDir: { value: new THREE.Vector2() },
      uNF: { value: new THREE.Vector2(0.1, 500) },
    },
  );
  mDown = S(
    `uniform sampler2D t;uniform vec2 uR;uniform float uTh;vec3 s(vec2 o){return min(texture2D(t,vUv+o/uR).rgb,vec3(24.));}
   void main(){vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.));c/=8.;if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh*.55,uTh*1.5,l);}gl_FragColor=vec4(c,1.);}`,
    { t: { value: null }, uR: { value: new THREE.Vector2() }, uTh: { value: 0 } },
  );
  mUp = S(
    `uniform sampler2D t,tB;uniform vec2 uR;uniform float uK;vec3 s(vec2 o){return texture2D(t,vUv+o/uR).rgb;}
   void main(){vec3 c=(s(vec2(-1.,0.))+s(vec2(1.,0.))+s(vec2(0.,-1.))+s(vec2(0.,1.)))*2.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.))+s(vec2(0.))*4.;gl_FragColor=vec4(texture2D(tB,vUv).rgb+c/16.*uK,1.);}`,
    { t: { value: null }, tB: { value: null }, uR: { value: new THREE.Vector2() }, uK: { value: 1 } },
  );
  /** what a lens does with things nearer or further than it is looking: discs that grow. A sharp edge never runs out into the blur behind it */
  mDof = S(
    `uniform sampler2D t,tA,tD;uniform vec2 uR,uNF;uniform float uFoc,uRng,uDof,uAO,uMax;${COC}
   vec4 s(vec2 u){vec3 c=min(texture2D(t,u).rgb,vec3(30.));if(uAO>0.)c*=mix(1.,texture2D(tA,u).r,uAO);return vec4(c,L(texture2D(tD,u).x));}
   void main(){vec4 c=s(vUv);float z=c.a,k=coc(z),w=1.,near=0.;vec3 a=c.rgb;float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;
    for(int i=0;i<40;i++){float f=sqrt((float(i)+.6)/40.),g=an+float(i)*2.39996;vec4 q=s(vUv+vec2(cos(g)*uR.y/uR.x,sin(g))*f*uMax);float b=coc(q.a);if(q.a>z+.05)b=min(b,k*2.);float m=smoothstep(f-.14,f+.04,b);a+=mix(a/w,q.rgb,m);w+=1.;if(q.a<z-.05)near+=m;}
    gl_FragColor=vec4(a/w,max(k,min(1.,near*.06)));}`,
    {
      t: { value: null },
      tA: { value: null },
      tD: { value: null },
      uR: { value: new THREE.Vector2() },
      uNF: { value: new THREE.Vector2() },
      uFoc: { value: 5 },
      uRng: { value: 5 },
      uDof: { value: 0 },
      uAO: { value: 1 },
      uMax: { value: 0.015 },
    },
  );
  /** where the sky can be seen near the sun, drawn out away from it */
  mRay = S(
    `uniform sampler2D t,tD;uniform vec2 uS,uR;uniform float uK;
   void main(){vec2 d=uS-vUv;float l=length(d*vec2(uR.x/uR.y,1.));d*=min(1.,.42/max(l,1e-3))/20.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),w=1.,s=0.;vec3 c=vec3(0.);
    for(int i=0;i<20;i++){vec2 u=vUv+d*(float(i)+j);if(texture2D(tD,u).x>=.99999){vec2 e=(uS-u)*vec2(uR.x/uR.y,1.);c+=min(texture2D(t,u).rgb,vec3(6.))*w*exp(-dot(e,e)*5.);}s+=w;w*=.955;}
    gl_FragColor=vec4(c/s*uK,1.);}`,
    { t: { value: null }, tD: { value: null }, uS: { value: new THREE.Vector2() }, uR: { value: new THREE.Vector2() }, uK: { value: 0 } },
  );
  /* The film. Brightness goes through the curve and takes the colour with it, so a lamp turns pale instead of mustard and a face keeps its own
     colour; a third of the old curve, which bends every colour for itself, is left in because that is what film does. Nothing ever reaches zero:
     below middle grey contrast is a power, not a subtraction. */
  mFin = S(
    `uniform sampler2D t,tA,tB,tD,tF,tN,tH,tS;uniform mat3 uMx;uniform vec2 uR,uNF,uGo,uWv;uniform float uGs,uDen,uHa,uTp,uRay,uE,uB,uSat,uCon,uVig,uGr,uCA,uT,uAO,uDof,uDq,uFoc,uRng,uWarp,uFl,uMono,uFx,uBr;uniform vec3 uLift,uGain,uSh,uHi;
   const vec3 LU=vec3(.2126,.7152,.0722);${COC}
   vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   vec3 tc(vec3 x){return aces(x)+.14*x*exp(-14.*x);}
   vec3 tone(vec3 c){float y=dot(c,LU),Y=tc(vec3(y)).x;vec3 k=c*(Y/max(y,1e-5));float m=max(k.r,max(k.g,k.b));if(m>.97)k=mix(vec3(Y),k,clamp((.97-Y)/max(m-Y,1e-4),0.,1.));return mix(k,tc(c),.35);}
   vec3 sam(vec2 u){vec3 c=texture2D(t,u).rgb;if(uAO>0.){float a=texture2D(tA,u).r;c*=mix(1.,mix(a,1.,.5*smoothstep(.4,1.8,dot(c,LU)*uE)),uAO);}return c;}
   vec4 soft(vec2 u){vec2 e=1./uR;return(texture2D(tF,u+e*vec2(-1.,-.4))+texture2D(tF,u+e*vec2(.4,-1.))+texture2D(tF,u+e*vec2(1.,.4))+texture2D(tF,u+e*vec2(-.4,1.)))*.25;}
   vec3 pic(vec2 u){vec3 c=sam(u);if(uDq>.5){vec4 b=soft(u);c=mix(c,b.rgb,smoothstep(.03,.34,max(coc(L(texture2D(tD,u).x)),b.a)));}return c;}
   vec3 fx(vec2 u){vec2 e=1./uR;vec3 m=sam(u),a=sam(u+e*vec2(-.5,-.5)),b=sam(u+e*vec2(.5,-.5)),c=sam(u+e*vec2(-.5,.5)),d=sam(u+e*vec2(.5,.5));vec3 k=vec3(.299,.587,.114);float A=dot(a/(1.+a),k),B=dot(b/(1.+b),k),Cc=dot(c/(1.+c),k),D=dot(d/(1.+d),k);float r=max(max(A,B),max(Cc,D))-min(min(A,B),min(Cc,D));return mix(m,(a+b+c+d)*.25,smoothstep(.05,.2,r));}
   float hz(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   void main(){vec2 u=vUv+uWv;float fr=floor(uT*24.),tb=0.;
    /* a video tape: every line a hair to the left or right, a band of trouble that wanders up, the last lines torn */
    if(uTp>0.){float ln=floor(u.y*240.),y=u.y+.12-fract(uT*.047)*1.24;tb=smoothstep(.055,0.,abs(y))*uTp;u.x+=uTp*(hz(vec2(ln,fr))-.5)*(.0011+.009*tb)+tb*.0035*sin(y*90.+uT*9.)+uTp*smoothstep(.02,.0,u.y)*(.006+.012*hz(vec2(ln,fr*.5)));}
    if(uWarp>0.)u+=uWarp*vec2(sin(u.y*11.+uT*1.1)+.5*sin(u.y*23.-uT*1.7),cos(u.x*9.+uT*.9))*.0016;vec2 q=u-.5;float r2=dot(q,q);vec3 c;
    if(uDof>.01&&uDq<.5){float k=coc(L(texture2D(tD,u).x)),w=1.;c=sam(u);for(int i=0;i<9;i++){float f=sqrt((float(i)+.5)/9.),a=float(i)*2.39996+1.;vec2 v=u+vec2(cos(a)*uR.y/uR.x,sin(a))*f*k*.0085;float m=smoothstep(0.,.3,coc(L(texture2D(tD,v).x)));c+=sam(v)*m;w+=m;}c/=w;}
    else if(uFx>.5&&uDq<.5)c=fx(u);else c=pic(u);
    if(uCA>0.){vec2 o=q*r2*uCA*.05;c.r=pic(u+o).r;c.b=pic(u-o).b;}
    /* tape keeps far less of color than of light, and lets it run to the right */
    if(uTp>0.){vec3 a=(sam(u-vec2(.0024,0.))+sam(u-vec2(.0050,0.))+sam(u-vec2(.0078,0.))+sam(u+vec2(.0016,0.)))*.25;float yc=dot(c,LU),ya=dot(a,LU);c=mix(c,max(a+(yc*1.28-ya*.28-ya),0.),uTp*.85);}
    c+=texture2D(tB,u).rgb*uB+vec3(1.,.22,.05)*dot(texture2D(tH,u).rgb,LU)*uHa;if(uRay>0.)c+=texture2D(tS,u).rgb;
    c=max(uMx*c,0.);{float a=max(c.r,max(c.g,c.b)),s=(a-min(c.r,min(c.g,c.b)))/max(a,1e-4);c*=1.-uDen*s*s;}
    c=tone(max(c*uE+uFl,0.));
    float l=dot(c,LU),sk=uSat*1.16*(1.-uMono);{float a=max(c.r,max(c.g,c.b)),s=(a-min(c.r,min(c.g,c.b)))/max(a,1e-4);sk=sk>1.?1.+(sk-1.)*(1.-s*s):sk;}c=mix(vec3(l),c,sk);c=mix(c,c*uSh*2.,(1.-smoothstep(0.,.55,l))*.8);c=mix(c,1.-(1.-c)*(1.-uHi)*2.,smoothstep(.35,1.,l)*.5);
    c=max(c,0.);l=max(dot(c,LU),1e-5);c*=l<.18?pow(l/.18,uCon*1.14-1.):((l-.18)*uCon+.18)/l;c=c*uGain+uLift*(1.-c);
    c*=1.-uVig*smoothstep(.12,.72,r2*1.35);c=pow(max(c,0.),vec3(1./(2.2*uBr)));
    if(uTp>0.){c*=1.-uTp*.10*(.5-.5*cos(vUv.y*min(uR.y*.5,240.)*6.2831));c=mix(c,c*.90+vec3(.030,.030,.038),uTp);float d=step(.90,hz(vec2(floor(u.x*60.+fr*7.),floor(vUv.y*240.)+fr)))*tb;c=mix(c,vec3(.72,.74,.78),d*.7);c+=tb*.05;}
    l=dot(c,LU);vec3 g=texture2D(tN,gl_FragCoord.xy/(256.*uGs*max(1.,uR.y/860.))+uGo).rgb-.5;c+=(g.r*.8+g*.35)*uGr*(.35+2.6*l*(1.-l));gl_FragColor=vec4(c,1.);}`,
    {
      t: { value: null },
      tA: { value: null },
      tB: { value: null },
      tD: { value: null },
      tF: { value: null },
      tN: { value: grain() },
      tH: { value: null },
      tS: { value: null },
      uMx: { value: new THREE.Matrix3() },
      uWv: { value: new THREE.Vector2() },
      uGs: { value: 1 },
      uDen: { value: 0 },
      uHa: { value: 0 },
      uTp: { value: 0 },
      uRay: { value: 0 },
      uGo: { value: new THREE.Vector2() },
      uDq: { value: 0 },
      uR: { value: new THREE.Vector2() },
      uNF: { value: new THREE.Vector2() },
      uE: { value: 1 },
      uB: { value: 0.3 },
      uSat: { value: 1 },
      uCon: { value: 1 },
      uVig: { value: 0.3 },
      uGr: { value: 0.05 },
      uCA: { value: 0 },
      uT: { value: 0 },
      uAO: { value: 1 },
      uDof: { value: 0 },
      uFoc: { value: 5 },
      uRng: { value: 5 },
      uWarp: { value: 0 },
      uFl: { value: 0 },
      uMono: { value: 0 },
      uFx: { value: 0 },
      uBr: { value: 1 },
      uLift: { value: new THREE.Color() },
      uGain: { value: new THREE.Color() },
      uSh: { value: new THREE.Color() },
      uHi: { value: new THREE.Color() },
    },
  );
  black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  constructor(public r: THREE.WebGLRenderer) {
    this.q.frustumCulled = false;
    this.sc.add(this.q);
    this.black.needsUpdate = true;
  }
  size(w: number, h: number) {
    w = Math.max(2, w | 0);
    h = Math.max(2, h | 0);
    if (this.rt && w === this.w && h === this.h && this.rt.samples === this.msaa) return;
    this.w = w;
    this.h = h;
    U.uPx.value = 1 / h;
    for (const t of [this.rt, this.ao, this.ao2, this.df, this.ry, ...this.mips, ...this.ups]) t?.dispose();
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.msaa, depthTexture: dt });
    const o = { type: THREE.UnsignedByteType, format: THREE.RedFormat, depthBuffer: false } as any;
    this.ao = new THREE.WebGLRenderTarget(w >> 1, h >> 1, o);
    this.ao2 = new THREE.WebGLRenderTarget(w >> 1, h >> 1, o);
    this.df = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.ry = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), { type: THREE.HalfFloatType, depthBuffer: false });
    this.mips = [];
    this.ups = [];
    let a = w >> 1,
      b = h >> 1;
    for (let i = 0; i < 6 && a > 4 && b > 4; i++) {
      const f = { type: THREE.HalfFloatType, depthBuffer: false } as any;
      this.mips.push(new THREE.WebGLRenderTarget(a, b, f));
      this.ups.push(new THREE.WebGLRenderTarget(a, b, f));
      a >>= 1;
      b >>= 1;
    }
  }
  private pass(m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null) {
    this.q.material = m;
    this.r.setRenderTarget(t);
    this.r.render(this.sc, this.cam);
  }
  /** true when there is something to add */
  private sunRays(cam: THREE.PerspectiveCamera) {
    if (!this.rays || this.p.shafts <= 0.01) return false;
    const d = U.uSunDir.value,
      v = tv.copy(d).transformDirection(cam.matrixWorldInverse);
    if (v.z > -0.2) return false;
    v.applyMatrix4(cam.projectionMatrix);
    const x = v.x * 0.5 + 0.5,
      y = v.y * 0.5 + 0.5,
      out = Math.max(Math.abs(v.x), Math.abs(v.y)),
      k = Math.max(0, Math.min(1, (1.75 - out) / 0.6));
    if (k <= 0) return false;
    const u = this.mRay.uniforms;
    u.t.value = this.rt.texture;
    u.tD.value = this.rt.depthTexture;
    u.uS.value.set(x, y);
    u.uR.value.set(this.w, this.h);
    u.uK.value = this.p.shafts * k * 0.3;
    this.pass(this.mRay, this.ry);
    return true;
  }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, time: number) {
    const r = this.r,
      p = this.p,
      light = p.exposure * this.zone * (0.55 + 0.45 * this.bright);
    U.uExpo.value = light;
    mirror.render(r, scene, cam, this.w, this.h);
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(scene, cam);
    const D = this.rt.depthTexture;
    if (this.useAO && p.ao > 0) {
      const u = this.mAO.uniforms;
      u.tD.value = D;
      u.uPi.value.copy(cam.projectionMatrixInverse);
      u.uP.value.copy(cam.projectionMatrix);
      u.uR.value.set(this.ao.width, this.ao.height);
      this.pass(this.mAO, this.ao);
      const b = this.mBlur.uniforms;
      b.tD.value = D;
      b.uR.value.set(this.ao.width, this.ao.height);
      b.uNF.value.set(cam.near, cam.far);
      b.tA.value = this.ao.texture;
      b.uDir.value.set(1, 0);
      this.pass(this.mBlur, this.ao2);
      b.tA.value = this.ao2.texture;
      b.uDir.value.set(0, 1);
      this.pass(this.mBlur, this.ao);
    }
    const n = this.mips.length;
    if (this.bloom) {
      const d = this.mDown.uniforms;
      for (let i = 0; i < n; i++) {
        const s = i ? this.mips[i - 1] : this.rt;
        d.t.value = s.texture;
        d.uR.value.set(s.width, s.height);
        d.uTh.value = i ? 0 : p.thresh;
        this.pass(this.mDown, this.mips[i]);
      }
      const u = this.mUp.uniforms;
      let prev = this.mips[n - 1];
      for (let i = n - 2; i >= 0; i--) {
        u.t.value = prev.texture;
        u.tB.value = this.mips[i].texture;
        u.uR.value.set(prev.width, prev.height);
        u.uK.value = 0.92;
        this.pass(this.mUp, this.ups[i]);
        prev = this.ups[i];
      }
    }
    const blur = this.lens && p.dof > 0.01;
    if (blur) {
      const u = this.mDof.uniforms;
      u.t.value = this.rt.texture;
      u.tA.value = this.ao.texture;
      u.tD.value = D;
      u.uR.value.set(this.w, this.h);
      u.uNF.value.set(cam.near, cam.far);
      u.uFoc.value = p.focus;
      u.uRng.value = p.range;
      u.uDof.value = p.dof;
      u.uAO.value = this.useAO ? p.ao : 0;
      this.pass(this.mDof, this.df);
    }
    const ray = this.sunRays(cam);
    const f = this.mFin.uniforms,
      frame = Math.floor(time * 24),
      s = this.stock,
      n1 = (a: number) => Math.sin(frame * a) * 0.6 + Math.sin(frame * a * 2.71 + 1) * 0.4;
    f.uMx.value.set(...(s.m as [number, number, number, number, number, number, number, number, number]));
    f.uDen.value = s.dens;
    f.uGs.value = s.size;
    f.uHa.value = this.bloom ? s.hal * 0.055 : 0;
    f.tH.value = this.bloom && this.ups[2] ? this.ups[2].texture : this.black;
    f.uWv.value.set(n1(0.71) * 0.00045 * this.weave, n1(0.53) * 0.0006 * this.weave);
    f.uTp.value = this.tape;
    f.uRay.value = ray ? 1 : 0;
    f.tS.value = this.ry.texture;
    f.tF.value = this.df.texture;
    f.uDq.value = blur ? 1 : 0;
    f.uGo.value.set((frame * 0.61803) % 1, (frame * 0.41421) % 1);
    f.t.value = this.rt.texture;
    f.tA.value = this.ao.texture;
    f.tB.value = this.bloom ? this.ups[0].texture : this.black;
    f.tD.value = D;
    f.uR.value.set(this.w, this.h);
    f.uNF.value.set(cam.near, cam.far);
    f.uE.value = light;
    f.uBr.value = 0.45 + 0.55 * this.bright;
    f.uB.value = p.bloom * 0.3;
    f.uSat.value = p.sat;
    f.uCon.value = p.contrast;
    f.uVig.value = p.vig;
    f.uGr.value = p.grain * s.grain;
    f.uCA.value = p.ca;
    f.uT.value = time;
    f.uAO.value = this.useAO ? p.ao : 0;
    f.uDof.value = p.dof;
    f.uFoc.value = p.focus;
    f.uRng.value = p.range;
    f.uWarp.value = p.warp;
    f.uFl.value = p.flash;
    f.uMono.value = p.mono;
    f.uFx.value = this.msaa ? 0 : 1;
    f.uLift.value.copy(p.lift);
    f.uGain.value.copy(p.gain);
    f.uSh.value.copy(p.shadow);
    f.uHi.value.copy(p.high);
    this.pass(this.mFin, null);
  }
}
