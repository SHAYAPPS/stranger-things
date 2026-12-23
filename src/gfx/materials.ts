import * as THREE from 'three';
import { tex } from './textures';
/** uniforms shared by reference across every material in the game */
export const U = {
  uTime: { value: 0 },
  uFogA: { value: new THREE.Vector4(0.01, 0.1, 0, 1) }, // density, height falloff, base y, max
  uFogCol: { value: new THREE.Color(0.5, 0.5, 0.6) },
  uFogSun: { value: new THREE.Color(0.5, 0.5, 0.6) },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uDeep: { value: 0 },
  uCaus: { value: new THREE.Color(0, 0, 0) },
  uSilt: { value: new THREE.Color(0.16, 0.17, 0.13) },
  uWet: { value: 0 },
  uWind: { value: 1 },
  uRim: { value: new THREE.Color(0.1, 0.12, 0.2) },
  /** how brightly the film is being exposed; the last pass sets it */
  uExpo: { value: 1 },
  /** one dot of the picture, as a share of its height */
  uPx: { value: 1 / 720 },
  /** a gust of wind going through, 0 to 1: leaves fly, trees and grass lean. Anybody may read it */
  uGust: { value: 0 },
  /** how hard it is raining, 0 to 1: rings on puddles and on the lake */
  uRain: { value: 0 },
  /** light for what floats in the air: the sky's, the sun's, and the four nearest lamps (place and reach, colour times strength) */
  uAmb: { value: new THREE.Color(0.5, 0.5, 0.5) },
  uSunC: { value: new THREE.Color(0, 0, 0) },
  uLP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, 1)) },
  uLC: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) },
  /** the picture in the puddles (mirror.ts): is there one, where it is, how high the water stands */
  uMk: { value: 0 },
  tMir: { value: null as THREE.Texture | null },
  uMir: { value: new THREE.Matrix4() },
  uMy: { value: 0 },
  /** the sky as water sees it (sky.ts) */
  tSky: { value: null as THREE.CubeTexture | null },
  /** light the walls send back (bounce.ts): the map, where it lies, and how strong it is, how many floors, the lowest one, from floor to floor */
  tBo: { value: null as THREE.Texture | null },
  uBoA: { value: new THREE.Vector4(0, 0, 1, 1) },
  uBoB: { value: new THREE.Vector4(0, 1, 0, 0) },
  /** the edge of the lake: how high the water stands, and how far up it has made everything dark. 0: no lake */
  uTide: { value: new THREE.Vector2(0, 0) },
};
export const FOG_PARS = /* glsl */ `
uniform vec4 uFogA; uniform vec3 uFogCol,uFogSun,uSunDir;
vec3 fogApply(vec3 col,vec3 wp){vec3 d=wp-cameraPosition;float ds=length(d);vec3 rd=d/max(ds,1e-4);float k=uFogA.y,y=d.y*k;
 float a=uFogA.x*exp(-k*max(cameraPosition.y-uFogA.z,-20.))*ds*(abs(y)>1e-3?(1.-exp(-y))/y:1.);float f=min(1.-exp(-a),uFogA.w);
 float s=max(dot(rd,uSunDir),0.);s=.35*s*s+.65*pow(s,12.);return mix(col,mix(uFogCol,uFogSun,s),f);}
`;
/** for things in the air: `lamps(p)` is what the lamps near p send there, `airLight(p)` that and the sky */
export const AIR = /* glsl */ `
uniform vec3 uAmb,uSunC;uniform vec4 uLP[4];uniform vec3 uLC[4];uniform float uPx;
vec3 lamps(vec3 p){vec3 l=vec3(0.);for(int i=0;i<4;i++){vec3 d=uLP[i].xyz-p;float r=dot(d,d),k=r/(uLP[i].w*uLP[i].w);k=max(0.,1.-k*k);l+=uLC[i]*k*k/(r+.3);}return l;}
vec3 airLight(vec3 p){return uAmb+lamps(p);}
`;
/** soft noise without the seams of `sin`, and rings where drops fall: `rip_(place)` leans the water */
export const NOISE = /* glsl */ `
float ph_(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float pv_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph_(i),ph_(i+vec2(1,0)),f.x),mix(ph_(i+vec2(0,1)),ph_(i+vec2(1,1)),f.x),f.y);}
vec2 rip1_(vec2 p,float t){vec2 i=floor(p),d=fract(p)-.5-(vec2(ph_(i+3.1),ph_(i+7.7))-.5)*.44;float r=ph_(i+.5),q=fract(t*(.8+.5*r)+r*7.),l=length(d),w=l-q*.30;return d/max(l,1e-3)*sin(w*70.)*exp(-w*w*700.)*(1.-q)*smoothstep(.34,.24,l);}
vec2 rip_(vec2 p,float t){return rip1_(p*3.1,t)+.7*rip1_(p*5.3+17.,t*1.13);}
`;
/** a road is never one color: slow changes of tone, squares that were mended, tar in old cracks */
const ROAD = /* glsl */ `
 { vec2 q=vWP.xz;float a=pv_(q*.10+3.),b=pv_(q*.55+11.),t=.84+.26*a+.16*(b-.5),ln=0.;
  float cr=abs(pv_(q*.23+pv_(q*.9)*.30)-.5),fw=fwidth(cr)+1e-4;ln=(1.-smoothstep(.004,.004+fw*1.4,cr))*min(1.,.005/fw)*smoothstep(.42,.55,pv_(q*.06+20.));
  vec2 ce=floor(q/9.),f=q-ce*9.;float r=ph_(ce);
  if(r>.70){vec2 c=vec2(2.8+3.4*ph_(ce+5.),2.8+3.4*ph_(ce+9.)),hw=vec2(.5+1.0*ph_(ce+13.),.5+1.5*ph_(ce+17.)),d=abs(f-c)-hw;float e=max(d.x,d.y)+(pv_(q*2.6)-.5)*.10,g=fwidth(e);t*=mix(1.,.74+.10*ph_(ce+21.),smoothstep(g,-g,e));ln=max(ln,.7*smoothstep(.035+g,.015,abs(e))*min(1.,.03/g));}
  diffuseColor.rgb*=t*(1.-.5*ln);roughnessFactor=mix(roughnessFactor,.45,ln*.6);}
`;
export const CAUSTIC = /* glsl */ `
float ridge_(vec2 p){return 1.-abs(sin(p.x)*cos(p.y));}
float caus(vec2 uv,float t){vec2 p=uv*1.7;p+=.6*vec2(sin(p.y*1.1+t*1.3),cos(p.x*1.2-t));p+=.33*vec2(sin(p.y*2.3-t*.9+1.7),cos(p.x*2.1+t*1.2));
 vec2 q=mat2(.8,.6,-.6,.8)*p*1.31+4.1;q+=.42*vec2(sin(q.y*1.4-t),cos(q.x*1.3+t*.8));
 float v=ridge_(p+vec2(t*.4,-t*.3))*ridge_(q+vec2(-t*.35,t*.25));v*=v;v*=v;v*=v;return min(v*1.7,2.);}
`;
type MOpt = {
  rough?: number;
  metal?: number;
  color?: any;
  side?: THREE.Side;
  emissive?: any;
  ei?: number;
  bump?: number;
  wind?: number;
  rim?: number;
  skin?: boolean;
  map?: THREE.Texture | null;
  normalMap?: THREE.Texture;
  alphaTest?: number;
  transparent?: boolean;
  opacity?: number;
  sway?: boolean;
  nodeep?: boolean;
  vc?: boolean;
  /** how much light comes through from behind (leaves, paper) */
  trans?: number;
  /** cards that stand for leaves. 'crown': every instance knows which way is out of the tree (`aN`); 'flat': lit from above. Never dark on the back */
  leaf?: 'crown' | 'flat';
  /** soft edges for cut-out cards; only with multisampling */
  a2c?: boolean;
  env?: number;
  weave?: number;
  /** ground that can stand under water: 1 a road (mended, with tar in its cracks), 2 anything else flat. `mat` knows the kinds */
  ground?: 1 | 2;
  decal?: boolean;
  emissiveMap?: THREE.Texture;
  key?: string;
  fuzz?: number;
  /** relief, roughness and metal lie in one picture (all surfaces of `textures.ts`). `mat` sets it */
  packed?: boolean;
  /** 0 to 1: how far the paint has come off at rounded edges, down to steel or wood. `mat` gives 1 to painted boards and metal */
  worn?: number;
};
export function patch(m: THREE.Material, o: MOpt = {}) {
  const defs: string[] = [];
  if (o.wind) defs.push(`#define WIND ${o.wind.toFixed(3)}`);
  if (o.rim) defs.push(`#define RIM ${o.rim.toFixed(3)}`);
  if (o.skin) defs.push('#define SKIN');
  if (o.sway) defs.push('#define SWAY');
  if (o.trans) defs.push(`#define TRANS ${o.trans.toFixed(3)}`);
  if (o.leaf) defs.push('#define LEAF');
  if (o.leaf === 'crown') defs.push('#define CROWN');
  if (o.weave) defs.push(`#define WEAVE ${o.weave.toFixed(2)}`);
  if (o.fuzz) defs.push(`#define FUZZ ${o.fuzz.toFixed(3)}`);
  if (o.ground) defs.push(`#define GROUND ${o.ground}`);
  if (o.packed) defs.push('#define PACKED');
  if (!o.nodeep) defs.push('#define DEEPABLE');
  const D = defs.join('\n') + '\n';
  m.onBeforeCompile = (s) => {
    for (const k in U) s.uniforms[k] = (U as any)[k];
    s.uniforms.uWorn = { value: o.worn || 0 };
    s.vertexShader =
      D +
      `uniform float uTime,uWind,uDeep,uGust;varying vec3 vWP;\n#ifdef CROWN\nattribute vec3 aN;\n#endif\n` +
      s.vertexShader
        .replace(
          '#include <defaultnormal_vertex>',
          `#include <defaultnormal_vertex>
#ifdef CROWN
 transformedNormal=normalMatrix*normalize(aN+.32*normalize(mat3(instanceMatrix)*objectNormal));
#endif`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
#ifdef WIND
 { vec3 ip=vec3(0.);
 #ifdef USE_INSTANCING
  ip=instanceMatrix[3].xyz;
 #endif
  vec3 q=ip+transformed;float a=WIND*uWind*(1.+1.6*uGust);float sp=mix(1.,.45,uDeep);float w=sin(uTime*1.3*sp+q.x*.35+q.z*.27)+.5*sin(uTime*3.1*sp+q.x*1.1+q.z*.9);
  float hh=max(position.y,0.);transformed.x+=w*a*hh*.05;transformed.z+=cos(uTime*1.1*sp+q.x*.3)*a*hh*.035;
  transformed.y+=sin(uTime*4.*sp+q.x*3.+q.y*2.)*a*.012; }
#endif
#ifdef SWAY
 { float a=uv.y*uv.y;transformed.x+=sin(uTime*.9+position.y*1.7+position.x*3.)*a*.05*(1.+3.*uDeep);transformed.z+=cos(uTime*.7+position.y*2.1)*a*.05*(1.+3.*uDeep);}
#endif
`,
        )
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
 vec4 wp_=vec4(transformed,1.);
#ifdef USE_INSTANCING
 wp_=instanceMatrix*wp_;
#endif
 vWP=(modelMatrix*wp_).xyz;`,
        );
    s.fragmentShader =
      D +
      `uniform float uTime,uDeep,uWet,uExpo,uWorn;uniform vec2 uTide;uniform sampler2D tBo;uniform vec4 uBoA,uBoB;uniform vec3 uCaus,uSilt,uRim;varying vec3 vWP;\n` +
      FOG_PARS +
      CAUSTIC +
      (o.ground ? NOISE + 'uniform sampler2D tMir;uniform mat4 uMir;uniform float uMk,uMy,uRain;float gPud=0.,gDamp=0.;vec2 gRip=vec2(0.);\n' : '') +
      s.fragmentShader
        .replace(
          '#include <lights_physical_pars_fragment>',
          `#include <lights_physical_pars_fragment>
#if defined(LEAF) && defined(TRANS)
 /* a leaf is thin: what falls on the far side glows on this one, most of all when you look into the light */
 void RE_Direct_Leaf(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 Nc,const in PhysicalMaterial m,inout ReflectedLight o){
  RE_Direct_Physical(L,P,N,V,Nc,m,o);float v=saturate(-dot(V,L.direction)),b=saturate(.55-.45*dot(N,L.direction));
  o.directDiffuse+=L.color*m.diffuseContribution*vec3(1.12,1.,.62)*(TRANS*RECIPROCAL_PI)*(b+2.2*v*v*v);}
 #undef RE_Direct
 #define RE_Direct RE_Direct_Leaf
#endif`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
#ifdef LEAF
 normal=normalize(vNormal);
#endif`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
 if(uBoB.x>0.){vec3 n=inverseTransformDirection(normal,viewMatrix);vec2 u=(vWP.xz+n.xz*.34-uBoA.xy)*uBoA.zw;if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.){float f=clamp(floor((vWP.y+n.y*.2-uBoB.z)/uBoB.w),0.,uBoB.y-1.);
  vec3 b=texture2D(tBo,vec2(u.x,(clamp(u.y,.01,.99)+f)/uBoB.y)).rgb;irradiance+=b*b*8.*uBoB.x*(.92-.22*n.y);}}
#include <lights_fragment_end>`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
 float upF=0.;
#ifdef DEEPABLE
 { vec3 gn=normalize(cross(dFdx(vWP),dFdy(vWP)));upF=smoothstep(.35,.95,gn.y);
  if(uDeep>.5){float n=.5+.5*sin(vWP.x*1.7+sin(vWP.z*2.3))*sin(vWP.z*1.3+sin(vWP.y*3.+vWP.x));float k=clamp(upF*.85+.28*n,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.62,.78,.74),uSilt*(.7+.5*n),k*.72);roughnessFactor=mix(roughnessFactor,.95,k);}
  float sh=uTide.y>0.?smoothstep(uTide.y,0.,vWP.y-uTide.x-.05*sin(vWP.x*1.3+sin(vWP.z*1.7+uTime*.35))-.03*sin(vWP.x*4.7+uTime*.6)):0.;
#ifdef GROUND
 #if GROUND==1
${ROAD}
 #endif
  /* wet in places: dark where it soaks, a mirror where it stands */
  if(uWet>0.||sh>0.){float h=pv_(vWP.xz*.33)*.55+pv_(vWP.xz*.9+7.)*.3+pv_(vWP.xz*2.7)*.15;gDamp=max(uWet*(.35+.65*upF)*smoothstep(.98-.62*uWet,.72-.42*uWet,h),sh*.9);gPud=clamp(1.3*upF*uWet*smoothstep(.66-.30*uWet,.60-.30*uWet,h),0.,1.);
   diffuseColor.rgb*=1.-.45*gDamp-.25*gPud;roughnessFactor=mix(mix(roughnessFactor,.34,gDamp*.8),.05,gPud);if(uRain>0.&&gPud>.05)gRip=rip_(vWP.xz,uTime)*gPud*uRain;}
#else
  float w=max(uWet*(.35+.65*upF),sh);if(w>0.){diffuseColor.rgb*=1.-.45*w;roughnessFactor=mix(roughnessFactor,.12+.25*roughnessFactor,w);}
#endif
 }
#endif`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
#if defined(PACKED) && !defined(FUZZ) && !defined(GROUND) && !defined(FLAT_SHADED)
 /* paint comes off where hands and boots and other boxes touch it: at the edges. On a rounded edge the normal is on its way from one side to
    the next, and shorter there (.29 on a box, never above .15 on a pipe with six sides). What shines (rough below .66) is looked after */
 { float e=1.-length(vNormal);if(uWorn>0.&&e>.15&&roughness>.66){float k=uWorn*smoothstep(.16,.27,e)*smoothstep(.25,.8,.5+.5*sin(vWP.x*23.+vWP.y*31.+3.*sin(vWP.z*19.+vWP.y*11.)+2.*sin(vWP.x*47.)));
  float st=step(.02,texelRoughness.b);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.22,.15),vec3(.52,.50,.47),st),k*(.45+.35*st));metalnessFactor=mix(metalnessFactor,.85,k*st);roughnessFactor=mix(roughnessFactor,.38,k*st);}}
