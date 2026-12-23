// The name, in letters that are lit by one lamp: the lamp that hangs where the dot of the i belongs.
// Used by the opening titles and at the end of the credits. The lamp itself is a real one, in the 3D picture behind the letters.
import { LOGO, NAME } from '../../name';
import { h } from '../ui';

export class Letters {
  el: HTMLElement;
  private b: HTMLElement;
  private d: HTMLElement;
  private small: HTMLElement;
  /** where the dot of the i is: from the middle of the screen, in heights of the screen (x to the right, y up), how tall the lamp has to be there, and one em */
  dot = { x: 0, y: 0, h: 0.03, em: 0.19 };
  private on = () => this.place();
  constructor(small = '') {
    const [a, ...r] = LOGO.split(' ');
    this.b = h('div', { class: 'ln', role: 'heading', 'aria-level': '1', 'aria-label': NAME, html: `<span>${a}</span> <span>${r.join(' ')}</span>` });
    this.d = document.createElement('u');
    this.b.querySelector('i')?.append(this.d);
    this.small = h('p', {}, small);
    this.el = h('div', { class: 'sea sea-name' }, h('div', { class: 'bk' }, this.b, this.small));
    addEventListener('resize', this.on);
  }
  /** 0 dark, 1 the lamp is on */
  lit(k: number, small = k) {
    this.b.style.opacity = String(k);
    this.small.style.opacity = String(small);
  }
  /** make it as large as the screen allows, and measure. Call it once it is on the page; later it follows the window by itself */
  place() {
    const W = innerWidth,
      H = innerHeight,
      low = H < 520 && W > H * 1.3,
      s = this.el.style;
    this.el.classList.toggle('low', low);
    s.setProperty('--em', '100px');
    const w = this.b.offsetWidth / 100;
    const em = Math.min((W * (W > H && !low ? 0.62 : 0.86)) / w, H * 0.27);
    s.setProperty('--em', em.toFixed(1) + 'px');
    const d = this.d.getBoundingClientRect(),
      b = this.b.getBoundingClientRect(),
      x = d.left + d.width / 2,
      y = d.top + d.height / 2;
    this.b.style.setProperty('--x', (x - b.left).toFixed(1) + 'px');
    this.b.style.setProperty('--y', (y - b.top).toFixed(1) + 'px');
    this.dot.x = (x - W / 2) / H;
    this.dot.y = (H / 2 - y) / H;
    this.dot.h = Math.max(d.height, 9) / H;
    this.dot.em = em / H;
    return this.dot;
  }
  remove() {
    removeEventListener('resize', this.on);
    this.el.remove();
  }
}
