// After POST: the configuration summary, DMI pool, then the boot order,
// which ends where every one of these boxes ended with no OS on it.
import { sleep, waitKey, readLine } from './machine.js';
import { loadCmos, cpuMHz } from './cmos.js';
import * as snd from './sound.js';

const PCI = [
  ['0', ' 7', '1', '5A4D', '7111', '0101', 'IDE Controller', '14'],
  ['0', ' 7', '2', '5A4D', '7112', '0C03', 'Serial bus controller', '11'],
  ['0', '13', '0', '3C1E', '1371', '0401', 'Multimedia device', '10'],
  ['1', ' 0', '0', '4E56', '0029', '0300', 'Display controller', '11'],
];

export async function passwordGate(scr, cmos, y) {
  for (let tries = 0; tries < 3; tries++) {
    const label = 'Enter CURRENT Password: ';
    scr.put(0, y, label.padEnd(60)); scr.goto(label.length, y); scr.cursor = true;
    const typed = await readLine(v => { scr.put(label.length, y, '*'.repeat(v.length).padEnd(8)); scr.goto(label.length + v.length, y); });
    if (typed === cmos.password) { scr.cursor = false; return true; }
  }
  scr.put(0, y + 1, 'SYSTEM HALTED'); scr.cursor = false;
  await waitKey(() => false);
}

export async function bootOS(scr) {
  const cmos = loadCmos(), s = cmos.settings;
  if (cmos.password && s.security === 'System') {
    scr.put(0, 21, ' '.repeat(40));
    await passwordGate(scr, cmos, 21);
  }
  scr.reset();
  await sleep(300);

  const left = [
    ['Main Processor', 'Pentode III'], ['Math Processor', 'Built-In'],
    ['Floppy Drive A:', s.floppyA.replace(', ', ' ')], ['Floppy Drive B:', s.floppyB.replace(', ', ' ')],
    ['MEGABIOS Date', '07/15/99'], ['Processor Clock', `${cpuMHz(s)}MHz`],
  ];
  const right = [
    ['Base Memory Size', '640KB'], ['Ext. Memory Size', '261120KB'],
    ['Display Type', s.video === 'MONO' ? 'MONO' : 'VGA/EGA'],
    ['Serial Port(s)', [s.serial1, s.serial2].filter(p => p !== 'Disabled').map(p => p.slice(0, 3)).join(',') || 'None'],
    ['Parallel Port(s)', s.parallel === 'Disabled' ? 'None' : s.parallel.slice(0, 3)],
    ['External Cache', s.extCache === 'Enabled' ? '512KB, Enabled' : 'Disabled'],
  ];
  scr.center(0, 'MEGABIOS System Configuration (C) 1985-1999, Allied Megabits Inc.', 0x0F);
  scr.box(2, 1, 76, 9, 0x07, true);
  scr.put(40, 1, '╤'); scr.put(40, 9, '╧');
  for (let r = 2; r < 9; r++) scr.put(40, r, '│');
  left.forEach(([k, v], i) => scr.put(4, 3 + i, `${k.padEnd(16)}: ${v}`));
  right.forEach(([k, v], i) => scr.put(42, 3 + i, `${k.padEnd(16)}: ${v}`));
  await sleep(900);

  scr.put(0, 11, 'PCI device listing.....');
  scr.put(0, 12, ' Bus No. Device No. Func No. Vendor/Device Class Device Class          IRQ');
  scr.put(0, 13, ' ' + '─'.repeat(77));
  for (let i = 0; i < PCI.length; i++) {
    await sleep(160);
    const [bus, dev, fn, ven, did, cls, name, irq] = PCI[i];
    scr.put(0, 14 + i, `  ${bus}       ${dev}        ${fn}        ${ven}  ${did}    ${cls}  ${name.padEnd(22)}${irq.padStart(2)}`);
  }
  await sleep(600);

  scr.put(0, 19, 'Verifying DMI Pool Data ');
  for (let i = 0; i < 8; i++) { await sleep(140); scr.put(24 + i, 19, '.'); }
  await sleep(500);

  let y = 20;
  for (const dev of [s.boot1, s.boot2, s.boot3]) {
    if (dev === 'Floppy' && s.floppyA !== 'None') { snd.seek(3, 0.15); await sleep(1400); }
    else if (dev === 'CDROM') {
      scr.put(0, y++, 'Boot from ATAPI CD-ROM : ');
      snd.seek(3); await sleep(1600);
      scr.put(25, y - 1, 'Failure ...');
    } else if (dev === 'HDD-0') {
      snd.seek(5); await sleep(800);
      scr.put(0, y++, 'Missing operating system');
      scr.goto(0, y); scr.cursor = true;
      await waitKey(() => false); // halted, like the real thing
    } else if (dev !== 'Disabled') await sleep(300);
  }
  scr.put(0, y++, 'DISK BOOT FAILURE, INSERT SYSTEM DISK AND PRESS ENTER');
  scr.goto(0, y); scr.cursor = true;
  await waitKey(k => k === 'Enter');
  return 'reboot';
}
