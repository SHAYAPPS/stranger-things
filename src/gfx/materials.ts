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
  uSiltK: { value: 0.72 }, // how much silt lies on whatever faces up: 0 = swept
  uWet: { value: 0 },
  uWind: { value: 1 },
  uRim: { value: new THREE.Color(0.1, 0.12, 0.2) },
};
export const FOG_PARS = /* glsl */ `
uniform vec4 uFogA; uniform vec3 uFogCol,uFogSun,uSunDir;
vec3 fogApply(vec3 col,vec3 wp){vec3 d=wp-cameraPosition;float ds=length(d);vec3 rd=d/max(ds,1e-4);float k=uFogA.y,y=d.y*k;
 float a=uFogA.x*exp(-k*max(cameraPosition.y-uFogA.z,-20.))*ds*(abs(y)>1e-3?(1.-exp(-y))/y:1.);float f=min(1.-exp(-a),uFogA.w);
 float s=max(dot(rd,uSunDir),0.);s=.35*s*s+.65*pow(s,12.);return mix(col,mix(uFogCol,uFogSun,s),f);}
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
  trans?: number;
  env?: number;
  weave?: number;
  decal?: boolean;
  emissiveMap?: THREE.Texture;
  key?: string;
  fuzz?: number;
};
export function patch(m: THREE.Material, o: MOpt = {}) {
  const defs: string[] = [];
  if (o.wind) defs.push(`#define WIND ${o.wind.toFixed(3)}`);
  if (o.rim) defs.push(`#define RIM ${o.rim.toFixed(3)}`);
  if (o.skin) defs.push('#define SKIN');
  if (o.sway) defs.push('#define SWAY');
  if (o.trans) defs.push(`#define TRANS ${o.trans.toFixed(3)}`);
  if (o.weave) defs.push(`#define WEAVE ${o.weave.toFixed(2)}`);
  if (o.fuzz) defs.push(`#define FUZZ ${o.fuzz.toFixed(3)}`);
  if (!o.nodeep) defs.push('#define DEEPABLE');
  const D = defs.join('\n') + '\n';
  m.onBeforeCompile = (s) => {
    for (const k in U) s.uniforms[k] = (U as any)[k];
    s.vertexShader =
      D +
      `uniform float uTime,uWind,uDeep;varying vec3 vWP;\n` +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
#ifdef WIND
 { vec3 ip=vec3(0.);
 #ifdef USE_INSTANCING
  ip=instanceMatrix[3].xyz;
 #endif
  vec3 q=ip+transformed;float a=WIND*uWind;float sp=mix(1.,.45,uDeep);float w=sin(uTime*1.3*sp+q.x*.35+q.z*.27)+.5*sin(uTime*3.1*sp+q.x*1.1+q.z*.9);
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
      `uniform float uTime,uDeep,uWet,uSiltK;uniform vec3 uCaus,uSilt,uRim;varying vec3 vWP;\n` +
      FOG_PARS +
      CAUSTIC +
      s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
 float upF=0.;
#ifdef DEEPABLE
 { vec3 gn=normalize(cross(dFdx(vWP),dFdy(vWP)));upF=smoothstep(.35,.95,gn.y);
  if(uDeep>.5){float n=.5+.5*sin(vWP.x*1.7+sin(vWP.z*2.3))*sin(vWP.z*1.3+sin(vWP.y*3.+vWP.x));float k=clamp(upF*.85+.28*n,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.62,.78,.74),uSilt*(.7+.5*n),k*uSiltK);roughnessFactor=mix(roughnessFactor,.95,k*min(1.,uSiltK*1.4));}
  if(uWet>0.){float w=uWet*(.35+.65*upF);diffuseColor.rgb*=1.-.45*w;roughnessFactor=mix(roughnessFactor,.12+.25*roughnessFactor,w);}
 }
#endif`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
#ifdef WEAVE
 { vec2 q=vWVuv*WEAVE;vec2 g=vec2(cos(q.x)*step(.5,fract(q.y*.0796)),cos(q.y)*step(.5,fract(q.x*.0796)));normal=normalize(normal+.06*vec3(g,0.)); }
#endif`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
#ifdef DEEPABLE
 if(uDeep>.5){vec3 gn2=inverseTransformDirection(normal,viewMatrix);float c1=caus(vWP.xz*1.15+vWP.y*.35,uTime*.55);outgoingLight+=diffuseColor.rgb*uCaus*c1*smoothstep(-.15,.8,gn2.y);}
#endif
#ifdef RIM
 { float nv=1.-saturate(dot(normal,normalize(vViewPosition)));vec3 wn=inverseTransformDirection(normal,viewMatrix);float r=nv*nv*nv;outgoingLight+=uRim*RIM*r*(.45+.55*wn.y)*(.35+diffuseColor.rgb);
 #ifdef SKIN
  outgoingLight+=diffuseColor.rgb*vec3(1.,.32,.18)*.10*nv*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse);
 #endif
 }
#endif
#ifdef FUZZ
 { float nv=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*FUZZ*nv*nv; }
#endif
#ifdef TRANS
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
  return m;
}
const cache = new Map<string, THREE.MeshStandardMaterial>();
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
    p.normalMap = t.normalMap;
    p.roughnessMap = t.orm;
    p.metalnessMap = t.orm;
    p.roughness = o.rough ?? 1;
    p.metalness = o.metal ?? 1;
    p.normalScale = new THREE.Vector2(o.bump ?? 1, o.bump ?? 1);
  }
  if (o.map !== undefined) p.map = o.map;
  if (o.normalMap) p.normalMap = o.normalMap;
  if (o.emissive !== undefined) {
    p.emissive = new THREE.Color(o.emissive);
    p.emissiveIntensity = o.ei ?? 1;
  }
  if (o.emissiveMap) p.emissiveMap = o.emissiveMap;
  if (o.alphaTest) p.alphaTest = o.alphaTest;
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
