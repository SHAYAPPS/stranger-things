import * as THREE from 'three';
/** scene -> AO -> bloom -> film grade. Hand-rolled so it can scale down on weak GPUs. */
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
export class Post {
  rt!: THREE.WebGLRenderTarget;
  ao!: THREE.WebGLRenderTarget;
  ao2!: THREE.WebGLRenderTarget;
  mips: THREE.WebGLRenderTarget[] = [];
  ups: THREE.WebGLRenderTarget[] = [];
  q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  sc = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  w = 1;
  h = 1;
  useAO = true;
  msaa = 4;
  bloom = true;
  /** the player's own brightness setting */
  bright = 1;
  /** the room you are in, eased by the engine */
  zone = 1;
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
  };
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
  mFin = S(
    `uniform sampler2D t,tA,tB,tD;uniform vec2 uR,uNF;uniform float uE,uB,uSat,uCon,uVig,uGr,uCA,uT,uAO,uDof,uFoc,uRng,uWarp,uFl,uMono,uFx,uBr;uniform vec3 uLift,uGain,uSh,uHi;
   float L(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
   float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   vec3 sam(vec2 u){vec3 c=texture2D(t,u).rgb;if(uAO>0.)c*=mix(1.,texture2D(tA,u).r,uAO);return c;}
   float coc(vec2 u){float z=L(texture2D(tD,u).x);return clamp((abs(z-uFoc)-uRng*.25)/uRng,0.,1.)*uDof;}
   vec3 fx(vec2 u){vec2 e=1./uR;vec3 m=sam(u);if(uFx<.5)return m;vec3 a=sam(u+e*vec2(-.5,-.5)),b=sam(u+e*vec2(.5,-.5)),c=sam(u+e*vec2(-.5,.5)),d=sam(u+e*vec2(.5,.5));vec3 k=vec3(.299,.587,.114);float A=dot(a/(1.+a),k),B=dot(b/(1.+b),k),Cc=dot(c/(1.+c),k),D=dot(d/(1.+d),k);float r=max(max(A,B),max(Cc,D))-min(min(A,B),min(Cc,D));return mix(m,(a+b+c+d)*.25,smoothstep(.05,.2,r));}
   void main(){vec2 u=vUv;if(uWarp>0.)u+=uWarp*vec2(sin(u.y*11.+uT*1.1)+.5*sin(u.y*23.-uT*1.7),cos(u.x*9.+uT*.9))*.0016;vec2 q=u-.5;float r2=dot(q,q);vec3 c;
    if(uDof>0.01){float k=coc(u);vec3 s=sam(u);float w=1.;float an=h(gl_FragCoord.xy)*6.28;for(int i=0;i<22;i++){float f=(float(i)+.5)/22.;float r=sqrt(f)*k*.012,a=an+float(i)*2.39996;vec2 v=u+vec2(cos(a)*uR.y/uR.x,sin(a))*r;float kk=coc(v);float ww=smoothstep(0.,.3,kk+.02-(k-kk)*.0);vec3 cc=sam(v);ww*=1.+min(dot(cc,vec3(.33)),6.)*.35;s+=cc*ww;w+=ww;}c=s/w;}else c=fx(u);
    if(uCA>0.){vec2 o=q*r2*uCA*.05;c.r=sam(u+o).r;c.b=sam(u-o).b;}
    c+=texture2D(tB,u).rgb*uB;c*=uE;c+=uFl;c=aces(c);
    float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat*(1.-uMono));c=mix(c,c*uSh*2.,(1.-smoothstep(0.,.55,l))*.8);c=mix(c,1.-(1.-c)*(1.-uHi)*2.,smoothstep(.35,1.,l)*.5);c=(c-.18)*uCon+.18;c=c*uGain+uLift*(1.-c);
    c*=1.-uVig*smoothstep(.12,.72,r2*1.35);c=pow(max(c,0.),vec3(1./(2.2*uBr)));float g=h(gl_FragCoord.xy+fract(uT*7.13)*311.)-.5;c+=g*uGr*(1.15-l);gl_FragColor=vec4(c,1.);}`,
    {
      t: { value: null },
      tA: { value: null },
      tB: { value: null },
      tD: { value: null },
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
    for (const t of [this.rt, this.ao, this.ao2, ...this.mips, ...this.ups]) t?.dispose();
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.msaa, depthTexture: dt });
    const o = { type: THREE.UnsignedByteType, format: THREE.RedFormat, depthBuffer: false } as any;
    this.ao = new THREE.WebGLRenderTarget(w >> 1, h >> 1, o);
    this.ao2 = new THREE.WebGLRenderTarget(w >> 1, h >> 1, o);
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
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, time: number) {
    const r = this.r,
      p = this.p;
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
    const f = this.mFin.uniforms;
    f.t.value = this.rt.texture;
    f.tA.value = this.ao.texture;
    f.tB.value = this.bloom ? this.ups[0].texture : this.black;
    f.tD.value = D;
    f.uR.value.set(this.w, this.h);
    f.uNF.value.set(cam.near, cam.far);
    f.uE.value = p.exposure * this.zone * (0.55 + 0.45 * this.bright);
    f.uBr.value = 0.45 + 0.55 * this.bright;
    f.uB.value = p.bloom * 0.3;
    f.uSat.value = p.sat;
    f.uCon.value = p.contrast;
    f.uVig.value = p.vig;
    f.uGr.value = p.grain;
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
