// The power-on self test screen. Returns 'setup' or 'boot'.
import { W, ROWS } from './screen.js';
import { sleep, waitKey, machine } from './machine.js';
import { loadCmos, saveCmos, cpuMHz, OPTIMIZED, STABLE_MHZ } from './cmos.js';
import { makeLogo, makeBadge } from './art.js';
import * as snd from './sound.js';

export const BIOS_ID = '51-0715-001169-00101111-071599-PENTODE3-F';
export const DRIVES = [
  ['Pri Master', 'MBT-DTLA-307030', 1500, 6],
  ['Pri Slave', 'None', 2300, 1],
  ['Sec Master', 'ATAPI CD-ROM 52X', 800, 3],
  ['Sec Slave', 'Spectral CD-RW 4X4X32', 900, 3],
];
const TOTAL_KB = 262144;

let art = null;

export async function post(scr, warm) {
  const cmos = loadCmos(), s = cmos.settings;
  art ??= { logo: makeLogo(), badge: makeBadge() };
  let wantSetup = false;

  await sleep(warm ? 250 : 1100);
  if (!warm) snd.spinUp();
  scr.gfx.push({ img: art.logo, x: 2, y: 2 }, { img: art.badge, x: W - art.badge.width - 24, y: 8 });
  scr.put(0, 4, 'MEGABIOS (C)1999 Allied Megabits, Inc.');
  scr.put(0, 5, 'BIOS Release 07/15/99   S');
  scr.put(0, ROWS - 1, BIOS_ID);
  scr.put(0, ROWS - 3, 'Hit DEL if you want to run SETUP');
  machine.handler = k => {
    if (k !== 'Delete') return false;
    wantSetup = true;
    scr.put(0, ROWS - 3, 'Entering SETUP ...              ');
    return true;
  };
  await sleep(300);

  let mhz = cpuMHz(s);
  const unstable = mhz > STABLE_MHZ;
  if (unstable) {
    s.ratio = OPTIMIZED.ratio; s.fsb = OPTIMIZED.fsb; mhz = cpuMHz(s);
    if (cmos.valid) saveCmos(cmos);
  }
  scr.put(0, 7, `Pentode® III Processor  ${mhz} MHz`);
  await sleep(400);

  scr.put(0, 9, 'Checking NVRAM..');
  await sleep(500);
  if (!warm && s.quickPost !== 'Enabled') {
    for (let kb = 0; kb < TOTAL_KB; kb += 2048) { scr.put(0, 10, `${kb}KB`); await sleep(14); }
  }
  scr.put(0, 10, `${TOTAL_KB}KB OK`);
  snd.beep();
  await sleep(500);

  for (let i = 0; i < DRIVES.length; i++) {
    const [name, model, ms, seeks] = DRIVES[i];
    scr.put(0, 12 + i, `Auto-Detecting ${name}...`);
    snd.seek(seeks);
    await sleep(warm ? ms / 3 : ms);
    scr.put(29, 12 + i, model);
  }
  await sleep(400);

  const notes = [];
  if (unstable) notes.push('Warning! Now system is in safe mode.', 'Please re-setting CPU frequency in the CMOS setup.');
  if (!cmos.valid) notes.push('CMOS Checksum Bad', 'CMOS Date/Time Not Set');
  if (notes.length) {
    scr.put(0, ROWS - 3, ' '.repeat(40));
    let y = 17;
    for (const n of notes) scr.put(0, y++, n);
    scr.put(0, y++, 'Press F1 to Run SETUP');
    scr.put(0, y++, 'Press F2 to Load Default Values and Continue');
    snd.beep(900, 0.4);
    if (wantSetup) return 'setup';
    const k = await waitKey(k => k === 'F1' || k === 'F2');
    if (k === 'F1') return 'setup';
    if (!cmos.valid) saveCmos(cmos);
    return 'boot';
  }
  if (!wantSetup) await sleep(1200);
  return wantSetup ? 'setup' : 'boot';
}
