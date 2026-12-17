// The CMOS: settings, clock offset and password, kept in localStorage with
// a checksum. No entry (or a bad sum) is a flat battery.
const KEY = 'pressf1.cmos.v1';

export const OPTIMIZED = {
  floppyA: '1.44M, 3.5 in.', floppyB: 'None', video: 'EGA/VGA', haltOn: 'All, But Keyboard',
  virus: 'Disabled', cache: 'Enabled', extCache: 'Enabled', quickPost: 'Disabled',
  boot1: 'Floppy', boot2: 'CDROM', boot3: 'HDD-0', numlock: 'On', floppySeek: 'Enabled', security: 'Setup',
  fdc: 'Enabled', serial1: '3F8/IRQ4', serial2: '2F8/IRQ3', parallel: '378/IRQ7', parMode: 'ECP+EPP',
  usbKbd: 'Disabled', audio: 'Auto',
  acpi: 'Enabled', pm: 'User Define', videoOff: 'DPMS', suspend: 'Disabled', hddDown: 'Disabled',
  pwrBtn: 'Instant-Off', wakeLan: 'Disabled',
  pnpOs: 'No', resetCfg: 'Disabled', resources: 'Auto(ESCD)', irqVga: 'Enabled', irqUsb: 'Enabled',
  cpuWarn: '70°C/158°F', shutTemp: 'Disabled',
  ratio: '5.0x', fsb: '100MHz', spread: 'Disabled',
};
export const FAILSAFE = { ...OPTIMIZED, cache: 'Disabled', extCache: 'Disabled', acpi: 'Disabled', pm: 'Min Saving', parMode: 'SPP' };

export const EPOCH = Date.UTC(1999, 0, 1, 0, 0, 0);

function sum(o) {
  let s = 0;
  for (const c of JSON.stringify(o)) s = (s + c.charCodeAt(0)) & 0xffff;
  return s;
}

export function loadCmos() {
  try {
    const j = JSON.parse(localStorage.getItem(KEY));
    if (j && j.sum === sum(j.settings)) {
      return { valid: true, settings: { ...OPTIMIZED, ...j.settings }, offset: j.offset, password: j.password || '' };
    }
  } catch { /* corrupt: same as empty */ }
  return { valid: false, settings: { ...OPTIMIZED }, offset: EPOCH - Date.now(), password: '' };
}

export function saveCmos(c) {
  localStorage.setItem(KEY, JSON.stringify({ settings: c.settings, offset: c.offset, password: c.password, sum: sum(c.settings) }));
}

export function pullBattery() { localStorage.removeItem(KEY); }

export const cmosDate = c => new Date(Date.now() + c.offset);
export const cpuMHz = s => Math.round(parseFloat(s.ratio) * parseInt(s.fsb, 10));
export const STABLE_MHZ = 650;
