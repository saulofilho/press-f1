// 9x16 text-mode font. Letters come from our 5x7 design (glyphs.js);
// box drawing, shades and triangles are drawn here so lines join cell to cell.
import { GLYPHS } from './glyphs.js';

export const CW = 9, CH = 16;

// [up, down, left, right]: 0 none, 1 single, 2 double
const BOX = {
  '─': [0, 0, 1, 1], '│': [1, 1, 0, 0], '┌': [0, 1, 0, 1], '┐': [0, 1, 1, 0],
  '└': [1, 0, 0, 1], '┘': [1, 0, 1, 0], '├': [1, 1, 0, 1], '┤': [1, 1, 1, 0],
  '┬': [0, 1, 1, 1], '┴': [1, 0, 1, 1], '┼': [1, 1, 1, 1],
  '═': [0, 0, 2, 2], '║': [2, 2, 0, 0], '╠': [2, 2, 0, 2], '╣': [2, 2, 2, 0],
  '╦': [0, 2, 2, 2], '╩': [2, 0, 2, 2], '╟': [2, 2, 0, 1], '╢': [2, 2, 1, 0],
  '╤': [0, 1, 2, 2], '╧': [1, 0, 2, 2],
};
const CORNERS = '╔╗╚╝';
const SPECIAL = '░▒▓█▀▄►◄▲▼';
const CX = 4, CY = 7, XM = CW - 1, YM = CH - 1;

export function buildFont() {
  const chars = [];
  for (let c = 32; c < 127; c++) chars.push(String.fromCharCode(c));
  for (const c of Object.keys(GLYPHS)) if (!chars.includes(c)) chars.push(c);
  chars.push(...Object.keys(BOX), ...CORNERS, ...SPECIAL);
  const index = new Map(chars.map((c, i) => [c, i]));
  const masks = chars.map(ch =>
    BOX[ch] ? boxGlyph(BOX[ch])
      : CORNERS.includes(ch) ? cornerGlyph(ch)
        : SPECIAL.includes(ch) ? specialGlyph(ch)
          : designGlyph(GLYPHS[ch] || GLYPHS['?']));
  return { chars, index, masks };
}

const blank = () => new Uint8Array(CW * CH);
function hline(m, y, x0, x1) { for (let x = x0; x <= x1; x++) m[y * CW + x] = 1; }
function vline(m, x, y0, y1) { for (let y = y0; y <= y1; y++) m[y * CW + x] = 1; }

function boxGlyph([u, d, l, r]) {
  const m = blank();
  const H = (w, x0, x1) => { if (w === 1) hline(m, CY, x0, x1); if (w === 2) { hline(m, CY - 1, x0, x1); hline(m, CY + 1, x0, x1); } };
  const V = (w, y0, y1) => { if (w === 1) vline(m, CX, y0, y1); if (w === 2) { vline(m, CX - 1, y0, y1); vline(m, CX + 1, y0, y1); } };
  if (l) H(l, 0, CX); if (r) H(r, CX, XM); if (u) V(u, 0, CY); if (d) V(d, CY, YM);
  return m;
}

function cornerGlyph(ch) {
  const m = blank(), a = CX - 1, b = CX + 1, t = CY - 1, s = CY + 1;
  if (ch === '╔') { hline(m, t, a, XM); vline(m, a, t, YM); hline(m, s, b, XM); vline(m, b, s, YM); }
  if (ch === '╗') { hline(m, t, 0, b); vline(m, b, t, YM); hline(m, s, 0, a); vline(m, a, s, YM); }
  if (ch === '╚') { hline(m, s, a, XM); vline(m, a, 0, s); hline(m, t, b, XM); vline(m, b, 0, t); }
  if (ch === '╝') { hline(m, s, 0, b); vline(m, b, 0, s); hline(m, t, 0, a); vline(m, a, 0, t); }
  return m;
}

function specialGlyph(ch) {
  const m = blank();
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    let on = 0;
    if (ch === '░') on = x % 2 === 0 && y % 2 === 0;
    if (ch === '▒') on = (x + y) % 2 === 0;
    if (ch === '▓') on = !(x % 2 === 0 && y % 2 === 0);
    if (ch === '█') on = 1;
    if (ch === '▀') on = y < 8;
    if (ch === '▄') on = y >= 8;
    m[y * CW + x] = on ? 1 : 0;
  }
  if ('►◄'.includes(ch)) for (let y = 4; y <= 11; y++) {
    const len = 7 - (Math.abs(y - 7.5) - 0.5) * 2;
    for (let i = 0; i < len; i++) m[y * CW + (ch === '►' ? 1 + i : 7 - i)] = 1;
  }
  if ('▲▼'.includes(ch)) for (let i = 0; i <= 4; i++) {
    const y = ch === '▲' ? 5 + i : 10 - i;
    hline(m, y, 4 - i, 4 + i);
  }
  return m;
}

const COL_W = [2, 1, 2, 1, 2], ROW_H = [1, 2, 2, 1, 2, 2, 1, 2, 1];

function designGlyph(src) {
  const m = blank(), rows = src.split(' ');
  let y = 2;
  rows.forEach((row, r) => {
    for (let k = 0; k < ROW_H[r]; k++, y++) {
      let x = 0;
      for (let c = 0; c < 5; c++) for (let j = 0; j < COL_W[c]; j++, x++) if (row[c] === '#') m[y * CW + x] = 1;
    }
  });
  return m;
}
