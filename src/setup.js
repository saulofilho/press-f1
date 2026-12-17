// CMOS Setup Utility: the blue screen behind F1 / DEL. A small state
// machine; every key redraws the whole screen.
import { COLS } from './screen.js';
import { machine } from './machine.js';
import { loadCmos, saveCmos, OPTIMIZED, FAILSAFE, cpuMHz, cmosDate } from './cmos.js';
import { DRIVES } from './post.js';

const BG = 0x1F, DIM = 0x17, YEL = 0x1E, SEL = 0x4F, POP = 0x70, DLG = 0x4F;
const TITLE = 'CMOS Setup Utility - Copyright (C) 1984-1999 Allied Megabits';
const EN = ['Disabled', 'Enabled'];
const DEV = ['Floppy', 'LS120', 'HDD-0', 'SCSI', 'CDROM', 'ZIP100', 'LAN', 'Disabled'];
const FLOPPY = ['None', '360K, 5.25 in.', '1.2M, 5.25 in.', '720K, 3.5 in.', '1.44M, 3.5 in.', '2.88M, 3.5 in.'];
const TIMER = ['Disabled', '1 Min', '2 Min', '4 Min', '8 Min', '15 Min', '30 Min', '1 Hour'];
const PORT = ['Disabled', '3F8/IRQ4', '2F8/IRQ3', '3E8/IRQ4', '2E8/IRQ3', 'Auto'];
const RATIOS = Array.from({ length: 11 }, (_, i) => (3 + i * 0.5).toFixed(1) + 'x');
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const O = (label, key, options, help = '') => ({ label, key, options, help });
const I = (label, info) => ({ label, info });
const GAP = { gap: true };
const two = n => String(n).padStart(2, '0');
const temp = c => `${c}°C/${Math.round(c * 9 / 5 + 32)}°F`;
const wob = (base, amp, step) => (base + (Math.random() - 0.5) * amp).toFixed(step);