#endif`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
#ifdef GROUND
 if(gPud+gDamp>0.){normal=normalize(mix(normal,nonPerturbedNormal,max(gPud,gDamp*.55)));if(uRain>0.)normal=normalize(normal+.5*(viewMatrix*vec4(gRip.x,0.,gRip.y,0.)).xyz);}
#endif
#ifdef WEAVE
 { vec2 q=vWVuv*WEAVE;vec2 g=vec2(cos(q.x)*step(.5,fract(q.y*.0796)),cos(q.y)*step(.5,fract(q.x*.0796)));normal=normalize(normal+.06*vec3(g,0.)); }
#endif`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
#ifdef GROUND
 float mk=uMk*smoothstep(1.1,.35,abs(vWP.y-uMy));if(mk>0.&&max(gPud,gDamp)>.02){vec4 q=uMir*vec4(vWP,1.);vec3 dn=normal-nonPerturbedNormal;vec2 uv=q.xy/q.w+dn.xy*vec2(.05,.12);float nv=saturate(dot(normal,normalize(vViewPosition))),F=.03+.97*pow(1.-nv,5.);
  vec3 A=textureLod(tMir,uv,0.).rgb,B=vec3(0.);for(int i=-2;i<=2;i++)B+=textureLod(tMir,uv+vec2(0.,float(i)*.028),3.6).rgb*.2;outgoingLight+=mk*F*(A*gPud+B*.75*gDamp*(1.-gPud));}
