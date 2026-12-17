// PC speaker beep, drive seeks, spin-up and fan hum. All synthesized.
let ac = null, master = null, fanNode = null, enabled = true;

export function init() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = enabled ? 1 : 0;
    master.connect(ac.destination);
  }
  ac.resume();
}

export function setEnabled(v) { enabled = v; if (master) master.gain.value = v ? 1 : 0; }
export const isEnabled = () => enabled;

export function beep(freq = 900, dur = 0.16) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = 'square'; o.frequency.value = freq; g.gain.value = 0.045;
  o.connect(g).connect(master); o.start(t); o.stop(t + dur);
}

function noise(sec) {
  const b = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

export function seek(n = 4, gap = 0.07) {
  if (!ac) return;
  let t = ac.currentTime;
  for (let i = 0; i < n; i++) {
    t += gap * (0.5 + Math.random());
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise(0.03);
    f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 1800; f.Q.value = 2.5;
    g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 0.03);
  }
}

export function spinUp() {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = 'sine';
  o.frequency.setValueAtTime(30, t); o.frequency.exponentialRampToValueAtTime(120, t + 2.2);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.035, t + 0.6); g.gain.linearRampToValueAtTime(0, t + 3.4);
  o.connect(g).connect(master); o.start(t); o.stop(t + 3.5);
}

export function fan(on) {
  if (!ac) return;
  const t = ac.currentTime;
  if (on && !fanNode) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise(2); s.loop = true;
    f.type = 'lowpass'; f.frequency.value = 420;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 1.5);
    s.connect(f).connect(g).connect(master); s.start();
    fanNode = { s, g };
  } else if (!on && fanNode) {
    fanNode.g.gain.cancelScheduledValues(t);
    fanNode.g.gain.setValueAtTime(fanNode.g.gain.value, t);
    fanNode.g.gain.linearRampToValueAtTime(0, t + 1.2);
    fanNode.s.stop(t + 1.3);
    fanNode = null;
  }
}
