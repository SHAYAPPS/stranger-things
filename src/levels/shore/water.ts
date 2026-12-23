// The lake as you see it standing at the edge of it. This is where the whole story happens, so it has a surface of its own:
// it laps, it shows its stones where it is shallow, it breaks a lamp into pieces, and gusts walk about on it.
import * as THREE from 'three';
import { FOG_PARS, U } from '../../gfx/materials';
import type { World } from '../../core/world';
import { lerp } from '../../core/util';
export interface WaterO {
  /** what you look down into, the sky overhead, the sky low down, the hills on the far side, sun on the ripples */
  deep: string;
  sky: string;
  low: string;
  hill: string;
  glit: string;
  /** the shallows: the color of the bottom seen through a hand's depth of water */
  bed: string;
  chop: number;
  /** lights across the water: x, y, z, red, green, blue */
  lamps?: number[][];
}
const N = 12;
/** a lake from x -330 to 330 and from the shore out to z 420, fine at the edge where you stand, coarse where nobody can tell */
export function water(w: World, o: WaterO) {
  const nx = 210,
    nz = 150,
    P: number[] = [],
    D: number[] = [],
    I: number[] = [],
    X = (i: number) => {
      const t = (i / nx) * 2 - 1;
      return Math.sign(t) * (52 * Math.abs(t) + 278 * Math.pow(Math.max(0, (Math.abs(t) - 0.62) / 0.38), 2.2));
    },
    Z = (j: number) => {
      const t = j / nz;
      return lerp(-5, 21, t) + 400 * Math.pow(Math.max(0, (t - 0.72) / 0.28), 2.4);
    };
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = X(i),
        z = Z(j);
      P.push(x, 0, z);
      D.push(-w.phys.height(x, z));
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i,
        b = a + 1,
        c = a + nx + 1,
        d = c + 1;
      // what lies well above the water need not be drawn at all
      if (Math.max(D[a], D[b], D[c], D[d]) < -0.12) continue;
      I.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 1));
  g.setIndex(I);
  const lp = Array.from({ length: N }, () => new THREE.Vector3(0, -99, 0)),
    lc = Array.from({ length: N }, () => new THREE.Color(0, 0, 0));
  (o.lamps || []).slice(0, N).forEach((l, i) => {
    lp[i].set(l[0], l[1], l[2]);
    lc[i].setRGB(l[3], l[4], l[5]);
  });
  const C = (c: string) => ({ value: new THREE.Color(c) }),
    ring = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)),
    m = new THREE.ShaderMaterial({
      uniforms: {
        ...U,
        uD: C(o.deep),
        uS: C(o.sky),
        uL: C(o.low),
        uH: C(o.hill),
        uG: C(o.glit),
        uB: C(o.bed),
        uCh: { value: o.chop },
        uLP: { value: lp },
        uLC: { value: lc },
        uR: { value: ring },
      } as any,
      transparent: true,
      vertexShader:
        'attribute float aD;varying float vDp;varying vec3 vWP;void main(){vDp=aD;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec3 vWP;varying float vDp;uniform float uTime,uCh;uniform vec3 uD,uS,uL,uH,uG,uB,uLP[${N}],uLC[${N}];uniform vec4 uR[8];${FOG_PARS}
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float wv(vec2 p,float far){float t=uTime;float a=n(p*.5+vec2(t*.2,t*.12))*.55+n(p*1.3-vec2(t*.3,-t*.17))*.28;if(far<.9)a+=(n(p*3.4+vec2(-t*.5,t*.6))*.13+n(p*8.+vec2(t*.9,-t*.7))*.05)*(1.-far);
     return a;}
    void main(){vec2 p=vWP.xz;vec3 V=cameraPosition-vWP;float ds=length(V);V/=ds;float t=uTime;
     float gust=smoothstep(.52,.8,n(p*.045+vec2(-t*.05,t*.03))*.7+n(p*.13+vec2(-t*.16,t*.09))*.3);
     float far=smoothstep(14.,60.,ds);
     float e=.05+ds*.004;float a=wv(p,far);vec2 g=vec2(wv(p+vec2(e,0.),far)-a,wv(p+vec2(0.,e),far)-a)/e;g*=uCh*.34*(.55+1.1*gust)/(1.+ds*.014);
     /* small waves that come in and lie down */
     float sh=smoothstep(1.1,.05,vDp);float ph=vDp*15.+t*1.5+2.6*n(p*.32);g+=vec2(.05,.95)*cos(ph)*.045*sh*uCh;
     for(int i=0;i<8;i++){vec4 q=uR[i];float ag=t-q.z;if(ag<0.||ag>3.6)continue;vec2 d=p-q.xy;float r=length(d);float k=exp(-abs(r-ag*.95)*5.)*(1.-ag/3.6)*q.w;g+=d/max(r,.01)*sin((r-ag*.95)*22.)*k*.5;}
     vec3 Nn=normalize(vec3(-g.x,1.,-g.y));
     float fr=.03+.97*pow(1.-max(dot(Nn,V),0.),5.);vec3 R=reflect(-V,Nn);R.y=abs(R.y);
     vec3 sk=mix(uL,uS,pow(clamp(R.y,0.,1.),.55));
     /* the far shore, upside down: dark, and torn at its edge */
     float az=atan(R.x,R.z);float hh=(.05+.075*n(vec2(az*5.,3.))+.02*n(vec2(az*23.,9.)))*step(0.,R.z);
     sk=mix(uH,sk,smoothstep(hh-.02,hh+.05,R.y));
     vec3 deep=uD*(.62+.45*a)*(1.-.22*gust);
     float thin=exp(-max(vDp,0.)*1.9);
     vec3 body=mix(deep,uB,thin*.62);
     /* light on the bottom, where there is a bottom */
     vec2 cq=p*1.9+g*2.;float c1=n(cq+vec2(t*.33,t*.21)),c2=n(cq*1.31-vec2(t*.27,-t*.19)+7.);float ca=pow(1.-abs(c1-c2),14.);
     body+=uG*ca*.22*smoothstep(.02,.22,vDp)*exp(-max(vDp,0.)*2.4)*clamp(uSunDir.y*2.5,.15,1.);
     vec3 c=mix(body,sk,clamp(fr*1.12,0.,1.));
     float sp=max(dot(R,uSunDir),0.);c+=uG*(pow(sp,260.)*9.+pow(sp,26.)*.2)*(.6+.8*gust);
     /* a lamp on the other side: a column that is never whole */
     vec2 cp=cameraPosition.xz;for(int i=0;i<${N};i++){vec3 q=uLP[i];if(q.y<-50.)continue;vec2 L=q.xz-cp,Q=p-cp;float lq=length(Q),ll=length(L);if(lq>ll)continue;
      float da=(L.x*Q.y-L.y*Q.x)/(ll*lq);float mid=cameraPosition.y/(cameraPosition.y+q.y)*ll;
      float wob=(n(vec2(p.x*.35,p.y*.9)+t*vec2(.2,.55))-.5)*.016+(n(vec2(p.x*1.4,p.y*3.)-t*vec2(.3,1.1))-.5)*.008;
      float wid=.0035+.0075*smoothstep(mid*1.6,mid*.12,lq);
      float col=exp(-pow((da+wob)/wid,2.));
      float br=smoothstep(.38,.78,n(vec2(p.x*.25+t*.12,p.y*(.55+3.*smoothstep(60.,6.,lq))+t*.8+float(i)*5.)));
      float fall=smoothstep(.02,.35,lq/ll)*smoothstep(1.,.82,lq/ll)*exp(-abs(lq-mid)/(ll*.55));
      c+=uLC[i]*col*br*fall*1.5;}
     /* the edge: it comes up a hand's width and goes back, and does not hurry */
     float lap=.022*sin(t*.75+p.x*.55+1.7*n(p*.4))+.012*sin(t*1.31-p.x*1.3);
     float dd=vDp+lap;
     float line=smoothstep(.0,.012,dd)*smoothstep(.05,.018,dd);
     float bub=n(p*7.+vec2(t*.2,-t*.12));
     c+=uL*line*(.10+.24*smoothstep(.5,.8,bub));
     float al=smoothstep(0.,.9,vDp)*.42+.5*smoothstep(0.,.3,vDp)+.16;al=max(al,fr);al*=smoothstep(0.,.016,dd);
     gl_FragColor=vec4(fogApply(c,vWP),clamp(al,0.,1.));}`,
    });
  const mesh = new THREE.Mesh(g, m);
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  w.scene.add(mesh);
  w.obj.lake = mesh;
  let k = 0;
  /** a ring on the water, as from a stone or a fish: x, z, how strong */
  w.obj.ripple = (x: number, z: number, s = 1) => ring[k++ % 8].set(x, z, U.uTime.value, s);
  return mesh;
}
