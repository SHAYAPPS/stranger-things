// The print: a photograph on cream paper with a cut, wavy edge, a strip of masking tape across it, and June's marker on the tape.
// It is drawn here for everybody who shows one: the camera, the shoebox, "previously". And from here a finished print gets out of the game.
//   const c = await print(picture, { w: 480 })          a canvas, clear outside the edge of the paper
//   const f = await finish(canvas, { cap, date })       the whole thing, 1248 x 960, as a JPEG that can be saved and sent
//   await savePrint(f.blob, f.name)                     see `Saved`
//   const p = new Print(canvas, { w: 480, cap })        one on the glass: it develops, you can write on its tape, and it can be pressed and saved
import './shoebox.css';
import { NAME } from '../name';
import { canvas, rng } from '../core/util';
import { dataURL, file, type Picture } from '../play/album';
export const PRINT = { w: 1248, h: 960, edge: 48, pw: 1152, ph: 864 };
/** the colour of a dark table: what lies around the wavy edge in a file that knows no holes */
const TABLE = '#1b130d';
export const seedOf = (s: string) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7) >>> 0 || 7;
const cuts = new Map<number, number[][]>();
/** the edge of the paper, cut with the wavy shears of 1955: points all the way round, in the units of PRINT */
export function cutLine(seed: number) {
  let o = cuts.get(seed);
  if (o) return o;
  const R = rng(seed),
    { w, h } = PRINT,
    q: number[][] = [];
  /* along each side: long soft waves with a short nervous one on top, never deeper than 11 */
  const side = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number) => {
    const L = Math.hypot(x1 - x0, y1 - y0),
      a = R() * 6,
      b = R() * 6;
    let up = R() < 0.5;
    for (let t = 5; t < L - 5;) {
      const d = (up ? 2.2 : 6.6) + R() * 2.2 + 1.3 * Math.sin(t * 0.013 + a) + 0.8 * Math.sin(t * 0.041 + b),
        k = t / L;
      q.push([x0 + (x1 - x0) * k + nx * d, y0 + (y1 - y0) * k + ny * d]);
      up = !up;
      t += 8.5 + R() * 5;
    }
  };
  side(0, 0, w, 0, 0, 1);
  side(w, 0, w, h, -1, 0);
  side(w, h, 0, h, 0, -1);
  side(0, h, 0, 0, 1, 0);
  /* round the waves off: the middle of every stretch, and the bend between two of them */
  o = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i],
      b = q[(i + 1) % q.length],
      c = q[(i + 2) % q.length],
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      n = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
    o.push(m, [(m[0] + 2 * b[0] + n[0]) / 4, (m[1] + 2 * b[1] + n[1]) / 4]);
  }
  cuts.set(seed, o);
  return o;
}
/** the same edge for `clip-path`, so that the dark rim of a file never shows on the glass */
export const clipLine = (seed: number) =>
  `polygon(${cutLine(seed)
    .map(([x, y]) => `${((x / PRINT.w) * 100).toFixed(2)}% ${((y / PRINT.h) * 100).toFixed(2)}%`)
    .join(',')})`;
