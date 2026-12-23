// One big sheet of paper for everything flat in a level: signs, posters, drawings, forms, pictures on the wall.
// However many pieces it holds, it is one texture, one material and one draw call.
import * as THREE from 'three';
import type { World } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import { canvasTex } from '../../gfx/textures';
import { glow, mat } from '../../gfx/materials';
import { canvas } from '../../core/util';
import { E } from '../../core/engine';
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
export class Sheet {
  /** a second version of one piece, kept for later */
  logFed: Draw = () => {};
  c: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  tex: THREE.Texture;
  /** lit like paper */
  paper: THREE.MeshStandardMaterial;
  /** what has been asked for and has no place yet */
  private wait: { id: string; w: number; h: number; f: Draw }[] = [];
  /** the upper edge of what is still free: [x, y, width] from left to right */
  private sky: [number, number, number][] = [];
  private low = 0;
  private at = new Map<string, [number, number, number, number]>();
  private shine: THREE.Material | null = null;
  constructor(
    w: World,
    /** the same key every time the level opens, so that the material is made only once */ key: string,
    public W = 2048,
    public H = 2048,
    rough = 0.82,
    /** how fine it is really painted: 0.5 is a quarter of the memory */ public k = E.q.dens < 0.5 ? 0.5 : 1,
  ) {
    [this.c, this.g] = canvas(Math.round(W * k), Math.round(H * k));
    this.g.scale(k, k);
    this.g.fillStyle = '#d8ccb0';
    this.g.fillRect(0, 0, W, H);
    this.tex = canvasTex(this.c);
    this.sky = [[2, 2, W - 2]];
    this.paper = mat(null, { map: this.tex, rough, alphaTest: 0.45, key: 'sheet:' + key });
    this.paper.map = this.tex;
    w.disposables.push(this.tex);
  }
  /** paint a piece, w by h points large, and remember it by name */
  add(id: string, w: number, h: number, f: Draw) {
    if (!this.at.has(id) && !this.wait.some((q) => q.id === id)) this.wait.push({ id, w, h, f });
    return this;
  }
  /** find a place for everything that waits: the tall ones first, each as high up as it goes */
  private pack() {
    if (!this.wait.length) return;
    const q = this.wait.splice(0).sort((a, b) => b.h - a.h || b.w - a.w);
    for (const p of q) {
      const w = p.w + 4,
        h = p.h + 4,
        S = this.sky;
      let best = -1,
        by = 1e9;
      for (let i = 0; i < S.length; i++) {
        if (S[i][0] + w > this.W) break;
        let y = 0,
          got = 0;
        for (let j = i; j < S.length && got < w; j++) {
          y = Math.max(y, S[j][1]);
          got += S[j][2];
        }
        if (got >= w && y < by) {
          by = y;
          best = i;
        }
      }
      if (best < 0 || by + h > this.H) {
        console.warn(`no room left on the sheet for "${p.id}"`);
        continue;
      }
      const x = S[best][0];
      this.at.set(p.id, [x, by, p.w, p.h]);
      this.low = Math.max(this.low, by + h);
      /* the new edge */
      let left = w;
      const n: [number, number, number][] = [[x, by + h, w]];
      let j = best;
      while (left > 0 && j < S.length) {
        if (S[j][2] <= left) left -= S[j++][2];
        else {
          n.push([S[j][0] + left, S[j][1], S[j][2] - left]);
          j++;
          left = 0;
        }
      }
      S.splice(best, j - best, ...n);
      this.redo(p.id, p.f);
    }
  }
  /** paint a piece again (the whole sheet goes to the graphics card once more: fine now and then, not every frame) */
  redo(id: string, f: Draw) {
    this.pack();
    if (!this.at.has(id)) return this;
    const [x, y, w, h] = this.at.get(id)!,
      g = this.g;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    f(g, w, h);
    g.restore();
    this.tex.needsUpdate = true;
    return this;
  }
  has(id: string) {
    this.pack();
    return this.at.has(id);
  }
  /** width through height of a piece */
  ratio(id: string) {
    this.pack();
    const r = this.at.get(id);
    return r ? r[2] / r[3] : 1;
  }
  uv(id: string): [number, number, number, number] {
    this.pack();
    const r = this.at.get(id);
    if (!r) throw new Error(`nothing called "${id}" on the sheet`);
    const e = 0.6;
    return [(r[0] + e) / this.W, 1 - (r[1] + r[3] - e) / this.H, (r[0] + r[2] - e) / this.W, 1 - (r[1] + e) / this.H];
  }
  /** how full the sheet is, 0 to 1 */
  get used() {
    this.pack();
    return this.low / this.H;
  }
  /** hang it up: facing +z, middle at x, y. Leave out `h` to keep its shape */
  hang(b: Builder, id: string, x: number, y: number, z: number, w: number, h = w / this.ratio(id), m: THREE.Material = this.paper, tint?: any) {
    const u = this.uv(id);
    b.use(m, tint);
    b.pic(x, y, z, w, h, u[0], u[1], u[2], u[3]);
    return this;
  }
  /** put it down: the top of the picture points to -z, turned by yaw */
  lay(
    b: Builder,
    id: string,
    x: number,
    y: number,
    z: number,
    w: number,
    yaw = 0,
    h = w / this.ratio(id),
    m: THREE.Material = this.paper,
    tint?: any,
  ) {
    const u = this.uv(id);
    b.push().t(x, y, z).ry(yaw);
    b.use(m, tint);
    b.quad([-w / 2, 0, h / 2], [w / 2, 0, h / 2], [w / 2, 0, -h / 2], [-w / 2, 0, -h / 2], [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]);
    b.pop();
    return this;
  }
  /** the same pieces lit from inside: a clock behind glass, a sign with a bulb in it */
  lit(i = 1.4) {
    return (this.shine ??= glow('#ffffff', i, { map: this.tex }));
  }
}
