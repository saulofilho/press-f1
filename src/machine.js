// Run control. Every power cycle or reset bumps `gen`; a script from an
// older generation throws ABORT at its next sleep and quietly dies.
export const ABORT = Symbol('abort');
export const machine = { gen: 0, handler: null };

export function sleep(ms) {
  const g = machine.gen;
  return new Promise((res, rej) => setTimeout(() => (g === machine.gen ? res() : rej(ABORT)), ms));
}

// Resolve with the first key `accept` takes. Never resolves after a reset.
export function waitKey(accept = () => true) {
  const g = machine.gen;
  return new Promise(res => {
    machine.handler = k => {
      if (g !== machine.gen || !accept(k)) return false;
      machine.handler = null; res(k); return true;
    };
  });
}

// Typed line (passwords); onChange gets the text after every key.
export function readLine(onChange, max = 8) {
  const g = machine.gen;
  return new Promise(res => {
    let s = '';
    machine.handler = k => {
      if (g !== machine.gen) return false;
      if (k === 'Enter') { machine.handler = null; res(s); return true; }
      if (k === 'Backspace') s = s.slice(0, -1);
      else if (k.length === 1 && k > ' ' && s.length < max) s += k;
      else return false;
      onChange(s); return true;
    };
  });
}