#endif
#ifdef DEEPABLE
 if(uDeep>.5){vec3 gn2=inverseTransformDirection(normal,viewMatrix);float c1=caus(vWP.xz*1.15+vWP.y*.35,uTime*.55);outgoingLight+=diffuseColor.rgb*uCaus*c1*smoothstep(-.15,.8,gn2.y);}
#endif
#ifdef RIM
 { float nv=1.-saturate(dot(normal,normalize(vViewPosition)));vec3 wn=inverseTransformDirection(normal,viewMatrix);float r=nv*nv*nv;outgoingLight+=uRim*RIM*r*(.45+.55*wn.y)*(.35+diffuseColor.rgb);
 #ifdef SKIN
  outgoingLight+=diffuseColor.rgb*vec3(1.,.32,.18)*.10*nv*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse);
 #endif
  /* people are lit the way a camera crew would do it: a lamp may come as close as it likes, a cheek never burns out */
  float y=dot(outgoingLight,vec3(.2126,.7152,.0722))*uExpo;if(y>.40)outgoingLight*=(.40+.60*(1.-exp((.40-y)/.60)))/y;
 }
#endif
#ifdef FUZZ
 { float nv=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*FUZZ*nv*nv; }
#endif
#if defined(TRANS) && !defined(LEAF)
 #if NUM_DIR_LIGHTS > 0
 { float b=pow(saturate(dot(normalize(vWP-cameraPosition),uSunDir)),3.);outgoingLight+=diffuseColor.rgb*directionalLights[0].color*TRANS*(.25+b); }
 #endif
