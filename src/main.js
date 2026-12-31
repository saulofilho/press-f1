import { Screen } from './screen.js';
import { machine, ABORT } from './machine.js';
import { post } from './post.js';
import { bootOS } from './boot.js';
import { enterSetup } from './setup.js';
import { pullBattery } from './cmos.js';
import * as snd from './sound.js';

const $ = id => document.getElementById(id);
const scr = new Screen($('crt'));
let powered = false;
window.pc = { scr, machine, press: k => machine.handler?.(k) }; // test hook

(function frame(t) { scr.render(t); requestAnimationFrame(frame); })(0);

async function run(warm) {
  machine.gen++; machine.handler = null;
  scr.reset(); scr.off = false;
  try {
    const next = await post(scr, warm);
    if (next === 'setup') return enterSetup(scr, () => run(true));
    if (await bootOS(scr) === 'reboot') run(true);
  } catch (e) { if (e !== ABORT) console.error(e); }
}

function power(on) {
  powered = on;
  document.body.classList.toggle('powered', on);
  $('b-power').classList.toggle('on', on);
  if (on) { snd.init(); snd.fan(true); run(false); return; }
  machine.gen++; machine.handler = null;
  scr.reset(); scr.off = true; scr.dirty = true;
  snd.fan(false);
}

function press(k) { if (powered) machine.handler?.(k); }

const OURS = new Set(['F1', 'F2', 'F5', 'F6', 'F7', 'F10', 'Escape', 'Enter', 'Delete', 'Backspace',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown']);
addEventListener('keydown', e => {
  if (!powered) return;
  if (e.ctrlKey && e.altKey && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); run(true); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const took = machine.handler?.(e.key);
  if (took || OURS.has(e.key)) e.preventDefault();
});

$('power-on').onclick = () => power(true);
$('b-power').onclick = () => power(!powered);
$('b-reset').onclick = () => { if (powered) run(true); };
$('b-battery').onclick = () => {
  pullBattery();
  flash('Battery out and back in. CMOS cleared.');
  if (powered) { power(false); setTimeout(() => power(true), 900); }
};
$('b-sound').onclick = e => { snd.setEnabled(!snd.isEnabled()); e.currentTarget.classList.toggle('on', snd.isEnabled()); };
$('b-crt').onclick = e => { document.body.classList.toggle('flat'); e.currentTarget.classList.toggle('on'); };
$('b-shirt').onclick = shirt;
for (const b of document.querySelectorAll('#keys button')) {
  b.onclick = () => press(b.dataset.key);
}

function flash(text) {
  const n = $('note');
  n.textContent = text; n.classList.add('hot');
  setTimeout(() => { n.textContent = n.dataset.text; n.classList.remove('hot'); }, 2600);
}

// The screen as a print file: 3x wide, 4x tall (close to 4:3), black made
// transparent so the ink sits straight on a black shirt.
function shirt() {
  const out = document.createElement('canvas');
  out.width = scr.canvas.width * 3; out.height = scr.canvas.height * 4;
  const x = out.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.drawImage(scr.canvas, 0, 0, out.width, out.height);
  const im = x.getImageData(0, 0, out.width, out.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] === 0) d[i + 3] = 0;
  x.putImageData(im, 0, 0);
  const a = document.createElement('a');
  a.download = 'press-f1-shirt.png';
  a.href = out.toDataURL('image/png');
  a.click();
  flash('Print file saved: 2160 x 1600, transparent black.');
}

function fit() {
  // clientWidth: on a phone innerWidth grows with whatever sticks out of the page
  const across = document.documentElement.clientWidth, frame = across <= 600 ? 48 : 72;
  const w = Math.min(across - frame, 1120, (innerHeight - 170) * 4 / 3);
  const h = w * 0.75;
  document.documentElement.style.setProperty('--w', `${Math.max(w, 240)}px`);
  document.documentElement.style.setProperty('--h', `${Math.max(h, 180)}px`);
  document.documentElement.style.setProperty('--line', `${Math.max(h, 180) / 400}px`);
}
addEventListener('resize', fit); fit();
$('note').dataset.text = $('note').textContent;

if (new URLSearchParams(location.search).get('power') === 'on') {
  power(true);
  // Browsers hold audio until a gesture: start it on the first click or key.
  const wake = () => { snd.init(); if (powered) snd.fan(true); };
  addEventListener('pointerdown', wake, { once: true });
  addEventListener('keydown', wake, { once: true });
}
