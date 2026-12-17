# PRESS F1

![The power-on screen: CMOS Checksum Bad, Press F1 to Run SETUP](media/card.png)

**Live:** https://saulofilho.github.io/press-f1/

An ode to the power-on self test of a summer 1999 PC: the memory count, the
drives answering one by one, `CMOS Checksum Bad`, and the blue Setup behind F1.

Open `index.html` through any static server and press the power button.

```bash
python3 -m http.server 9103 --directory press-f1
```

## What it does

- **POST**: logo bitmaps, NVRAM check, memory count to 262144KB, the beep,
  drive auto-detection with seek sounds, BIOS ID string on the last line.
- **CMOS lives in localStorage** with a checksum. A first visit, or *Pull
  battery*, gives `CMOS Checksum Bad` / `CMOS Date/Time Not Set` and the
  F1 / F2 prompt. F2 loads defaults and boots; F1 or DEL opens Setup.
- **Setup**: Standard CMOS Features (ticking clock, +/- to change date and
  time), Advanced BIOS Features (boot order, Quick POST, security), Integrated
  Peripherals, Power Management, PnP/PCI, PC Health Status (live temperatures,
  fan and voltages), Frequency/Voltage Control, both default sets, a supervisor
  password, Save & Exit, Exit Without Saving.
- **Overclocking** past 650 MHz puts the next boot in safe mode.
- **Forgot the password?** Three wrong tries halts the system. Pull the battery.
- **Boot** shows the configuration summary, the PCI listing, the DMI pool,
  then walks the boot order to `Missing operating system`. Ctrl+Alt+Del or
  *Reset* restarts.
- **Print the shirt** saves the current screen as a 2160 × 1600 PNG with the
  black made transparent, ready for a black tee.

## Keys

F1, F2, DEL, arrows, Enter, Esc, +/-, PgUp/PgDn, F5/F6/F7, F10, Y/N.
The blue keypad under the screen sends the same keys (laptops and phones).

## Made of

Vanilla ES modules and one canvas: an 80×25 text mode at 720×400, shown at
4:3. The font is our own 5×7 design scaled to a 9×16 cell (`src/glyphs.js`);
box lines are drawn per pixel so they join. Logos are our own marks, not any
real vendor's; every name on screen is made up. Sound is synthesized with Web
Audio.