const PAGES = {
  standard: ['Standard CMOS Features', [
    { label: 'Date (mm:dd:yy)', type: 'date', help: 'Change the day, month, year and century. +/- moves one day.' },
    { label: 'Time (hh:mm:ss)', type: 'time', help: 'Change the internal clock. +/- moves one hour.' },
    GAP,
    ...DRIVES.map(([n, m]) => I(`IDE ${n.replace('Pri', 'Primary').replace('Sec', 'Secondary')}`, () => m)),
    GAP,
    O('Drive A', 'floppyA', FLOPPY, 'Select the type of floppy disk drive installed in your system'),
    O('Drive B', 'floppyB', FLOPPY, 'Select the type of floppy disk drive installed in your system'),
    GAP,
    O('Video', 'video', ['EGA/VGA', 'CGA 40', 'CGA 80', 'MONO'], 'Select the default video device'),
    O('Halt On', 'haltOn', ['All Errors', 'No Errors', 'All, But Keyboard', 'All, But Diskette', 'All, But Disk/Key'], 'Select the situation in which you want the BIOS to stop the POST process and notify you'),
    GAP,
    I('Base Memory', () => '640K'), I('Extended Memory', () => '261120K'), I('Total Memory', () => '262144K'),
  ]],
  advanced: ['Advanced BIOS Features', [
    O('Virus Warning', 'virus', EN, 'Warn before anything writes to the boot sector'),
    O('CPU Internal Cache', 'cache', EN, 'Enable the level 1 cache'),
    O('External Cache', 'extCache', EN, 'Enable the level 2 cache'),
    O('Quick Power On Self Test', 'quickPost', EN, 'Skip the memory count at power on'),
    O('First Boot Device', 'boot1', DEV, 'Select your boot device priority'),
    O('Second Boot Device', 'boot2', DEV, 'Select your boot device priority'),
    O('Third Boot Device', 'boot3', DEV, 'Select your boot device priority'),
    O('Boot Up NumLock Status', 'numlock', ['On', 'Off'], 'Keypad is number keys or arrow keys'),
    O('Boot Up Floppy Seek', 'floppySeek', EN, 'Seek the floppy drive to see if it is 40 or 80 tracks'),
    O('Security Option', 'security', ['Setup', 'System'], 'System: password at every boot. Setup: password only to enter Setup'),
  ]],
  peripherals: ['Integrated Peripherals', [
    O('Onboard FDC Controller', 'fdc', EN),
    O('Onboard Serial Port 1', 'serial1', PORT),
    O('Onboard Serial Port 2', 'serial2', PORT),
    O('Onboard Parallel Port', 'parallel', ['Disabled', '378/IRQ7', '278/IRQ5', '3BC/IRQ7']),
    O('Parallel Port Mode', 'parMode', ['SPP', 'EPP', 'ECP', 'ECP+EPP']),
    O('USB Keyboard Support', 'usbKbd', EN),
    O('Onboard AC97 Audio', 'audio', ['Auto', 'Disabled']),
  ]],
  power: ['Power Management Setup', [
    O('ACPI Function', 'acpi', EN),
    O('Power Management', 'pm', ['User Define', 'Min Saving', 'Max Saving']),
    O('Video Off Method', 'videoOff', ['Blank Screen', 'V/H SYNC+Blank', 'DPMS']),
    O('Suspend Mode', 'suspend', TIMER),
    O('HDD Power Down', 'hddDown', TIMER),
    O('Soft-Off by PWR-BTTN', 'pwrBtn', ['Instant-Off', 'Delay 4 Sec.']),
    O('Wake-Up by LAN', 'wakeLan', EN),
  ]],
  pnp: ['PnP/PCI Configurations', [
    O('PNP OS Installed', 'pnpOs', ['No', 'Yes']),
    O('Reset Configuration Data', 'resetCfg', EN),
    O('Resources Controlled By', 'resources', ['Auto(ESCD)', 'Manual']),
    O('Assign IRQ For VGA', 'irqVga', EN),
    O('Assign IRQ For USB', 'irqUsb', EN),
  ]],
  health: ['PC Health Status', [
    O('CPU Warning Temperature', 'cpuWarn', ['Disabled', '50°C/122°F', '56°C/133°F', '60°C/140°F', '66°C/151°F', '70°C/158°F']),
    O('Shutdown Temperature', 'shutTemp', ['Disabled', '60°C/140°F', '65°C/149°F', '70°C/158°F', '75°C/167°F']),
    GAP,
    I('Current CPU Temperature', (s) => temp(Math.round(24 + cpuMHz(s) / 17 + Math.sin(Date.now() / 4000)))),
    I('Current System Temp', () => temp(31)),
    I('Current CPUFAN Speed', () => `${4650 + Math.round(Math.random() * 6) * 10} RPM`),
    I('Current SYSFAN Speed', () => `${2810 + Math.round(Math.random() * 4) * 10} RPM`),
    I('Vcore', () => wob(1.65, 0.03, 2) + ' V'),
    I('+3.3 V', () => wob(3.31, 0.02, 2) + ' V'),
    I('+5 V', () => wob(4.97, 0.03, 2) + ' V'),
    I('+12 V', () => wob(12.16, 0.06, 2) + ' V'),
    I('-12 V', () => wob(-11.92, 0.06, 2) + ' V'),
    I('-5 V', () => wob(-5.04, 0.03, 2) + ' V'),
    I('VBAT(V)', (s, flat) => (flat ? '2.41' : '3.04') + ' V'),
  ]],
  freq: ['Frequency/Voltage Control', [
    O('CPU Clock Ratio', 'ratio', RATIOS, 'Multiplier on the host clock. Past the rated speed the system may not boot'),
    O('CPU Host Clock', 'fsb', ['66MHz', '100MHz', '133MHz'], 'Front side bus clock'),
    O('Spread Spectrum', 'spread', ['Disabled', '0.25%', '0.5%'], 'Spread the clock to lower EMI'),
    GAP,
    I('Current CPU Speed', s => `${cpuMHz(s)} MHz`),
  ]],
};