/** a strip of masking tape, lying along x, its middle at 0, 0 */
export function tape(g: CanvasRenderingContext2D, w: number, h: number, R: () => number, c = '#dfc894') {
  const end = (x: number, s: number) => {
    const p: number[][] = [],
      n = Math.max(5, Math.round(h / 7));
    for (let i = 0; i <= n; i++) p.push([x + s * (R() * 0.09 + (i % 2) * 0.05) * h, (-0.5 + i / n) * h]);
    return p;
  };
  const l = end(-w / 2, -1).reverse(),
    r = end(w / 2, 1);
  g.save();
  g.beginPath();
  for (const [i, p] of [...r, ...l].entries()) i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
  g.closePath();
  g.save();
  g.shadowColor = 'rgba(20,10,0,.5)';
  g.shadowBlur = h * 0.12;
  g.shadowOffsetY = h * 0.045;
  g.globalAlpha = 0.93;
  g.fillStyle = c;
  g.fill();
  g.restore();
  g.clip();
  /* crepe paper: fine wrinkles across, a shine along the middle, darker where it is pressed down */
  for (let x = -w / 2 - h * 0.15; x < w / 2 + h * 0.15; x += 1 + R() * h * 0.05) {
    g.fillStyle = R() < 0.5 ? `rgba(120,86,38,${0.05 + R() * 0.09})` : `rgba(255,246,220,${0.06 + R() * 0.14})`;
    const y = (R() - 0.5) * h * 0.5;
    g.fillRect(x, -h / 2 + y, 0.6 + R() * h * 0.018, h * (0.5 + R() * 0.7));
  }
  const s = g.createLinearGradient(0, -h / 2, 0, h / 2);
  s.addColorStop(0, 'rgba(110,76,30,.2)');
  s.addColorStop(0.16, 'rgba(255,250,230,.16)');
  s.addColorStop(0.7, 'rgba(255,250,230,0)');
  s.addColorStop(1, 'rgba(90,60,20,.24)');
  g.fillStyle = s;
  g.fillRect(-w, -h, w * 2, h * 2);
  g.restore();
}
/** words with a marker, never quite straight, made smaller until they fit */
export function marker(g: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, max = 1e9, c = '#2b2420') {
  g.font = `${px}px 'Permanent Marker', cursive`;
  const w = g.measureText(t).width;
  if (w > max) g.font = `${(px * max) / w}px 'Permanent Marker', cursive`;
  g.fillStyle = c;
  g.fillText(t, x, y);
  return Math.min(w, max);
}
export interface PrintO {
  /** what June has written on it. Without it there is no tape */
  cap?: string;
  /** what the lab printed on the edge: OCT 86 */
  date?: string;
  /** the same number is always the same piece of paper */
  seed?: number;
  /** width in pixels; the height follows. 1248 is the real thing */
  w?: number;
  /** fill what lies around the paper, for a JPEG */
  table?: boolean;
  /** leave the picture itself brown, as it is in the first second */
  brown?: boolean;
}
type Img = CanvasImageSource & { width: number; height: number };
/** draw a print of any picture. It is cut to 4 by 3 around the middle */
export function drawPrint(img: Img, o: PrintO = {}): HTMLCanvasElement {
  const { w, h, edge, pw, ph } = PRINT,
    k = (o.w ?? w) / w,
    [c, g] = canvas(Math.round(w * k), Math.round(h * k)),
    seed = o.seed ?? 7,
    R = rng(seed + 11);
  if (o.table) {
    g.fillStyle = TABLE;
    g.fillRect(0, 0, c.width, c.height);
  }
  g.scale(k, k);
  g.save();
  g.beginPath();
  for (const [i, p] of cutLine(seed).entries()) i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
  g.closePath();
  g.clip();
  g.fillStyle = '#efe4ca';
  g.fillRect(0, 0, w, h);
  /* old paper: it has gone yellow from the outside in, and somebody has held it by one corner */
  for (const [x, y, r, a] of [
    [0, 0, 420, 0.16],
    [w, h, 520, 0.2],
    [w, 0, 360, 0.12],
    [w * (0.2 + 0.6 * R()), h, 300, 0.12],
  ]) {
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, `rgba(176,130,62,${a})`);
    s.addColorStop(1, 'rgba(176,130,62,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
  }
  if (k > 0.3)
    for (let i = 0; i < 520; i++) {
      g.fillStyle = R() < 0.5 ? 'rgba(120,90,50,.07)' : 'rgba(255,255,250,.16)';
      const a = R() < 0.5;
      g.fillRect(a ? R() * w : R() < 0.5 ? R() * edge : w - R() * edge, a ? (R() < 0.5 ? R() * edge : h - R() * edge) : R() * h, 1 + R() * 7, 1);
    }
  /* the picture: whole width or whole height, whichever covers */
  const s = Math.max(pw / img.width, ph / img.height),
    iw = pw / s,
    ih = ph / s;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (img.width - iw) / 2, (img.height - ih) / 2, iw, ih, edge, edge, pw, ph);
  if (o.brown) {
    g.globalCompositeOperation = 'saturation';
    g.fillStyle = '#808080';
    g.fillRect(edge, edge, pw, ph);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = '#c99a68';
    g.fillRect(edge, edge, pw, ph);
    g.globalCompositeOperation = 'lighten';
    g.fillStyle = '#5d4129';
    g.fillRect(edge, edge, pw, ph);
  } else {
    /* paper has no black: the darkest it gets is a warm brown */
    g.globalCompositeOperation = 'lighten';
    g.fillStyle = '#16100d';
    g.fillRect(edge, edge, pw, ph);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = '#fffaf0';
    g.fillRect(edge, edge, pw, ph);
  }
  g.globalCompositeOperation = 'source-over';
  g.lineWidth = 2;
  g.strokeStyle = 'rgba(70,46,22,.28)';
  g.strokeRect(edge - 0.5, edge - 0.5, pw + 1, ph + 1);
  /* what the lab and we have printed on the edge */
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(104,78,46,.66)';
  if (o.date) {
    g.font = '600 17px Overpass, sans-serif';
    (g as any).letterSpacing = '5px';
    g.textAlign = 'center';
    g.fillText(o.date, w / 2, edge / 2 + 3);
    (g as any).letterSpacing = '0px';
  }
  g.font = '25px Caprasimo, serif';
  g.textAlign = 'right';
  g.fillStyle = 'rgba(96,68,36,.86)';
  g.fillText(NAME, w - edge - 2, h - edge / 2 - 1);
  g.restore();
  /* the light catches the cut */
  g.beginPath();
  for (const [i, p] of cutLine(seed).entries()) i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
  g.closePath();
  g.lineWidth = 1.6;
  g.strokeStyle = 'rgba(255,250,236,.75)';
  g.stroke();
  if (o.cap) strip(g, o.cap, seed);
  return c;
}
/** where the tape lies on a print, in the units of PRINT: middle, size, angle */
export function tapeOn(g: CanvasRenderingContext2D, cap: string, seed: number) {
  const R = rng(seed + 5);
  g.font = "46px 'Permanent Marker', cursive";
  const w = Math.min(760, Math.max(250, g.measureText(cap).width)) + 74,
    a = (R() - 0.62) * 0.034;
  return { x: 30 + w / 2 + R() * 34, y: PRINT.h - 80 + (R() - 0.5) * 8, w, h: 78, a };
}
function strip(g: CanvasRenderingContext2D, cap: string, seed: number) {
  const t = tapeOn(g, cap, seed);
  g.save();
  g.translate(t.x, t.y);
  g.rotate(t.a);
  tape(g, t.w, t.h, rng(seed + 3));
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  marker(g, cap, 0, 3, 46, t.w - 70, 'rgba(38,30,26,.93)');
  g.restore();
}
export function image(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('this picture cannot be read'));
    i.src = src;
  });
}
/** 1951 has another film in the camera */
const OLD = new Set(['last-goodnight', 'under-the-blanket']);
export const labDate = (p: Pick<Picture, 'sc'>) => (OLD.has(p.sc || '') ? 'OCT 51' : 'OCT 86');
/** a picture from the album as a print, `w` pixels wide */
export const print = async (p: Pick<Picture, 'src' | 'id' | 'cap' | 'sc'>, o: PrintO = {}) =>
  drawPrint(await image(p.src), { cap: p.cap, date: labDate(p), seed: seedOf(p.id), w: 480, ...o });

