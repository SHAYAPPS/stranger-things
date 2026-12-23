// Four frames of "The Dam and You" (1952), so that the projector never throws an empty light: the title, the very nice town, the street
// lamp, and the street lamp with somebody under it. The full filmstrip is a game and brings its own.
import { F, fit } from '../../kit/signs';
import { rng, TAU } from '../../core/util';
type G = CanvasRenderingContext2D;
const base = (g: G, w: number, h: number, top: string, low: string) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, top);
    q.addColorStop(1, low);
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  },
  /** colours have gone brown at the edges, and there is a hair in the gate */
  old = (g: G, w: number, h: number) => {
    const q = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.68);
    q.addColorStop(0, 'rgba(120,60,20,0)');
    q.addColorStop(1, 'rgba(70,30,10,.5)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,240,210,.25)' : 'rgba(40,20,10,.25)';
      g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2);
    }
    g.strokeStyle = 'rgba(30,18,10,.7)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(w * 0.93, h);
    g.bezierCurveTo(w * 0.9, h * 0.93, w * 0.97, h * 0.92, w * 0.945, h * 0.87);
    g.stroke();
  },
  house = (g: G, x: number, y: number, s: number, c: string, roof: string) => {
    g.fillStyle = c;
    g.fillRect(x, y - 44 * s, 56 * s, 44 * s);
    g.fillStyle = roof;
    g.beginPath();
    g.moveTo(x - 6 * s, y - 44 * s);
    g.lineTo(x + 28 * s, y - 74 * s);
    g.lineTo(x + 62 * s, y - 44 * s);
    g.fill();
    g.fillStyle = '#f0d890';
    g.fillRect(x + 9 * s, y - 32 * s, 12 * s, 14 * s);
    g.fillRect(x + 35 * s, y - 32 * s, 12 * s, 14 * s);
    g.fillStyle = '#5a3a28';
    g.fillRect(x + 23 * s, y - 24 * s, 11 * s, 24 * s);
  },
  person = (g: G, x: number, y: number, s: number, c: string) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x - 8 * s, y);
    g.lineTo(x - 5 * s, y - 26 * s);
    g.lineTo(x + 5 * s, y - 26 * s);
    g.lineTo(x + 8 * s, y);
    g.fill();
    g.fillStyle = '#e8b890';
    g.beginPath();
    g.arc(x, y - 32 * s, 7 * s, 0, TAU);
    g.fill();
  },
  lampPost = (g: G, w: number, h: number) => {
    base(g, w, h, '#2f4a5e', '#6d8a86');
    g.fillStyle = '#3d5a4e';
    g.beginPath();
    g.moveTo(0, h * 0.72);
    g.quadraticCurveTo(w * 0.5, h * 0.6, w, h * 0.74);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    house(g, w * 0.08, h * 0.76, 1.35, '#c8c0a0', '#7a4a3a');
    house(g, w * 0.7, h * 0.77, 1.5, '#b8a890', '#4a5a5e');
    g.fillStyle = '#8a8a78';
    g.beginPath();
    g.moveTo(w * 0.36, h);
    g.lineTo(w * 0.47, h * 0.7);
    g.lineTo(w * 0.56, h * 0.7);
    g.lineTo(w * 0.76, h);
    g.fill();
    const q = g.createRadialGradient(w * 0.5, h * 0.3, 4, w * 0.5, h * 0.42, h * 0.48);
    q.addColorStop(0, 'rgba(255,225,140,.95)');
    q.addColorStop(0.3, 'rgba(255,215,130,.42)');
    q.addColorStop(1, 'rgba(255,215,130,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1f2a2c';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(w * 0.54, h * 0.82);
    g.lineTo(w * 0.54, h * 0.27);
    g.quadraticCurveTo(w * 0.54, h * 0.2, w * 0.5, h * 0.23);
    g.stroke();
    g.fillStyle = '#fff2c0';
    g.beginPath();
    g.arc(w * 0.5, h * 0.27, 11, 0, TAU);
    g.fill();
  };
export const FRAMES: ((g: G, w: number, h: number) => void)[] = [
  (g, w, h) => {
    base(g, w, h, '#e8c878', '#d8a050');
    g.fillStyle = '#2f5a5e';
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(0, h * 0.72);
    g.lineTo(w * 0.22, h * 0.58);
    g.lineTo(w * 0.78, h * 0.58);
    g.lineTo(w, h * 0.72);
    g.lineTo(w, h);
    g.fill();
    g.fillStyle = '#e8e0cc';
    for (let i = 0; i < 7; i++) g.fillRect(w * (0.27 + i * 0.075), h * 0.62, w * 0.03, h * 0.38);
    g.fillStyle = '#3a2418';
    fit(g, 'THE DAM AND YOU', w / 2, h * 0.24, w * 0.86, 62, F.cap);
    fit(g, 'a filmstrip for young people', w / 2, h * 0.4, w * 0.7, 25, F.ov, 700);
    fit(g, 'Turn the knob when you hear the tone.', w / 2, h * 0.49, w * 0.7, 18, F.ov, 600);
    old(g, w, h);
  },
  (g, w, h) => {
    base(g, w, h, '#9cc4c8', '#e8dcb0');
    g.fillStyle = '#6a9a6a';
    g.beginPath();
    g.moveTo(0, h * 0.6);
    g.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.6, h * 0.6);
    g.quadraticCurveTo(w * 0.8, h * 0.5, w, h * 0.6);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    house(g, w * 0.05, h * 0.78, 1.3, '#e8d0a0', '#a84a3a');
    house(g, w * 0.25, h * 0.75, 1.05, '#d8c8b8', '#4a6a7a');
    house(g, w * 0.62, h * 0.76, 1.2, '#e8e0cc', '#7a5a3a');
    house(g, w * 0.82, h * 0.8, 1.4, '#c8d0b0', '#a84a3a');
    g.fillStyle = '#f0ead8';
    g.fillRect(w * 0.45, h * 0.42, 40, h * 0.34);
    g.fillStyle = '#4a5a5e';
    g.beginPath();
    g.moveTo(w * 0.44, h * 0.42);
    g.lineTo(w * 0.489, h * 0.2);
    g.lineTo(w * 0.538, h * 0.42);
    g.fill();
    g.fillStyle = '#d8c890';
    g.fillRect(0, h * 0.8, w, h * 0.2);
    [0.14, 0.2, 0.35, 0.42, 0.58, 0.66, 0.71, 0.9].forEach((x, i) =>
      person(g, w * x, h * (0.86 + (i % 3) * 0.035), 1.2 + (i % 2) * 0.2, ['#a84a3a', '#2f5a6e', '#d8a03a', '#5a7a4a'][i % 4]),
    );
    old(g, w, h);
  },
  (g, w, h) => {
    lampPost(g, w, h);
    old(g, w, h);
  },
  (g, w, h) => {
    lampPost(g, w, h);
    /* nobody drew this */
    g.fillStyle = '#141a1c';
    g.beginPath();
    g.moveTo(w * 0.435, h * 0.845);
    g.quadraticCurveTo(w * 0.442, h * 0.6, w * 0.436, h * 0.47);
    g.quadraticCurveTo(w * 0.45, h * 0.435, w * 0.458, h * 0.43);
    g.quadraticCurveTo(w * 0.448, h * 0.36, w * 0.466, h * 0.352);
    g.quadraticCurveTo(w * 0.486, h * 0.36, w * 0.474, h * 0.43);
    g.quadraticCurveTo(w * 0.488, h * 0.437, w * 0.498, h * 0.47);
    g.quadraticCurveTo(w * 0.492, h * 0.6, w * 0.496, h * 0.845);
    g.quadraticCurveTo(w * 0.465, h * 0.86, w * 0.435, h * 0.845);
    g.fill();
    old(g, w, h);
  },
];
