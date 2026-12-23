// The wall over the pins, and the machine that throws writing onto it. League nights it shows the score. It is a dark film with
// light coming through where somebody has written, so every name makes the room a little brighter.
import * as THREE from 'three';
import { mat, U } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas, clamp, damp, lerp, rng, V } from '../../core/util';
import { F } from '../../kit/signs';
import type { World } from '../../core/world';
import { TEAMS } from './prints';
export const WALL = { x: 0, w: 10.5, y0: 1.06, y1: 3.28, z: -12.84 };
/** where the projector stands: the middle of its glass plate */
export const PROJ = { x: 0, y: 0.98, z: 2.98 };
const CW = 2048,
  CH = Math.round((CW * (WALL.y1 - WALL.y0)) / WALL.w),
  WARM = '#ffe9bf',
  LINE = 'rgba(150,190,220,.34)';
export const COLS = 6,
  ROWS = 6;
export class Wall {
  cv: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mesh: THREE.Mesh;
  beam: THREE.Mesh;
  plate: THREE.Mesh;
  /** how bright the projector is: 0..1 */
  on = 1;
  /** what it shows */
  what: 'scores' | 'names' | 'other' = 'scores';
  private lit = 0;
  /** how much of the sheet is letting light through: 0 an empty sheet, 1 thirty-six names. The room follows it */
  full = 0.42;
  private soft = 0.42;
  private neg = { value: 0 };
  private uL = { value: 0 };
  private uK = { value: 1 };
  private uGrab = { value: 0 };
  private names: string[] = [];
  private r = rng(36);
  private jig: number[][] = [];
  constructor(private w: World) {
    [this.cv, this.g] = canvas(CW, CH);
    this.tex = canvasTex(this.cv);
    this.tex.anisotropy = 8;
    for (let i = 0; i < 36; i++) this.jig.push([this.r.r(-0.02, 0.02), this.r.r(-6, 6), this.r.r(0.94, 1.04)]);
    const m = new THREE.ShaderMaterial({
      uniforms: { tMap: { value: this.tex }, uL: this.uL, uNeg: this.neg, uK: this.uK, uGrab: this.uGrab, uTime: U.uTime },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tMap;uniform float uL,uNeg,uK,uGrab,uTime;varying vec2 vU;
       void main(){vec2 u=vU;
        /* a new sheet being laid down comes in from the side, and somebody's hand with it */
        u.x+=uGrab;vec2 e=smoothstep(vec2(0.),vec2(.006,.03),u)*smoothstep(vec2(0.),vec2(.006,.03),1.-u);float in_=e.x*e.y;
        vec3 c=texture2D(tMap,u).rgb;c=mix(c,(1.-c)*vec3(1.,.93,.78),uNeg);
        /* old lens: sharp in the middle, a little blue at the edges */
        vec2 q=vU-.5;float v=1.-.55*dot(q*vec2(1.,.8),q*vec2(1.,.8))*2.;vec3 film=vec3(.018,.034,.058);
        vec3 o=(film+c*uK)*v*in_+vec3(1.,.86,.62)*(1.-in_)*.05;o*=1.+.02*sin(uTime*47.)*sin(uTime*13.);
        gl_FragColor=vec4(o*uL,1.);}`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(WALL.w, WALL.y1 - WALL.y0), m);
    this.mesh.position.set(WALL.x, (WALL.y0 + WALL.y1) / 2, WALL.z + 0.02);
    this.mesh.renderOrder = 2;
    w.scene.add(this.mesh);
    // ---- the light on its way there. It only shows where there is dust, and there is always dust
    const g = new THREE.BufferGeometry(),
      p: number[] = [],
      uv: number[] = [],
      ix: number[] = [],
      a = [PROJ.x, PROJ.y + 0.62, PROJ.z - 0.12],
      sl = 5;
    /* a few long sheets fanned over the height of the picture: seen from the side they add up to a beam */
    for (let i = 0; i < sl; i++) {
      const y = lerp(WALL.y0, WALL.y1, (i + 0.5) / sl),
        b = p.length / 3;
      p.push(a[0] - 0.03, a[1], a[2], a[0] + 0.03, a[1], a[2], WALL.w / 2, y, WALL.z, -WALL.w / 2, y, WALL.z);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    for (const s of [-0.6, -0.2, 0.2, 0.6]) {
      const b = p.length / 3;
      p.push(a[0], a[1] - 0.02, a[2], a[0], a[1] + 0.02, a[2], (s * WALL.w) / 2, WALL.y1, WALL.z, (s * WALL.w) / 2, WALL.y0, WALL.z);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    this.beam = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uL: this.uL, uK: { value: 1 }, uTime: U.uTime, uF: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform float uL,uTime,uF;varying vec2 vU;varying vec3 vP;
         float n(vec3 p){return .5+.5*sin(p.x*2.1+sin(p.z*1.3+uTime*.21)*1.7+uTime*.13)*sin(p.y*4.7+p.z*.9-uTime*.17+sin(p.x*3.1));}
         void main(){float x=vU.x*2.-1.;float e=1.-x*x;e*=e;float d=vP.z<${PROJ.z.toFixed(2)}?${PROJ.z.toFixed(2)}-vP.z:0.;
          float a=e*(.5+.5*n(vP))*(.030+.055*uF)/(.55+d*.34)*smoothstep(0.,.5,d)*smoothstep(15.8,9.,d);
          /* a sheet seen from its edge is a line, and seen down its length it is a stripe: neither is dust */
          vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));vec3 V_=normalize(vP-cameraPosition);
          a*=smoothstep(.02,.42,abs(dot(N,V_)))*smoothstep(.995,.8,abs(dot(V_,normalize(vP-vec3(${PROJ.x.toFixed(2)},${(PROJ.y + 0.62).toFixed(2)},${(PROJ.z - 0.12).toFixed(2)})))));
          a*=smoothstep(.0,.9,length(vP-cameraPosition)-.2);gl_FragColor=vec4(vec3(1.,.87,.64)*a*uL,1.);}`,
      }),
    );
    this.beam.renderOrder = 6;
    this.beam.frustumCulled = false;
    w.scene.add(this.beam);
    this.plate = this.machine();
    w.disposables.push({ dispose: () => (this.tex.dispose(), g.dispose()) });
    w.ups.push((dt) => {
      const q = Math.abs(this.lit - this.on) > 0.002;
      if (q) this.lit = damp(this.lit, this.on, this.on > this.lit ? 3.2 : 9, dt);
      this.soft = damp(this.soft, this.full, 2.4, dt);
      this.uL.value = this.lit;
      (this.beam.material as THREE.ShaderMaterial).uniforms.uF.value = this.soft;
      this.uGrab.value = this.slide > 0 ? (this.slide = Math.max(0, this.slide - dt * 1.9)) ** 2 * 1.2 : 0;
      if (this.dirty) {
        this.dirty = false;
        this.tex.needsUpdate = true;
      }
    });
    this.scores();
    this.lit = this.on;
  }
  slide = 0;
  dirty = false;
  /** an overhead projector: a box with a lamp in it, a glass plate, and a mirror on a stalk that looks at the wall */
  private machine() {
    const b = this.w.b,
      { x, y, z } = PROJ,
      steel = mat('metal', { rough: 0.8 }),
      blk = mat(null, { rough: 0.45, key: 'iblack' }),
      chrome = mat(null, { rough: 0.2, metal: 0.95 });
    b.push().t(x, y, z);
    b.use(steel, '#8a8c80');
    b.box(0, -0.17, 0, 0.44, 0.17, 0.44, { r: 0.02 });
    b.use(blk, '#1c1a17');
    for (let i = 0; i < 6; i++) b.box(0, -0.14 + i * 0.018, 0.2205, 0.3, 0.007, 0.002);
    b.box(0, 0, 0, 0.38, 0.008, 0.38);
    b.use(chrome, '#b8b8ac');
    b.bar(0.21, -0.1, -0.12, 0.21, 0.66, -0.12, 0.013, 9);
    b.bar(0.21, 0.6, -0.12, 0.02, 0.6, -0.12, 0.011, 8);
    b.use(steel, '#8a8c80');
    b.box(0, 0.5, -0.12, 0.13, 0.09, 0.13, { r: 0.012 });
    b.push().t(0, 0.6, -0.12).rx(0.72);
    b.box(0, 0, 0, 0.15, 0.17, 0.02, { r: 0.006 });
    b.pop();
    b.use(blk, '#1c1a17');
    b.cyl(0, 0.485, -0.12, 0.05, 0.05, 0.02, 18);
    b.box(-0.226, -0.08, 0.1, 0.012, 0.03, 0.03);
    b.pop();
    /* the same dark sheet that is on the wall, lying in a window cut out of black card. A little light gets out round the edges */
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.36),
      new THREE.ShaderMaterial({
        uniforms: { tMap: { value: this.tex }, uL: this.uL, uNeg: this.neg, uGrab: this.uGrab },
        vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform sampler2D tMap;uniform float uL,uNeg,uGrab;varying vec2 vU;
         void main(){vec2 u=vec2((vU.x-.5)*1.06+.5,(vU.y-.5)*${((1.06 * WALL.w) / (WALL.y1 - WALL.y0)).toFixed(3)}+.5);
          vec2 e=step(vec2(0.),u)*step(u,vec2(1.));float in_=e.x*e.y;u.x+=uGrab;in_*=step(u.x,1.)*.999+.001;
          vec3 c=texture2D(tMap,u).rgb;c=mix(c,(1.-c)*vec3(1.,.93,.78),uNeg);
          vec2 q=abs(vU-.5);float leak=smoothstep(.482,.499,max(q.x,q.y));
          vec3 o=mix(vec3(.012,.011,.010)+leak*vec3(1.6,1.25,.8)*uL,(vec3(.15,.11,.065)+c*vec3(2.1,1.8,1.35))*uL+vec3(.01),in_);
          gl_FragColor=vec4(o,1.);}`,
      }),
    );
    p.position.set(x, y + 0.0095, z);
    p.rotation.x = -Math.PI / 2;
    this.w.scene.add(p);
    return p;
  }
  private clear() {
    const { g } = this;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.fillStyle = '#000';
    g.fillRect(0, 0, CW, CH);
    this.neg.value = 0;
    this.dirty = true;
  }
  private rule(x0: number, y0: number, x1: number, y1: number, lw = 2.5, c = LINE) {
    const { g } = this;
    g.strokeStyle = c;
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  }
  /** a hand that writes with a grease pencil. k is how far it has got */
  private hand(t: string, x: number, y: number, px: number, o: { col?: string; max?: number; a?: number; k?: number; right?: boolean } = {}) {
    const { g } = this;
    g.save();
    g.translate(x, y);
    g.rotate(o.a || 0);
    g.font = `400 ${px}px ${F.mk}`;
    g.textBaseline = 'alphabetic';
    let L = g.measureText(t).width,
      s = 1;
    if (o.max && L > o.max) {
      s = o.max / L;
      L = o.max;
    }
    g.scale(s, 1);
    if (o.right) g.translate(-L / s, 0);
    if (o.k !== undefined && o.k < 1) {
      g.beginPath();
      g.rect(-px, -px * 1.4, px + (L / s) * o.k, px * 2);
      g.clip();
    }
    g.fillStyle = o.col || WARM;
    g.shadowColor = o.col || WARM;
    g.shadowBlur = px * 0.16;
    g.fillText(t, 0, 0);
    g.shadowBlur = 0;
    g.restore();
    return L;
  }
  /** league night: who is playing whom, and how it is going */
  scores(you?: { name: string; row: string[] }) {
    this.clear();
    this.what = 'scores';
    const r = rng(10),
      T = [
        [TEAMS.night, ['Marcus', 'Bev', 'Lyle', 'Stan']],
        [TEAMS.press, ['Corinne', 'Rose', 'Nettie', 'Vera']],
      ] as const,
      W = CW / 2;
    T.forEach(([t, who], k) => {
      const x0 = k * W + 40,
        x1 = (k + 1) * W - 40,
        y0 = 104,
        rh = 62,
        nx = x0 + 210,
        fw = (x1 - nx) / 11;
      this.hand(t.n, x0, 72, 52, { col: '#ffcf7a' });
      this.hand(k ? 'lanes 5 + 6' : 'lanes 1 + 2', x1, 70, 32, { right: true, col: '#a8c4d8' });
      for (let i = 0; i <= 5; i++) this.rule(x0, y0 + i * rh, x1, y0 + i * rh);
      this.rule(x0, y0, x0, y0 + 5 * rh);
      for (let i = 0; i <= 11; i++) this.rule(nx + i * fw, y0, nx + i * fw, y0 + 5 * rh, i === 10 ? 4 : 2);
      const rows = [...who] as string[];
      if (you && k === 0) rows[3] = you.name;
      rows.forEach((n, i) => {
        const y = y0 + i * rh + 44;
        this.hand(n, x0 + 8, y, 36, { max: 192, col: you && k === 0 && i === 3 ? '#fff6dc' : undefined });
        const row =
          you && k === 0 && i === 3
            ? you.row
            : Array.from({ length: 7 - ((i * 3 + k) % 2) }, () => r.pick(['X', '9 /', '8 1', '7 2', '9 -', 'X', '6 /', '7 /']));
        row.slice(0, 10).forEach((q, j) => this.hand(q, nx + j * fw + 8, y - 2, 30, { col: q === 'X' ? '#ffcf7a' : WARM, max: fw - 12 }));
      });
      this.hand(k ? '...she is hot tonight' : 'Stan: feet.', x0 + 8, y0 + 4 * rh + 44, 28, { col: '#a8c4d8', max: 560 });
    });
    this.full = 0.42;
  }
  private lines() {
    const top = 14,
      rh = (CH - 28) / ROWS,
      cw = (CW - 48) / COLS;
    for (let i = 0; i <= ROWS; i++) this.rule(24, top + i * rh, CW - 24, top + i * rh, 2, 'rgba(150,190,220,.2)');
    for (let i = 0; i <= COLS; i++) this.rule(24 + i * cw, top, 24 + i * cw, CH - 14, 2, 'rgba(150,190,220,.2)');
  }
  /** a new sheet: nothing on it but the lines */
  blank() {
    this.names = [];
    this.clear();
    this.what = 'names';
    this.lines();
    this.full = 0;
    this.slide = 1;
  }
  /** write line i (0..35) as far as k (0..1). Year first, small, if there is one. Order: down the first column, then the next */
  write(i: number, name: string, k = 1, year?: number) {
    this.names[i] = name;
    const rh = (CH - 28) / ROWS,
      cw = (CW - 48) / COLS,
      c = Math.floor(i / ROWS),
      q = i % ROWS,
      x = 24 + c * cw,
      y = 14 + q * rh,
      { g } = this,
      [a, dy, s] = this.jig[i % 36];
    g.save();
    g.beginPath();
    g.rect(x + 2, y + 2, cw - 4, rh - 4);
    g.clip();
    g.fillStyle = '#000';
    g.fillRect(x, y, cw, rh);
    const yr = year ? 62 : 0;
    if (year) this.hand(String(year), x + 10, y + rh * 0.62 + dy, 23, { col: '#a8c4d8', k: k * 4 });
    this.hand(name, x + 14 + yr, y + rh * 0.68 + dy, 47 * s, { a: a * 0.6, max: cw - 28 - yr, k: year ? clamp((k - 0.2) / 0.8) : k });
    g.restore();
    this.dirty = true;
    let n = 0;
    for (const t of this.names) if (t) n++;
    this.full = clamp((n - 1 + clamp(k)) / 36);
  }
  /** show somebody else's sheet. `neg` if it is dark writing on a light ground */
  show(c: CanvasImageSource, o: { neg?: boolean; full?: number } = {}) {
    this.clear();
    this.what = 'other';
    this.g.drawImage(c, 0, 0, CW, CH);
    this.neg.value = o.neg ? 1 : 0;
    if (o.full !== undefined) this.full = o.full;
  }
  /** middle of line i on the wall, for a camera that wants to be near it */
  spot(i: number) {
    const c = Math.floor(i / ROWS),
      q = i % ROWS;
    return V(WALL.x - WALL.w / 2 + ((c + 0.5) / COLS) * WALL.w, lerp(WALL.y1, WALL.y0, (q + 0.5) / ROWS), WALL.z);
  }
  /** how much light the wall gives to the room right now */
  get glow() {
    return this.lit * (0.12 + 0.88 * this.soft);
  }
}