// ---------------------------------------------------------------- out of the game
const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f’']/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
export interface Finished {
  blob: Blob;
  /** the same, as an address for an <img>. A picture that carries itself can be saved from any page, by a finger or a right click */
  url: string;
  name: string;
}
/** the finished print in full size, as a file */
export async function finish(img: Img, o: PrintO & { cap?: string }): Promise<Finished> {
  const c = drawPrint(img, { ...o, w: PRINT.w, table: true }),
    b = await file(c, 0.9),
    /* the other way of asking for it cannot be put off by the browser */
    url = b ? await dataURL(b) : c.toDataURL('image/jpeg', 0.9),
    blob = b ?? new Blob([Uint8Array.from(atob(url.split(',')[1] || ''), (x) => x.charCodeAt(0))], { type: 'image/jpeg' });
  if (!blob.size) throw new Error('no picture');
  return { blob, url, name: [slug(NAME), slug(o.cap || '')].filter(Boolean).join('-') + '.jpg' };
}
/**
 * saved: it is on the way. shared: the phone has asked where to put it. declined: somebody said no, so leave it at that. wait: too many at once, try again in a moment.
 * no: this page cannot do it; the picture on the glass is the way. unsure: the browser was asked, and says nothing (a page inside another page may ignore it)
 */
export type Saved = 'saved' | 'shared' | 'declined' | 'wait' | 'no' | 'unsure';
const host = () => (window as any).claude;
let bank: any,
  asking: Promise<any> | null = null;