const MAIN = [
  ['standard', 'Standard CMOS Features', 'Time, Date, Hard Disk Type...'],
  ['advanced', 'Advanced BIOS Features', 'Boot order, cache and POST options'],
  ['peripherals', 'Integrated Peripherals', 'Onboard ports and controllers'],
  ['power', 'Power Management Setup', 'ACPI and power saving timers'],
  ['pnp', 'PnP/PCI Configurations', 'Plug and Play and PCI resources'],
  ['health', 'PC Health Status', 'Temperatures, fan speed and voltages'],
  ['freq', 'Frequency/Voltage Control', 'CPU clock ratio and host clock'],
  ['failsafe', 'Load Fail-Safe Defaults', 'Load Fail-Safe Defaults'],
  ['optimized', 'Load Optimized Defaults', 'Load Optimized Defaults'],
  ['password', 'Set Supervisor Password', 'Change/Set/Disable Password'],
  ['save', 'Save & Exit Setup', 'Save Data to CMOS'],
  ['quit', 'Exit Without Saving', 'Abandon all Data'],
];

function wrap(text, width) {
  const lines = []; let line = '';
  for (const w of text.split(' ')) {
    if ((line + ' ' + w).trim().length > width) { lines.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) lines.push(line);
  return lines;
}

export function enterSetup(scr, reboot) {
  const g = machine.gen;
  const saved = loadCmos();
  const work = { settings: { ...saved.settings }, offset: saved.offset, password: saved.password };
  const st = { view: 'main', main: 0, page: null, item: 0, popup: null, dialog: null };
  scr.reset();

  const finish = () => { clearInterval(timer); machine.handler = null; scr.cursor = false; };
  const yn = (text, ans, yes) => { st.dialog = { kind: 'yn', text, ans, yes }; };
  const msg = text => { st.dialog = { kind: 'msg', text }; };
  const input = (text, done) => { st.dialog = { kind: 'input', text, value: '', done }; };

  const actions = {
    failsafe: () => yn('Load Fail-Safe Defaults (Y/N)? ', 'N', () => Object.assign(work.settings, FAILSAFE)),
    optimized: () => yn('Load Optimized Defaults (Y/N)? ', 'N', () => Object.assign(work.settings, OPTIMIZED)),
    previous: () => yn('Load Previous Values (Y/N)? ', 'N', () => Object.assign(work.settings, saved.settings)),
    save: () => yn('SAVE to CMOS and EXIT (Y/N)? ', 'Y', () => { saveCmos(work); finish(); reboot(); }),
    quit: () => yn('Quit Without Saving (Y/N)? ', 'N', () => { finish(); reboot(); }),
    password: () => input('Enter Password: ', first => {
      if (!first) {
        if (work.password) { work.password = ''; msg('PASSWORD DISABLED !!!  Press any key to continue...'); }
        return;
      }
      input('Confirm Password: ', second => {
        if (second === first) work.password = first;
        else msg('Passwords do not match !!!  Press any key...');
      });
    }),
  };

  // A set password guards the door, three tries.
  let tries = 0;
  const gate = () => input('Enter Password: ', v => {
    if (v === saved.password) return;
    if (++tries >= 3) {
      finish(); scr.reset();
      scr.put(0, 0, 'SYSTEM HALTED  (pull the battery to clear the password)');
      machine.handler = () => true;
      return;
    }
    gate();
  }) || (st.dialog.gate = true);
  if (saved.password) gate();

  const items = () => PAGES[st.page][1];
  const selectable = it => it.key || it.type;
  const moveItem = d => {
    const list = items();
    let i = st.item;
    do { i = (i + d + list.length) % list.length; } while (!selectable(list[i]));
    st.item = i;
  };
  const change = (it, d) => {
    if (it.type === 'date') work.offset += d * 86400000;
    else if (it.type === 'time') work.offset += d * 3600000;
    else {
      const i = it.options.indexOf(work.settings[it.key]);
      work.settings[it.key] = it.options[(i + d + it.options.length) % it.options.length];
    }
  };

  function key(k) {
    const d = st.dialog;
    if (d) {
      if (d.kind === 'msg') { st.dialog = null; return; }
      if (d.kind === 'yn') {
        if (k === 'y' || k === 'Y') d.ans = 'Y';
        else if (k === 'n' || k === 'N') d.ans = 'N';
        else if (k === 'Escape') st.dialog = null;
        else if (k === 'Enter') { st.dialog = null; if (d.ans === 'Y') d.yes(); }
        return;
      }
      if (d.kind === 'input') {
        if (k === 'Enter') { st.dialog = null; d.done(d.value); }
        else if (k === 'Escape' && !d.gate) st.dialog = null;
        else if (k === 'Backspace') d.value = d.value.slice(0, -1);
        else if (k.length === 1 && k > ' ' && d.value.length < 8) d.value += k;
        return;
      }
    }
    if (k === 'F10') return actions.save();
    if (k === 'F5') return actions.previous();
    if (k === 'F6') return actions.failsafe();
    if (k === 'F7') return actions.optimized();

    if (st.popup) {
      const p = st.popup, n = p.item.options.length;
      if (k === 'ArrowUp') p.i = (p.i + n - 1) % n;
      if (k === 'ArrowDown') p.i = (p.i + 1) % n;
      if (k === 'Enter') { work.settings[p.item.key] = p.item.options[p.i]; st.popup = null; }
      if (k === 'Escape') st.popup = null;
      return;
    }

    if (st.view === 'main') {
      const col = st.main < 6 ? 0 : 6, row = st.main % 6;
      if (k === 'ArrowUp') st.main = col + (row + 5) % 6;
      if (k === 'ArrowDown') st.main = col + (row + 1) % 6;
      if (k === 'ArrowLeft' || k === 'ArrowRight') st.main = (st.main + 6) % 12;
      if (k === 'Escape') actions.quit();
      if (k === 'Enter') {
        const id = MAIN[st.main][0];
        if (PAGES[id]) { st.view = 'page'; st.page = id; st.item = -1; moveItem(1); }
        else actions[id]();
      }
      return;
    }

    const it = items()[st.item];
    if (k === 'ArrowUp') moveItem(-1);
    if (k === 'ArrowDown') moveItem(1);
    if (k === 'Escape') st.view = 'main';
    if (k === '+' || k === 'PageUp' || k === 'ArrowRight') change(it, 1);
    if (k === '-' || k === 'PageDown' || k === 'ArrowLeft') change(it, -1);
    if (k === 'Enter' && it.options) st.popup = { item: it, i: Math.max(0, it.options.indexOf(work.settings[it.key])) };
  }

  function drawMain() {
    scr.box(0, 1, COLS, 15, BG, true);
    scr.put(40, 1, '╤', BG); scr.put(40, 15, '╧', BG);
    for (let r = 2; r < 15; r++) scr.put(40, r, '│', BG);
    MAIN.forEach(([, label], i) => {
      const x = i < 6 ? 2 : 42, y = 3 + (i % 6) * 2;
      scr.put(x, y, '►', YEL);
      scr.put(x + 2, y, ` ${label}`.padEnd(34), i === st.main ? SEL : YEL);
    });
    scr.box(0, 16, COLS, 4, BG, true);
    scr.put(2, 17, 'Esc : Quit', BG); scr.put(42, 17, '↑ ↓ → ←   : Select Item', BG);
    scr.put(2, 18, 'F10 : Save & Exit Setup', BG);
    scr.box(0, 20, COLS, 3, BG, true);
    scr.center(21, MAIN[st.main][2], BG);
  }

  function value(it) {
    const s = work.settings;
    if (it.type === 'date') {
      const d = cmosDate(work);
      return `${DAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()} ${d.getUTCFullYear()}`;
    }
    if (it.type === 'time') {
      const d = cmosDate(work);
      return `${two(d.getUTCHours())} : ${two(d.getUTCMinutes())} : ${two(d.getUTCSeconds())}`;
    }
    if (it.info) return it.info(s, !saved.valid);
    return `[${s[it.key]}]`;
  }

  function drawPage() {
    const [title, list] = PAGES[st.page];
    scr.center(1, title, BG);
    scr.box(0, 2, COLS, 21, BG);
    scr.put(55, 2, '┬', BG); scr.put(55, 22, '┴', BG);
    for (let r = 3; r < 22; r++) scr.put(55, r, '│', BG);
    scr.put(55, 4, '├' + '─'.repeat(23) + '┤', BG);
    scr.center(3, 'Item Help', BG, 56, 23);
    scr.put(57, 5, 'Menu Level   ►', BG);
    let y = 3;
    list.forEach((it, i) => {
      if (it.gap) { y++; return; }
      const on = i === st.item;
      scr.put(2, y, it.label, selectable(it) ? BG : DIM);
      scr.put(28, y, value(it), on ? SEL : it.info ? DIM : YEL);
      y++;
    });
    const it = list[st.item];
    wrap(it?.help || '', 21).slice(0, 14).forEach((l, i) => scr.put(57, 7 + i, l, BG));
    scr.put(0, 23, ' ↑↓:Move  Enter:Select  +/-/PU/PD:Value  F10:Save  ESC:Exit', BG);
    scr.put(0, 24, ' F5:Previous Values     F6:Fail-Safe Defaults     F7:Optimized Defaults', BG);
  }

  function drawPopup() {
    const p = st.popup, w = Math.max(p.item.label.length + 4, ...p.item.options.map(o => o.length + 6));
    const h = p.item.options.length + 2, x = Math.floor((COLS - w) / 2), y = Math.max(2, Math.floor((25 - h) / 2));
    scr.fill(x, y, w, h, ' ', POP);
    scr.box(x, y, w, h, POP, true);
    scr.center(y, ` ${p.item.label} `, POP, x, w);
    p.item.options.forEach((o, i) => scr.put(x + 2, y + 1 + i, ` ${o} `.padEnd(w - 4), i === p.i ? SEL : POP));
  }

  function drawDialog() {
    const d = st.dialog;
    const line = d.kind === 'yn' ? d.text + d.ans : d.kind === 'input' ? d.text + '*'.repeat(d.value.length) : d.text;
    const w = Math.max(line.length + 6, 40), x = Math.floor((COLS - w) / 2), y = 10;
    scr.fill(x, y, w, 3, ' ', DLG);
    scr.box(x, y, w, 3, DLG, true);
    scr.put(x + 3, y + 1, line, 0x4E);
    if (d.kind !== 'msg') { scr.goto(x + 3 + line.length - (d.kind === 'yn' ? 1 : 0), y + 1); scr.cursor = true; }
  }

  function draw() {
    scr.clear(BG);
    scr.cursor = false;
    scr.center(0, TITLE, BG);
    if (st.view === 'main') drawMain(); else drawPage();
    if (st.popup) drawPopup();
    if (st.dialog) drawDialog();
  }

  const timer = setInterval(() => { if (g !== machine.gen) clearInterval(timer); else if (machine.handler === handler) draw(); }, 500);
  const handler = k => {
    if (g !== machine.gen) return false;
    key(k);
    if (g === machine.gen && machine.handler === handler) draw();
    return true;
  };
  machine.handler = handler;
  draw();
}
