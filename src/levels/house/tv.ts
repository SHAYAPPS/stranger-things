// What is on in the Makis' living room: the weather at six, and the loon that says good night when Channel 6 goes home.
import { clamp, PI, rng, smooth, TAU } from '../../core/util';
import { F } from '../../kit/signs';
import { programme } from '../../play/tv';
type G = CanvasRenderingContext2D;
/** the lines of a picture tube, and a band that wanders up because the antenna is a coat hanger */
function tubeLines(g: G, t: number) {
  g.fillStyle = 'rgba(8,12,24,.16)';
  for (let y = 0; y < 240; y += 3) g.fillRect(0, y, 320, 1);
  const y = 240 - ((t * 34) % 330);
  g.fillStyle = 'rgba(255,255,255,.07)';
  g.fillRect(0, y, 320, 26);
}
const cloud = (g: G, x: number, y: number, s: number, c: string) => {
  g.fillStyle = c;
  for (const [a, b, r] of [
    [-0.9, 0.1, 0.55],
    [-0.2, -0.25, 0.75],
    [0.6, 0, 0.6],
    [1.1, 0.2, 0.4],
  ]) {
    g.beginPath();
    g.arc(x + a * s, y + b * s, r * s, 0, TAU);
    g.fill();
  }
  g.fillRect(x - 1.3 * s, y + 0.1 * s, 2.6 * s, 0.5 * s);
};
const text = (g: G, s: string, x: number, y: number, px: number, c: string, o: { f?: string; a?: CanvasTextAlign; w?: number } = {}) => {
  g.font = `${o.w ?? 800} ${px}px ${o.f || F.ov}`;
  g.textAlign = o.a || 'left';
  g.textBaseline = 'alphabetic';
  g.fillStyle = c;
  g.fillText(s, x, y);
};
programme('six', {
  ch: 6,
  name: 'Six at Six',
  says: [
    "Fog on the shore again tonight. I'm sorry, folks. I really am.",
    'If you were planning on seeing the lake tomorrow, plan on hearing it.',
    "Frost on the pumpkins by Friday. That's not a figure of speech.",
  ],
  draw(g, t) {
    /* a blue map with a lake in it; he stands on the left and is sorry */
    g.fillStyle = '#2f5a8a';
    g.fillRect(0, 0, 320, 240);
    g.fillStyle = '#5a8a5a';
    g.beginPath();
    g.moveTo(96, 0);
    g.lineTo(320, 0);
    g.lineTo(320, 206);
    g.bezierCurveTo(270, 190, 262, 160, 214, 168);
    g.bezierCurveTo(168, 176, 150, 150, 158, 118);
    g.bezierCurveTo(164, 90, 120, 74, 96, 60);
    g.fill();
    g.fillStyle = '#7ab0c8';
    g.beginPath();
    g.ellipse(230, 92, 48, 21, 0.24, 0, TAU);
    g.fill();
    const s = Math.sin(t * 0.5) * 5;
    cloud(g, 200 + s, 66, 22, '#e8ecee');
    cloud(g, 262 - s, 112, 17, '#c8d0d4');
    cloud(g, 236 + s * 0.6, 40, 13, '#f4f4f0');
    text(g, '41', 276, 60, 25, '#f8e8a0');
    text(g, '38', 184, 140, 25, '#f8e8a0');
    /* the man: brown jacket, a tie nobody would buy for himself */
    const say = Math.sin(t * 9) * Math.sin(t * 2.3) > 0,
      sorry = smooth(0.2, 1, Math.sin(t * 0.42)),
      nod = sorry * 5 + Math.sin(t * 1.3) * 1.2;
    g.save();
    g.translate(78, 0);
    g.fillStyle = '#7a4a2a';
    g.beginPath();
    g.moveTo(-58, 240);
    g.bezierCurveTo(-56, 156, -36, 146, -14, 140);
    g.lineTo(14, 140);
    g.bezierCurveTo(38, 146, 56, 158, 58, 240);
    g.fill();
    g.fillStyle = '#f0ead8';
    g.beginPath();
    g.moveTo(-13, 138);
    g.lineTo(13, 138);
    g.lineTo(0, 196);
    g.fill();
    g.fillStyle = '#c8502f';
    g.beginPath();
    g.moveTo(-5, 144);
    g.lineTo(5, 144);
    g.lineTo(8, 200);
    g.lineTo(0, 210);
    g.lineTo(-8, 200);
    g.fill();
    /* the arm with the pointer */
    const a = -0.62 + Math.sin(t * 0.7) * 0.16 + sorry * 0.5;
    g.strokeStyle = '#7a4a2a';
    g.lineWidth = 23;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(42, 168);
    g.lineTo(42 + Math.cos(a) * 46, 168 + Math.sin(a) * 46);
    g.stroke();
    g.strokeStyle = '#e0b48c';
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(42 + Math.cos(a) * 52, 168 + Math.sin(a) * 52);
    g.lineTo(42 + Math.cos(a) * 58, 168 + Math.sin(a) * 58);
    g.stroke();
    g.strokeStyle = '#1c1a18';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(42 + Math.cos(a) * 58, 168 + Math.sin(a) * 58);
    g.lineTo(42 + Math.cos(a - 0.2) * 122, 168 + Math.sin(a - 0.2) * 122);
    g.stroke();
    g.translate(0, nod);
    g.fillStyle = '#e0b48c';
    g.fillRect(-10, 118, 20, 26);
    g.beginPath();
    g.ellipse(0, 98, 26, 33, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#4a3020';
    g.beginPath();
    g.ellipse(0, 76, 28, 17, 0, PI, TAU);
    g.fill();
    g.fillRect(-28, 74, 7, 20);
    g.fillRect(21, 74, 7, 20);
    /* big glasses, and brows that ask for your understanding */
    g.strokeStyle = '#2c1c10';
    g.lineWidth = 2.5;
    for (const q of [-11, 11]) {
      g.beginPath();
      g.roundRect(q - 9, 88, 18, 14, 5);
      g.stroke();
      g.fillStyle = '#231a14';
      g.beginPath();
      g.arc(q, 95, Math.sin(t * 0.9) > 0.985 ? 0.6 : 2.6, 0, TAU);
      g.fill();
      g.beginPath();
      g.moveTo(q - 8, 85 - (q < 0 ? 0 : 4) * sorry);
      g.lineTo(q + 8, 85 - (q < 0 ? 4 : 0) * sorry);
      g.stroke();
    }
    g.fillStyle = '#5a3a24';
    g.fillRect(-13, 109, 26, 6);
    g.fillStyle = '#6a2a24';
    g.beginPath();
    g.ellipse(0, 119, 7, say ? 4 : 1.4, 0, 0, TAU);
    g.fill();
    g.restore();
    g.fillStyle = '#c8502f';
    g.fillRect(0, 208, 320, 32);
    text(g, 'FOG ON THE SHORE', 104, 231, 20, '#fff4dc');
    g.fillStyle = '#f4d060';
    g.beginPath();
    g.arc(296, 224, 12, 0, TAU);
    g.fill();
    text(g, '6', 296, 231, 20, '#8c2f24', { a: 'center' });
    tubeLines(g, t);
  },
});
programme('goodnight6', {
  ch: 6,
  name: 'Good night from Channel 6',
  says: ['This is Channel 6. We are going home now. You should too.'],
  draw(g, t) {
    /* the station has gone home; a loon looks after the screen until six in the morning */
    const C = ['#e8e4d8', '#e8c84a', '#4ab0a8', '#4a9a4a', '#a8508a', '#c8402c', '#2f4a8a'];
    C.forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect((i * 320) / 7, 0, 47, 240);
    });
    g.fillStyle = '#1c1e24';
    g.fillRect(0, 188, 320, 52);
    g.save();
    g.beginPath();
    g.arc(160, 104, 80, 0, TAU);
    g.fillStyle = '#dcd8c4';
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = '#1c1e24';
    g.stroke();
    g.clip();
    g.fillStyle = '#5a8a9a';
    g.fillRect(70, 126, 180, 70);
    g.strokeStyle = '#1c1e24';
    g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      const y = 134 + i * 9;
      for (let x = 70; x <= 250; x += 6) g.lineTo(x, y + Math.sin(x * 0.12 + t * 1.6 + i) * 1.8);
      g.stroke();
    }
    const y = Math.sin(t * 0.8) * 1.6;
    g.translate(0, y);
    /* a black back with white squares, a ring round the neck, a red eye */
    g.fillStyle = '#16181c';
    g.beginPath();
    g.moveTo(92, 136);
    g.bezierCurveTo(108, 100, 168, 100, 196, 126);
    g.bezierCurveTo(200, 138, 186, 146, 164, 146);
    g.lineTo(108, 146);
    g.fill();
    g.fillStyle = '#f0ece0';
    const r = rng(6);
    for (let i = 0; i < 30; i++) g.fillRect(108 + (i % 10) * 7 + r() * 2, 116 + Math.floor(i / 10) * 8 + r() * 2, 4, 3.4);
    g.fillStyle = '#16181c';
    g.beginPath();
    g.moveTo(178, 136);
    g.bezierCurveTo(176, 104, 182, 92, 186, 80);
    g.bezierCurveTo(190, 66, 214, 64, 218, 82);
    g.lineTo(242, 88);
    g.lineTo(216, 94);
    g.bezierCurveTo(206, 104, 204, 118, 202, 136);
    g.fill();
    g.fillStyle = '#f0ece0';
    for (let i = 0; i < 5; i++) g.fillRect(182 + i * 4.4, 106, 2, 12);
    g.fillStyle = '#d8301c';
    const blink = clamp(Math.abs(((t % 9) - 0.2) * 9), 0.08, 1);
    g.beginPath();
    g.ellipse(206, 78, 3.4, 3.4 * blink, 0, 0, TAU);
    g.fill();
    g.restore();
    text(g, 'GOOD NIGHT', 160, 214, 23, '#f0ece0', { a: 'center' });
    text(g, 'Channel 6 is back at six.', 160, 232, 13, '#c8c4b4', { a: 'center', w: 600 });
    tubeLines(g, t);
  },
});