#endif
#include <opaque_fragment>`,
        )
        .replace(
          '#include <fog_fragment>',
          'if(!(dot(gl_FragColor.rgb,vec3(1.))<2e3))gl_FragColor.rgb=diffuseColor.rgb*.2;gl_FragColor.rgb=fogApply(max(gl_FragColor.rgb,0.),vWP);',
        );
    if (o.weave) {
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vWVuv;\nvoid main() {\n vWVuv=uv;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 vWVuv;\nvoid main() {');
    }
  };
  m.customProgramCacheKey = () => D;
  /* a copy keeps all this: three.js leaves it behind */
  m.clone = () => patch((Object.getPrototypeOf(m) as THREE.Material).clone.call(m), o) as any;
  return m;
}
const cache = new Map<string, THREE.MeshStandardMaterial>();
/** every road in the game is laid with `bump: 0.45`, from the days when its stones were too big */
const BUMP: Record<string, number> = { asphalt: 1.8 };
/** cloth has a nap: light catches in it where you look along it */
const CLOTH = /^(fabric|curtain|carpet)$/;
/** what is painted, and handled */
const WORN = /^(siding|board|plank|panel|metal|wood)$/;
const GROUNDS: Record<string, 1 | 2> = { asphalt: 1, concrete: 2, dirt: 2, pebbles: 2, sand: 2 };
/* a lamp is not a point: right next to it light stops growing, so a bulb no longer burns a white hole into the wall behind it */
THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace(
  '1.0 / max( pow( lightDistance, decayExponent ), 0.01 )',
  '1.0 / ( pow( lightDistance, decayExponent ) + 0.1 )',
);
/* The lamp that throws the shadow is two lights in one place: it shines everywhere, and its twin (a spotlight) shines down and has the shadow.
   Inside the cone of the twin the lamp gives up what the twin brings, so that nothing gets brighter or darker when the shadow moves to
   another lamp. The twin is known by its falloff (1.8: a light that a level puts up by itself has 1.6). */
