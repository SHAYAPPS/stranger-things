// The glass: takes a small picture and shows it the way a picture tube of 1982 would. Bent, a little soft, lines you can count, light that spills.
// Drawn by the graphics chip. Where that is not to be had (or too slow), a plain canvas does it with less charm.
import { settings } from '../../core/engine';
import { clamp } from './game';
const VERT = `#version 300 es
in vec2 p;
out vec2 v;
void main() { v = p; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D a, z;
uniform vec2 S, R;
uniform float on, t, wob, lamp;
in vec2 v;
out vec4 o;
vec3 lin(vec3 c) { return c * c * (.35 + .65 * c); }
vec3 at(ivec2 q) {
  q = clamp(q, ivec2(0), ivec2(S) - 1);
  vec3 c = lin(texelFetch(a, q, 0).rgb), b = lin(texelFetch(z, q, 0).rgb);
  /* the coating goes on glowing for a moment, red longest */
  return max(c, b * vec3(.34, .24, .2));
}
float hash(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = v * vec2(1., -1.);
  p *= 1. + vec2(p.y * p.y, p.x * p.x) * vec2(.022, .03);
  /* the glass ends in round corners */
  vec2 e = abs(p) - (1. - .07);
  float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .07, w = 2.5 / min(R.x, R.y);
  float in_ = 1. - smoothstep(-w, w, d);
  if (in_ <= 0.) { o = vec4(0.); return; }
  vec2 u = p * .5 + .5;
  u.x += wob * (sin(u.y * 34. + t * 9.) * .006 + (hash(vec2(floor(u.y * S.y), floor(t * 30.))) - .5) * .03);
  vec2 q = u * S;
  /* across: sharp in the middle of a square, soft at its edge. Down: every line is a beam, fatter where it is bright */
  float k = max(1., R.x / S.x), x = q.x - .5, xi = floor(x), xf = clamp((x - xi - .5) * k * .62 + .5, 0., 1.);
  float y = q.y - .5, yi = floor(y), yf = y - yi;
  vec3 c0 = mix(at(ivec2(xi, yi)), at(ivec2(xi + 1., yi)), xf), c1 = mix(at(ivec2(xi, yi + 1.)), at(ivec2(xi + 1., yi + 1.)), xf);
  vec3 s0 = .26 + .2 * sqrt(c0), s1 = .26 + .2 * sqrt(c1);
  float lines = smoothstep(1.6, 2.6, R.y / S.y);
  vec3 beam = c0 * exp(-yf * yf / (2. * s0 * s0)) + c1 * exp(-(1. - yf) * (1. - yf) / (2. * s1 * s1));
  vec3 c = mix(mix(c0, c1, yf), beam * 1.22, lines);
  /* three kinds of dust */
  float m = mod(gl_FragCoord.x, 3.);
  vec3 mask = m < 1. ? vec3(1.14, .9, .9) : m < 2. ? vec3(.9, 1.12, .9) : vec3(.9, .9, 1.16);
  c *= mix(vec3(1.), mask, .55 * smoothstep(1.8, 3., R.x / S.x));
  /* light spills inside the glass */
  vec3 g = lin(textureLod(a, u, 2.6).rgb) * .10 + lin(textureLod(a, u, 4.4).rgb) * .13;
  c = c * .98 + g;
  float vg = smoothstep(1.55, .55, length(p * vec2(.86, .9)));
  c *= mix(.62, 1.04, vg) * on * lamp;
  /* what is behind you: two ceiling lamps and an open door, so faintly that nobody takes them for a light in the game */
  vec2 h = v * vec2(R.x / R.y, 1.);
  float r1 = smoothstep(.09, .0, abs(h.y - .72 - h.x * .12)) * smoothstep(.34, .1, abs(h.x + .3));
  float r2 = smoothstep(.05, .0, abs(h.y - .5 - h.x * .1)) * smoothstep(.2, .05, abs(h.x - .32));
  float r3 = smoothstep(.12, .06, abs(h.x - .58 + h.y * .1)) * smoothstep(.5, .3, abs(h.y + .35));
  c += vec3(.009, .008, .012) * r1 + vec3(.0065, .006, .009) * r2 + vec3(.0016, .002, .0028) * r3 + vec3(.0045, .005, .0065);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.05));
  c += (hash(gl_FragCoord.xy + t) - .5) * .012;
  o = vec4(c * in_, in_);
}`;
export class Tube {
  el = document.createElement('canvas');
  /** true: the graphics chip does it */
  gl_ = false;
  /** 0 is off, 1 is warm */
  on = 1;
  /** how badly the picture holds */
  wob = 0;
  private gl: WebGL2RenderingContext | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private tex: WebGLTexture[] = [];
  private k = 0;
  private small: HTMLCanvasElement;
  private sg: CanvasRenderingContext2D;
  private img: ImageData;
  private buf: Uint32Array;
  private g: CanvasRenderingContext2D | null = null;
  private veil: HTMLCanvasElement | null = null;
  private t = 0;
  private slow = 0;
  private lamp = 1;
  constructor(
    public W: number,
    public H: number,
    plain = false,
  ) {
    this.small = document.createElement('canvas');
    this.small.width = W;
    this.small.height = H;
    this.sg = this.small.getContext('2d')!;
    this.img = this.sg.createImageData(W, H);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.style();
    if (!plain) this.start();
    if (!this.gl) this.plain();
  }
  private style() {
    this.el.style.cssText = 'position:absolute;max-width:none;max-height:none;filter:none;pointer-events:none;image-rendering:auto';
  }
  private start() {
    const gl = this.el.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;
    const make = (k: number, s: string) => {
        const h = gl.createShader(k)!;
        gl.shaderSource(h, s);
        gl.compileShader(h);
        return h;
      },
      p = gl.createProgram()!;
    gl.attachShader(p, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn('tube', gl.getProgramInfoLog(p));
      /* a canvas belongs to whoever has drawn on it first: the plain way needs a new one */
      this.el = document.createElement('canvas');
      this.style();
      return;
    }
    gl.useProgram(p);
    for (const n of ['a', 'z', 'S', 'R', 'on', 't', 'wob', 'lamp']) this.u[n] = gl.getUniformLocation(p, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (let i = 0; i < 2; i++) {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 7, gl.RGBA8, this.W, this.H);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.tex.push(t);
    }
    gl.uniform1i(this.u.a, 0);
    gl.uniform1i(this.u.z, 1);
    gl.uniform2f(this.u.S, this.W, this.H);
    this.gl = gl;
    this.gl_ = true;
  }
  /** no graphics chip: a canvas, with lines and dark corners painted over it */
  private plain() {
    if (this.gl) {
      this.gl.getExtension('WEBGL_lose_context')?.loseContext();
      const old = this.el;
      this.el = document.createElement('canvas');
      this.style();
      for (const k of ['left', 'top', 'width', 'height'] as const) this.el.style[k] = old.style[k];
      this.el.width = old.width;
      this.el.height = old.height;
      old.replaceWith(this.el);
      this.gl = null;
      this.gl_ = false;
    }
    this.g = this.el.getContext('2d');
    this.veil = null;
  }
  /** where it is on the page, in CSS pixels. `d`: device pixels for each */
  place(x: number, y: number, w: number, h: number, d: number) {
    const s = this.el.style;
    s.left = x + 'px';
    s.top = y + 'px';
    s.width = w + 'px';
    s.height = h + 'px';
    const cw = Math.round(w * d),
      ch = Math.round(h * d);
    if (this.el.width !== cw || this.el.height !== ch) {
      this.el.width = cw;
      this.el.height = ch;
      this.veil = null;
    }
  }
  /** show this picture. `ms`: how long the last frame of everything took, so that a slow machine can give up the glass and keep the game */
  show(paint: (out: Uint32Array) => void, dt: number, ms = 0) {
    this.t += dt;
    this.lamp = settings.flash ? 1 + 0.012 * Math.sin(this.t * 53) : 1;
    paint(this.buf);
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
      this.k ^= 1;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[this.k]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(this.buf.buffer));
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[this.k ^ 1]);
      gl.viewport(0, 0, this.el.width, this.el.height);
      gl.uniform2f(this.u.R, this.el.width, this.el.height);
      gl.uniform1f(this.u.on, this.on);
      gl.uniform1f(this.u.wob, this.wob);
      gl.uniform1f(this.u.t, this.t % 1000);
      gl.uniform1f(this.u.lamp, this.lamp);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.slow = ms > 40 ? this.slow + 1 : Math.max(0, this.slow - 2);
      if (this.slow > 90) this.plain();
      return;
    }
    if (gl) this.plain();
    const g = this.g!,
      w = this.el.width,
      h = this.el.height;
    this.sg.putImageData(this.img, 0, 0);
    g.globalAlpha = 1;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, w, h);
    g.save();
    g.beginPath();
    g.roundRect(0, 0, w, h, Math.min(w, h) * 0.04);
    g.clip();
    g.fillStyle = '#040406';
    g.fillRect(0, 0, w, h);
    g.globalAlpha = clamp(this.on);
    const dx = this.wob ? Math.sin(this.t * 31) * this.wob * w * 0.02 : 0;
    g.drawImage(this.small, dx, 0, w, h);
    g.globalAlpha = 1;
    g.drawImage((this.veil ??= this.lines(w, h)), 0, 0);
    g.restore();
  }
  private lines(w: number, h: number) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d')!,
      k = h / this.H;
    if (k > 1.7) {
      g.fillStyle = 'rgba(0,0,0,.26)';
      for (let i = 0; i < this.H; i++) g.fillRect(0, Math.round((i + 0.68) * k), w, Math.max(1, Math.round(k * 0.32)));
    }
    const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.56);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,.5)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    const l = g.createLinearGradient(0, 0, w * 0.5, h * 0.5);
    l.addColorStop(0, 'rgba(255,255,255,.07)');
    l.addColorStop(0.5, 'rgba(255,255,255,.015)');
    l.addColorStop(0.51, 'rgba(255,255,255,0)');
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
    return c;
  }
  stop() {
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.gl = null;
  }
}