/** the page the game is published in can take a minute to say whether it saves files. Ask early: when the camera or the shoebox is opened */
export function readyToSave() {
  if (typeof host()?.use !== 'function') return null;
  return (asking ??= Promise.resolve()
    .then(() => host().use('downloads'))
    .catch(() => null)
    .then((d) => (bank = d ?? null)));
}
const later = <T>(ms: number, v: T) => new Promise<T>((r) => setTimeout(() => r(v), ms));
const phone = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/** give the player the file. Call it straight from the click or the key: some browsers only allow it then */
export async function savePrint(blob: Blob, name: string): Promise<Saved> {
  if (typeof host()?.use === 'function') {
    if (bank === undefined) await Promise.race([readyToSave(), later(9000, null)]);
    if (!bank?.save) return 'no';
    try {
      await bank.save({ filename: name, data: blob });
      return 'saved';
    } catch (e: any) {
      if (e?.code === 'declined') return 'declined';
      if (e?.code === 'rate_limited') return 'wait';
      bank = null;
      return 'no';
    }
  }
  const f = typeof File === 'function' ? new File([blob], name, { type: 'image/jpeg' }) : null;
  /* an iPhone puts a downloaded picture where nobody finds it; its own sheet says "Save image" */
  if (phone() && f && navigator.canShare?.({ files: [f] })) {
    try {
      await navigator.share({ files: [f] });
      return 'shared';
    } catch (e: any) {
      if (e?.name === 'AbortError') return 'declined';
    }
  }
  const a = document.createElement('a'),
    url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return window.top === window.self ? 'saved' : 'unsure';
}
/** can this page save at all? Without it there is no button, only the picture itself */
export const canSave = () => bank !== null || typeof host()?.use !== 'function';
/** what to say afterwards */
export const SAID: Record<Saved, string> = {
  saved: 'Saved. Look in your downloads.',
  shared: 'There it goes.',
  declined: 'Not saved, then.',
  wait: 'That was a lot of pictures at once. Try again in a moment.',
  no: 'This page cannot save files. Press and hold the picture, or right-click it.',
  unsure: 'If nothing happened, press and hold the picture, or right-click it.',
};
export const HOLD = 'Press and hold, or right-click, to save it';