THREE.ShaderChunk.lights_pars_begin += `
#if NUM_SPOT_LIGHTS > 1 && NUM_POINT_LIGHTS > 4
vec3 twin(PointLight l, vec3 p){
  SpotLight s = spotLights[1];
  vec3 d = l.position - s.position;
  if (dot(d, d) > .06 || s.decay < 1.7) return l.color;
  return max(l.color - s.color * getSpotAttenuation(s.coneCos, s.penumbraCos, dot(normalize(s.position - p), s.direction)), 0.);
}
#endif
`;
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(
  'pointLight = pointLights[ i ];',
  `pointLight = pointLights[ i ];
		#if NUM_SPOT_LIGHTS > 1 && NUM_POINT_LIGHTS > 4
		pointLight.color = twin(pointLight, geometryPosition);
		#endif`,
);
/* one look into the picture where three things lie: see `textures.ts` */
for (const [chunk, was, now] of [
  [
    'roughnessmap_fragment',
    'vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );',
    'vec4 texelRoughness = texture2D( normalMap, vNormalMapUv );',
  ],
  ['metalnessmap_fragment', 'vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );', 'vec4 texelMetalness = texelRoughness;'],
  [
    'normal_fragment_maps',
    'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
    'vec3 mapN = vec3(texelRoughness.ra * 2.0 - 1.0, 0.); mapN.z = sqrt(saturate(1.0 - dot(mapN.xy, mapN.xy)));',
  ],
] as const)
  (THREE.ShaderChunk as any)[chunk] = THREE.ShaderChunk[chunk].replace(was, `\n#ifdef PACKED\n${now}\n#else\n${was}\n#endif\n`);
