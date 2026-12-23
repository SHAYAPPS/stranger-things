// Rain on a pane, and what it does to the light that comes through.
import * as THREE from 'three';
import { U } from '../../gfx/materials';
/** drops that hang, drops that let go. Gives how much water there is (x) and which way it bends the light (yz) */
const DROPS = /* glsl */ `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n));}
vec3 still(vec2 u){vec2 i=floor(u),f=fract(u)-.5;vec2 r=h2(i)-.5;float s=.10+.18*h1(i+7.);vec2 d=(f-r*.6)*vec2(1.,.86);float l=length(d);float a=smoothstep(s,s*.55,l)*step(.45,h1(i+3.));return vec3(a,d/s*a);}
/* they run a little, wait, and run again */
vec3 runs(vec2 u,float t){u.y+=0.;float c=floor(u.x);float n=h1(vec2(c,3.));float sp=.12+.16*n;float y=u.y*.34+t*sp+n*9.;float k=floor(y),f=fract(y);
 float g=f+.11*sin(f*19.+n*6.)*smoothstep(0.,.3,f)*smoothstep(1.,.7,f);float x=fract(u.x)-.5+.2*sin(u.y*1.7+n*20.)*.6-(h1(vec2(c,k))-.5)*.5;
 vec2 d=vec2(x*1.,(g-.16)*2.4);float hd=smoothstep(.16,.09,length(d*vec2(1.,.72)));
 float tr=smoothstep(.055,.02,abs(x))*smoothstep(.16,.3,g)*smoothstep(1.,.35,g);
 float on=step(.38,h1(vec2(c,k)+5.));return vec3((hd+tr*.5)*on,(d/.16*hd+vec2(x/.055*tr*.4,0.))*on);}
vec3 water(vec2 u,float t){vec3 a=still(u*vec2(46.,46.)),b=runs(u*vec2(17.,17.),t),c=runs(u*vec2(11.,11.)+31.7,t*1.3);b+=c;float k=clamp(a.x*(1.-b.x*.6)+b.x,0.,1.);return vec3(k,a.yz*(1.-min(b.x,1.))+b.yz);}
`;
/** a pane with rain on the outside. Uvs in metres. `sky` is what is behind it */
export function rainPane(sky: THREE.ColorRepresentation, dark: THREE.ColorRepresentation, o: { a?: number; rain?: number; veil?: number } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: U.uTime,
      uV: { value: o.veil ?? 0.55 },
      uS: { value: new THREE.Color(sky) },
      uD: { value: new THREE.Color(dark) },
      uA: { value: o.a ?? 0.12 },
      uR: { value: o.rain ?? 1 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vU;uniform float uTime,uA,uR,uV;uniform vec3 uS,uD;${DROPS}
     void main(){vec3 w=water(vU,uTime)*uR;float up=clamp(.5-.55*w.z,0.,1.);vec3 c=mix(uD,uS*1.25,up);float s=smoothstep(.55,.95,w.x)*smoothstep(-.1,-.75,w.z+w.y*.4);c+=uS*s*.9;
     float a=mix(uA,.82,smoothstep(.12,.7,w.x));gl_FragColor=vec4(mix(uS*uV,c,smoothstep(.1,.4,w.x)),a);}`,
  });
}
/** the patch of light such a pane throws on a wall: pale, and running. One quad with uvs in metres; W, H is the size of the pane */
export function rainLight(col: THREE.ColorRepresentation, W: number, H: number, k = 1, bars = 0) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uC: { value: new THREE.Color(col) }, uW: { value: new THREE.Vector2(W, H) }, uK: { value: k }, uB: { value: bars } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vU;uniform float uTime,uK,uB;uniform vec3 uC;uniform vec2 uW;${DROPS}
     void main(){vec2 q=abs(vU-uW*.5)/(uW*.5);float e=smoothstep(1.,.74,q.x)*smoothstep(1.,.66,q.y);if(e<=0.)discard;
     vec2 u=vU*vec2(.62,.5);vec3 r=runs(u*vec2(17.,15.),uTime)+runs(u*vec2(10.,9.)+31.7,uTime*1.3);float sh=1.-.62*clamp(r.x,0.,1.)+.5*smoothstep(.2,.9,r.x)*smoothstep(0.,.8,abs(r.y));
     sh*=.86+.14*sin(vU.x*9.+uTime*.35+2.*sin(vU.y*5.-uTime*.5));if(uB>.5)sh*=1.-.75*smoothstep(.44,.5,abs(fract(vU.x/uW.x*uB+.5)-.5));
     gl_FragColor=vec4(uC*uK*e*sh,1.);}`,
  });
}