// ---------------------------------------------------------------- on the glass
/** a print somebody holds. The <img> in it is the finished picture itself, 1248 pixels wide: pressing it for a while, or a right click, saves it */
export class Print {
  el = document.createElement('div');
  img = new Image();
  cap: string;
  date?: string;
  seed: number;
  private file: Promise<Finished> | null = null;
  private done: Finished | null = null;
  /** counts the files up: only the newest one is shown */
  private no = 0;
  /** still in the bath: nobody sees the finished one yet */
  private wet = false;
  private first: HTMLCanvasElement;
  private input: HTMLInputElement | null = null;
  constructor(
    private src: Img,
    private o: { w: number; cap?: string; date?: string; seed?: number; edit?: (cap: string) => void; develop?: boolean },
  ) {
    this.cap = (o.cap || '').slice(0, 40);
    this.date = o.date;
    this.seed = o.seed ?? 7;
    const { el, img } = this,
      k = Math.min(2, devicePixelRatio || 1);
    el.className = 'print';
    this.size(o.w);
    img.className = 'real';
    img.alt = this.cap ? `A photograph. On the tape: ${this.cap}` : 'A photograph';
    img.style.clipPath = clipLine(this.seed);
    this.first = drawPrint(src, { cap: o.develop ? '' : this.cap, date: this.date, seed: this.seed, w: Math.round(o.w * k) });
    this.first.className = 'proof';
    el.append(this.first);
    if (o.edit) this.pen();
    if (!o.develop) void this.finish();
  }
  /** `w`: how wide it lies on the glass */
  size(w: number) {
    this.el.style.width = w + 'px';
    this.el.style.height = (w * PRINT.h) / PRINT.w + 'px';
    this.el.style.setProperty('--u', String(w / PRINT.w));
  }
  /** the real thing, as a file */
  finish(): Promise<Finished> {
    if (this.file) return this.file;
    const n = ++this.no;
    const made = finish(this.src, { cap: this.cap, date: this.date, seed: this.seed }).then(async (f) => {
      if (n !== this.no) return f;
      this.done = f;
      this.img.src = f.url;
      await this.img.decode?.().catch(() => 0);
      if (!this.wet) this.show();
      return f;
    });
    /* no file: the painted one stays on the glass, and whoever asks again gets another try */
    made.catch(() => {
      if (n === this.no) this.file = null;
    });
    return (this.file = made);
  }
  private show() {
    if (!this.img.parentNode) this.el.prepend(this.img);
    this.first.remove();
  }
  /** two and a half seconds: a pale sheet, then brown, then everything, and at the end somebody sticks a strip of tape on it. `taped`: that moment, for its sound */
  async develop(sec = 2.5, still = false, taped?: () => void) {
    const { el, src } = this,
      { edge, pw, ph } = PRINT,
      w = this.first.width,
      pic = document.createElement('canvas'),
      veil = document.createElement('i');
    pic.width = Math.round((pw * w) / PRINT.w);
    pic.height = Math.round((ph * w) / PRINT.w);
    const g = pic.getContext('2d')!,
      s = Math.max(pic.width / src.width, pic.height / src.height),
      iw = pic.width / s,
      ih = pic.height / s;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, (src.width - iw) / 2, (src.height - ih) / 2, iw, ih, 0, 0, pic.width, pic.height);
    pic.className = 'pic';
    veil.className = 'veil';
    for (const q of [pic, veil])
      Object.assign(q.style, {
        left: (edge / PRINT.w) * 100 + '%',
        top: (edge / PRINT.h) * 100 + '%',
        width: (pw / PRINT.w) * 100 + '%',
        height: (ph / PRINT.h) * 100 + '%',
        animationDuration: sec + 's',
      });
    this.wet = true;
    el.append(pic, veil);
    /* the file is made while it develops, so that a click on "Save" finds it ready */
    const file = this.finish().catch(() => null);
    await later(still ? 250 : sec * 1000, 0);
    if (this.cap) {
      const k = w / PRINT.w,
        [c, q] = canvas(this.first.width, this.first.height),
        t = tapeOn(q, this.cap, this.seed);
      q.scale(k, k);
      strip(q, this.cap, this.seed);
      c.className = 'proof';
      c.style.transformOrigin = `${(t.x / PRINT.w) * 100}% ${(t.y / PRINT.h) * 100}%`;
      el.append(c);
      taped?.();
      if (!still)
        await c
          .animate?.(
            [
              { transform: 'scale(1.16) rotate(1.5deg)', opacity: 0.4 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 150, easing: 'ease-in' },
          )
          .finished.catch(() => 0);
      setTimeout(() => c.remove(), 900);
    }
    const f = await file;
    this.wet = false;
    if (f) this.show();
    else {
      const c = drawPrint(src, { cap: this.cap, date: this.date, seed: this.seed, w });
      c.className = 'proof';
      /* a browser can save a canvas as well, if it is asked with the right button */
      c.style.pointerEvents = 'auto';
      this.first.replaceWith(c);
      this.first = c;
    }
    pic.remove();
    veil.remove();
  }
  /** the tape can be written on */
  private pen() {
    const b = document.createElement('button');
    b.className = 'write';
    b.type = 'button';
    b.title = 'Write something else';
    b.setAttribute('aria-label', 'Write something else on the tape');
    b.onclick = () => this.write();
    this.el.append(b);
    this.place(b);
  }
  private place(e: HTMLElement, wide = false) {
    const [, g] = canvas(1, 1),
      t = tapeOn(g, wide ? 'M'.repeat(18) : this.cap || 'Marrow, Monday', this.seed),
      L = t.x - t.w / 2;
    if (wide) t.w = Math.max(t.w, 800);
    Object.assign(e.style, {
      left: (L / PRINT.w) * 100 + '%',
      top: ((t.y - t.h / 2) / PRINT.h) * 100 + '%',
      width: (t.w / PRINT.w) * 100 + '%',
      height: (t.h / PRINT.h) * 100 + '%',
      transform: `rotate(${t.a}rad)`,
    });
  }
  get writing() {
    return !!this.input;
  }
  /** open the tape for writing: 40 letters */
  write() {
    if (this.input || !this.o.edit) return;
    const i = (this.input = document.createElement('input'));
    i.className = 'ink';
    i.maxLength = 40;
    i.value = this.cap;
    i.spellcheck = false;
    i.autocomplete = 'off';
    i.setAttribute('aria-label', 'What the tape says');
    this.place(i, true);
    /* what is typed here is not for the game */
    for (const n of ['keydown', 'keyup', 'keypress']) i.addEventListener(n, (e) => e.stopPropagation());
    let over = false;
    const end = (keep: boolean) => {
      if (over) return;
      over = true;
      this.input = null;
      const t = i.value.trim().replace(/\s+/g, ' ').slice(0, 40);
      i.remove();
      if (keep && t !== this.cap) this.say(t);
    };
    i.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        end(e.key === 'Enter');
      }
    });
    i.addEventListener('blur', () => end(true));
    this.el.append(i);
    i.focus();
    i.select();
  }
  private say(t: string) {
    this.cap = t;
    this.file = null;
    this.done = null;
    this.img.alt = t ? `A photograph. On the tape: ${t}` : 'A photograph';
    this.o.edit?.(t);
    const b = this.el.querySelector<HTMLElement>('.write');
    if (b) this.place(b);
    void this.finish();
  }
  /** save it. Call it straight from the click */
  async save(): Promise<Saved> {
    try {
      const f = this.done ?? (await this.finish());
      return await savePrint(f.blob, f.name);
    } catch (e) {
      console.warn('the print could not be saved', e);
      return 'no';
    }
  }
}