/** textured, tinted-by-vertex-colour, fogged PBR material */
export function mat(kind: string | null, o: MOpt = {}): THREE.MeshStandardMaterial {
  const key = o.key || kind + JSON.stringify(o, (k, v) => (v && v.isTexture ? v.uuid : v));
  let m = cache.get(key);
  if (m) return m;
  const p: any = {
    roughness: o.rough ?? 0.8,
    metalness: o.metal ?? 0,
    side: o.side ?? THREE.FrontSide,
    vertexColors: o.vc !== false,
    color: o.color ?? 0xffffff,
  };
  if (kind) {
    const t = tex(kind);
    p.map = t.map;
    p.normalMap = p.roughnessMap = p.metalnessMap = t.orm;
    if (!o.normalMap) o = { ...o, packed: true };
    p.roughness = o.rough ?? 1;
    p.metalness = o.metal ?? 1;
    p.normalScale = new THREE.Vector2(1, 1).multiplyScalar((o.bump ?? 1) * (BUMP[kind] ?? 1));
    if (GROUNDS[kind] && !o.decal) o = { ...o, ground: GROUNDS[kind] };
    if (CLOTH.test(kind) && o.fuzz === undefined) o = { ...o, fuzz: 0.6 };
    if (WORN.test(kind) && o.worn === undefined) o = { ...o, worn: 1 };
  }
  if (o.map !== undefined) p.map = o.map;
  if (o.normalMap) p.normalMap = o.normalMap;
  if (o.emissive !== undefined) {
    p.emissive = new THREE.Color(o.emissive);
    p.emissiveIntensity = o.ei ?? 1;
  }
  if (o.emissiveMap) p.emissiveMap = o.emissiveMap;
  if (o.alphaTest) p.alphaTest = o.alphaTest;
  if (o.a2c) p.alphaToCoverage = true;
  if (o.transparent) {
    p.transparent = true;
    p.opacity = o.opacity ?? 1;
    p.depthWrite = false;
  }
  if (o.env !== undefined) p.envMapIntensity = o.env;
  if (o.decal) {
    p.polygonOffset = true;
    p.polygonOffsetFactor = -2;
    p.polygonOffsetUnits = -2;
  }
  m = new THREE.MeshStandardMaterial(p);
  patch(m, o);
  (m as any).tile = kind ? tex(kind).tile : 1;
  (m as any).grain = kind === 'wood';
  m.name = key;
  cache.set(key, m);
  return m;
}
/** unlit, still fogged. For glows, screens, signs. */
export function glow(
  color: any,
  i = 1,
  o: {
    map?: THREE.Texture;
    transparent?: boolean;
    add?: boolean;
    side?: THREE.Side;
    opacity?: number;
    alphaTest?: number;
    vc?: boolean;
    depthTest?: boolean;
  } = {},
) {
  const m = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(i),
    map: o.map || null,
    transparent: !!(o.transparent || o.add),
    blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: !(o.transparent || o.add),
    side: o.side ?? THREE.FrontSide,
    opacity: o.opacity ?? 1,
    alphaTest: o.alphaTest || 0,
    vertexColors: !!o.vc,
    depthTest: o.depthTest !== false,
  });
  if (o.add) {
    // additive: fade toward black in fog, not toward fog colour
    m.onBeforeCompile = (s) => {
      for (const k in U) s.uniforms[k] = (U as any)[k];
      s.vertexShader =
        'varying vec3 vWP;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n vec4 wp_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wp_=instanceMatrix*wp_;\n#endif\n vWP=(modelMatrix*wp_).xyz;',
        );
      s.fragmentShader =
        'varying vec3 vWP;\n' +
        FOG_PARS +
        s.fragmentShader.replace(
          '#include <fog_fragment>',
          'gl_FragColor.rgb*=1.-dot(fogApply(vec3(0.),vWP),vec3(1.))/max(dot(uFogCol,vec3(1.)),1e-4);',
        );
    };
    m.customProgramCacheKey = () => 'glowadd';
  } else patch(m, { nodeep: true, ...(o as any), side: undefined });
  if (!o.add)
    m.onBeforeCompile = (s) => {
      for (const k in U) s.uniforms[k] = (U as any)[k];
      s.vertexShader =
        'varying vec3 vWP;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n vec4 wp_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wp_=instanceMatrix*wp_;\n#endif\n vWP=(modelMatrix*wp_).xyz;',
        );
      s.fragmentShader =
        'varying vec3 vWP;\n' + FOG_PARS + s.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb=fogApply(gl_FragColor.rgb,vWP);');
    };
  if (!o.add) m.customProgramCacheKey = () => 'glow';
  return m;
}
