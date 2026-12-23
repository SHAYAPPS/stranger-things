// Two hands in front of a strong lamp. As big as a door, and nobody ever sees what it is meant to be.
type G = CanvasRenderingContext2D;
export type Beast = 'dog' | 'loon' | 'moose';
/** the light of the projector with nothing on it */
export const LIGHT = '#ffeec8';
/** a finger, or an arm: from here to there, this thick and then that thick */
const limb = (g: G, x0: number, y0: number, x1: number, y1: number, r0: number, r1: number) => {
  const a = Math.atan2(y1 - y0, x1 - x0),
    s = Math.sin(a),
    c = Math.cos(a);
  g.beginPath();
  g.moveTo(x0 + s * r0, y0 - c * r0);
  g.lineTo(x1 + s * r1, y1 - c * r1);
  g.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2);
  g.lineTo(x0 - s * r0, y0 + c * r0);
  g.arc(x0, y0, r0, a + Math.PI / 2, a + Math.PI * 1.5);
  g.fill();
};
const blob = (g: G, x: number, y: number, rx: number, ry: number, a = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, 0, 7);
  g.fill();
};
/** t: seconds, k: 0 the hands are still below the picture, 1 they are where they should be */
export function animal(g: G, who: Beast, t: number, k: number) {
  const W = g.canvas.width,
    H = g.canvas.height,
    talk = Math.max(0, Math.sin(t * 9)) * (t % 1.6 < 0.9 ? 1 : 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.shadowBlur = 0;
  g.fillStyle = LIGHT;
  g.fillRect(0, 0, W, H);
  if (k <= 0) return;
  g.save();
  g.translate(W / 2 + 18 * Math.sin(t * 1.3), H * 0.54 + (1 - k) * H + 5 * Math.sin(t * 2.1));
  g.rotate(0.03 * Math.sin(t * 1.7));
  /* a hand that is not quite in the plane of the glass has a soft edge */
  g.fillStyle = '#1c130c';
  g.shadowColor = '#1c130c';
  g.shadowBlur = 11;
  if (who === 'dog') {
    limb(g, -190, 330, -78, 60, 78, 58);
    limb(g, -120, 340, -30, 70, 70, 60);
    blob(g, -42, 8, 100, 80, -0.1);
    /* three fingers for the nose, the little one for the chin */
    limb(g, 10, -28, 186, -12, 38, 20);
    limb(g, 10, -6, 190, 2, 36, 17);
    g.save();
    g.translate(22, 44);
    g.rotate(0.06 + talk * 0.34);
    limb(g, 0, 0, 140, 4, 22, 13);
    g.restore();
    /* thumbs */
    limb(g, -58, -48, -46, -150 - 6 * Math.sin(t * 5), 25, 15);
    limb(g, -98, -36, -104, -134 + 6 * Math.sin(t * 5 + 1), 25, 15);
    g.shadowBlur = 0;
    g.fillStyle = LIGHT;
    blob(g, 34, -36, 11, 5, -0.2);
  } else if (who === 'loon') {
    limb(g, -110, 330, -60, -60, 66, 50);
    blob(g, -34, -92, 74, 58, 0.12);
    g.save();
    g.translate(18, -96);
    g.rotate(0.05);
    limb(g, 0, -6, 178, 2, 27, 7);
    g.rotate(0.05 + talk * 0.2);
    limb(g, 0, 16, 160, 18, 20, 6);
    g.restore();
    /* the other hand is the wing, and it is not doing very well */
    limb(g, -330, 330, -240, 120, 60, 46);
    for (let i = 0; i < 4; i++) limb(g, -240, 110, -330 - i * 16, 10 - i * 34 + 14 * Math.sin(t * 6 + i * 0.5), 26, 11);
    g.shadowBlur = 0;
    g.fillStyle = LIGHT;
    blob(g, -20, -106, 7, 6);
  } else {
    for (const s of [1, -1]) {
      limb(g, s * 210, 340, s * 74, 90, 72, 50);
      blob(g, s * 62, 30, 72, 58, s * 0.5);
      /* antlers: all the fingers anybody has */
      for (let i = 0; i < 4; i++) {
        const a = -0.3 - i * 0.34 + 0.05 * Math.sin(t * 3 + i);
        limb(g, s * 100, 4, s * (100 + Math.cos(a) * (150 - i * 5)), 4 + Math.sin(a) * (150 - i * 5), 26, 13);
      }
    }
    /* two thumbs, side by side: a very long face */
    limb(g, -13, 30, -10, 150 + talk * 14, 30, 24);
    limb(g, 13, 30, 10, 150 + talk * 14, 30, 24);
    g.shadowBlur = 0;
    g.fillStyle = LIGHT;
    blob(g, -30, 36, 6, 8);
    blob(g, 30, 36, 6, 8);
  }
  g.restore();
}
