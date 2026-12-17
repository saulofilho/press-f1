// 80x25 colour text mode, 720x400 pixels, plus a few bitmaps drawn on top
// (the BIOS logos). Attribute byte = background << 4 | foreground.
import { buildFont, CW, CH } from './font.js';

export { CW, CH };
export const COLS = 80, ROWS = 25, W = COLS * CW, H = ROWS * CH;
export const PAL = [
  '#000000', '#0000aa', '#00aa00', '#00aaaa', '#aa0000', '#aa00aa', '#aa5500', '#aaaaaa',
  '#555555', '#5555ff', '#55ff55', '#55ffff', '#ff5555', '#ff55ff', '#ffff55', '#ffffff',
];

export class Screen {
  constructor(canvas) {
    canvas.width = W; canvas.height = H;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.font = buildFont();
    this.atlas = PAL.map(col => this.colorAtlas(col));
    this.ch = new Uint16Array(COLS * ROWS);
    this.at = new Uint8Array(COLS * ROWS);
    this.off = true;
    this.reset();
  }

  colorAtlas(color) {
    const n = this.font.chars.length, c = document.createElement('canvas');
    c.width = n * CW; c.height = CH;
    const x = c.getContext('2d'), img = x.createImageData(n * CW, CH);
    const r = parseInt(color.slice(1, 3), 16), g = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16);
    this.font.masks.forEach((m, i) => {
      for (let y = 0; y < CH; y++) for (let xx = 0; xx < CW; xx++) {
        if (!m[y * CW + xx]) continue;
        const p = (y * n * CW + i * CW + xx) * 4;
        img.data[p] = r; img.data[p + 1] = g; img.data[p + 2] = b; img.data[p + 3] = 255;
      }
    });
    x.putImageData(img, 0, 0);
    return c;
  }

  code(c) { return this.font.index.get(c) ?? this.font.index.get('?'); }

  reset() { this.clear(0x07); this.gfx = []; this.cursor = false; }

  clear(attr = 0x07) {
    this.ch.fill(0); this.at.fill(attr);
    this.cx = this.cy = 0; this.dirty = true;
  }

  put(x, y, s, attr = 0x07) {
    for (const c of String(s)) {
      if (x >= 0 && x < COLS && y >= 0 && y < ROWS) {
        const i = y * COLS + x;
        this.ch[i] = this.code(c); this.at[i] = attr;
      }
      x++;
    }
    this.dirty = true;
  }

  center(y, s, attr, x0 = 0, w = COLS) { this.put(x0 + Math.floor((w - s.length) / 2), y, s, attr); }

  fill(x, y, w, h, c = ' ', attr = 0x07) { for (let r = 0; r < h; r++) this.put(x, y + r, c.repeat(w), attr); }

  box(x, y, w, h, attr, double = false) {
    const [tl, tr, bl, br, hz, vt] = double ? '╔╗╚╝═║' : '┌┐└┘─│';
    this.put(x, y, tl + hz.repeat(w - 2) + tr, attr);
    for (let r = 1; r < h - 1; r++) { this.put(x, y + r, vt, attr); this.put(x + w - 1, y + r, vt, attr); }
    this.put(x, y + h - 1, bl + hz.repeat(w - 2) + br, attr);
  }

  goto(x, y) { this.cx = x; this.cy = y; this.dirty = true; }

  render(now) {
    const blink = this.cursor && Math.floor(now / 266) % 2 === 0;
    if (!this.dirty && blink === this.lastBlink) return;
    this.lastBlink = blink; this.dirty = false;
    const x = this.ctx;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    if (this.off) return;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, a = this.at[i], bg = a >> 4;
      if (bg) { x.fillStyle = PAL[bg]; x.fillRect(c * CW, r * CH, CW, CH); }
      if (this.ch[i]) x.drawImage(this.atlas[a & 15], this.ch[i] * CW, 0, CW, CH, c * CW, r * CH, CW, CH);
    }
    for (const g of this.gfx) x.drawImage(g.img, g.x, g.y);
    if (blink) {
      x.fillStyle = PAL[this.at[this.cy * COLS + this.cx] & 15];
      x.fillRect(this.cx * CW, this.cy * CH + 13, CW - 1, 2);
    }
  }
}
