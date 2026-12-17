// The two power-on bitmaps, our own marks (not the real vendor's): a
// striped red half-sun with a serif wordmark, and a green "low watt" badge.
// Drawn in square-pixel space, squashed to the 720x400 mode's tall pixels,
// then thresholded to one flat colour so they read as BIOS bitmaps.
const SQUASH = 0.74;

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function crisp(c, [r, g, b], cutoff = 110) {
  const x = c.getContext('2d'), im = x.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > cutoff) { d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; } else d[i + 3] = 0;
  }
  x.putImageData(im, 0, 0);
  return c;
}

function layer(w, h, draw) {
  const c = cv(w, h), x = c.getContext('2d');
  x.setTransform(1, 0, 0, SQUASH, 0, 0);
  draw(x);
  return c;
}

export function makeLogo() {
  const w = 262, h = 60;
  const sun = layer(w, h, x => {
    x.save();
    x.beginPath(); x.arc(34, 68, 32, Math.PI, 2 * Math.PI); x.closePath(); x.clip();
    for (let y = 36; y < 69; y += 6.5) x.fillRect(0, y, 70, 4);
    x.restore();
    x.fillRect(0, 73, 68, 5);
  });
  const word = layer(w, h, x => {
    x.font = '33px Georgia, "Times New Roman", serif';
    x.fillText('Allied', 78, 34);
    x.fillText('Megabits', 78, 72);
    const mw = x.measureText('Megabits').width;
    x.font = '13px Georgia, serif';
    x.fillText('®', 80 + mw, 56);
  });
  const out = cv(w, h), o = out.getContext('2d');
  o.drawImage(crisp(sun, [0xd8, 0x22, 0x22]), 0, 0);
  o.drawImage(crisp(word, [255, 255, 255]), 0, 0);
  return out;
}

export function makeBadge() {
  const w = 196, h = 64;
  const c = layer(w, h, x => {
    x.lineWidth = 2.6;
    x.beginPath(); x.ellipse(96, 60, 84, 46, 0, Math.PI * 1.06, Math.PI * 1.94); x.stroke();
    // crescent moon at the end of the arc
    x.beginPath(); x.arc(168, 22, 13, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'destination-out';
    x.beginPath(); x.arc(174, 16, 11, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'source-over';
    x.font = 'italic 31px "Snell Roundhand", "Brush Script MT", "Segoe Script", cursive';
    x.fillText('low watt', 34, 58);
    x.font = 'bold 13px Helvetica, Arial, sans-serif';
    x.fillText('STANDBY POWER SAVER', 22, 82);
  });
  return crisp(c, [0xc8, 0xe0, 0x48]);
}
