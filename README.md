# PRESS F1

![The power-on screen: CMOS Checksum Bad, Press F1 to Run SETUP](media/card.png)

**Live:** https://saulofilho.github.io/press-f1/

An ode to the power-on self test of a summer 1999 PC. The memory count, the
drives answering one by one, the single beep, `CMOS Checksum Bad`, and the
blue Setup screen behind F1. Everyone who owned a beige tower knows this
screen by heart; some of us wear it on a T-shirt. This is that shirt, turned
back into a machine you can switch on.

It runs in the browser, needs nothing installed, and keeps its CMOS between
visits, so the PC remembers your settings until you pull the battery.

---

## Contents

- [Power on](#power-on)
- [The Setup utility](#the-setup-utility)
- [Booting](#booting)
- [Little stories hidden in it](#little-stories-hidden-in-it)
- [Print the shirt](#print-the-shirt)
- [Keys](#keys)
- [Install it](#install-it)
- [Run it locally](#run-it-locally)
- [How it is made](#how-it-is-made)
- [Files](#files)
- [Names and marks](#names-and-marks)

---

## Power on

Press the round **POWER** button. The fan comes up, the drive spins, and the
POST begins:

![The POST running from a cold start](media/post.gif)

1. The firmware logo and the low-power badge appear on the top lines.
2. `MEGABIOS (C)1999 Allied Megabits, Inc.` and the BIOS release date.
3. The processor line, `Pentode® III Processor 500 MHz`. The speed comes from
   the clock ratio and host clock you set in Setup.
4. `Checking NVRAM..` and the memory count, ticking up to `262144KB OK`
   (skipped when *Quick Power On Self Test* is on, or after a warm reset).
5. The beep.
6. Auto-detection of the four IDE positions, each with its own seek sound and
   its own wait. The empty Primary Slave takes the longest, as it always did.
7. The BIOS ID string on the bottom line.

On a first visit the CMOS is empty, so the screen ends like the shirt:

![CMOS Checksum Bad, CMOS Date/Time Not Set, Press F1 or F2](media/post.png)

- **F1** opens Setup.
- **F2** loads the default values, writes them to CMOS and boots.
- **DEL**, any time during the POST, opens Setup once the tests finish.

Once the CMOS holds a valid checksum, the next power-on goes straight through
with only `Hit DEL if you want to run SETUP` at the bottom.

## The Setup utility

The blue screen. Two columns of menus, a red bar for the selection, the key
help underneath and a one-line description at the bottom.

![CMOS Setup Utility main menu](media/setup.png)

### Standard CMOS Features

The clock ticks live. With the date or time selected, `+`/`-` (or PgUp/PgDn)
move it a day or an hour. The four drives found by the POST are listed, along
with the floppy drives, the video type, *Halt On* and the memory totals.

![Standard CMOS Features with the clock and drives](media/standard.png)

**Enter** on any option opens the classic pop-up list:

![Drive A pop-up list](media/drive-popup.png)

### Advanced BIOS Features

Virus warning, the caches, Quick POST, NumLock, floppy seek, the security
option, and the three-device **boot order**, which the boot really follows.

![Advanced BIOS Features](media/advanced.png)

### PC Health Status

Temperatures, fan speeds and rail voltages that drift a little every half
second. The CPU temperature climbs with the clock you choose. VBAT reads lower
when the battery has gone flat.

![PC Health Status with live readings](media/health.png)

### Frequency/Voltage Control

Clock ratio from 3.0x to 8.0x and a 66, 100 or 133 MHz host clock. The current
speed is shown underneath. Push it too far and see [what happens](#little-stories-hidden-in-it).

![Frequency/Voltage Control at 700 MHz](media/frequency.png)

### The other pages

*Integrated Peripherals* (serial, parallel, USB keyboard, audio),
*Power Management Setup* (ACPI, suspend timers, power button) and
*PnP/PCI Configurations* (ESCD, IRQ assignment) are all there and all
editable; the serial and parallel ports you set show up again in the boot
summary.

### Passwords, defaults, save and quit

![Set Supervisor Password](media/password.png)

| Item | What it does |
| --- | --- |
| Load Fail-Safe Defaults | Caches off, ACPI off, SPP port, the slow and safe set |
| Load Optimized Defaults | The normal set |
| Set Supervisor Password | Type, confirm. Enter on an empty password disables it |
| Save & Exit Setup | Writes the CMOS and restarts |
| Exit Without Saving | Throws the changes away and restarts |

![SAVE to CMOS and EXIT (Y/N)? Y](media/save.png)
![Load Optimized Defaults (Y/N)? N](media/defaults.png)
![Quit Without Saving (Y/N)? Y](media/quit.png)

Each question works the old way: type **Y** or **N** to change the answer,
**Enter** to accept it, **Esc** to back out. **F10** saves from anywhere,
**F5** brings back the previous values, **F6** and **F7** load the two default
sets.

## Booting

After the POST the screen clears for the system summary: processor, memory,
floppy drives, display, ports, cache. Then the PCI device listing,
`Verifying DMI Pool Data ........` and the boot order, device by device.

![Boot: configuration summary, PCI listing and the end of the road](media/boot.gif)

There is no operating system on drive 0, so it ends where so many of these
machines ended:

![Missing operating system](media/boot.png)

- With the hard disk in the boot order: `Missing operating system`, then the
  machine waits forever, like the real one.
- With the hard disk taken out of the boot order:
  `DISK BOOT FAILURE, INSERT SYSTEM DISK AND PRESS ENTER`. Enter restarts.

**Ctrl+Alt+Del** or the **Reset** button restarts at any time.

## Little stories hidden in it

- **Overclocking.** Set the CPU past 650 MHz and save. The next POST comes
  back at 500 MHz with
  `Warning! Now system is in safe mode.` /
  `Please re-setting CPU frequency in the CMOS setup.`
- **The forgotten password.** With a supervisor password set, Setup asks for
  it at the door. Set *Security Option* to *System* and it asks at every boot.
  Three wrong tries and the system halts. The fix is the one everybody learned:
  **Pull battery**.
- **The flat battery.** *Pull battery* empties the CMOS: settings, clock and
  password. The clock goes back to Friday, January 1, 1999, and the shirt
  screen returns.
- **Quit without saving** when the CMOS is empty, and the checksum is still
  bad on the next boot.

## Print the shirt

**Print the shirt** saves whatever is on screen as a 2160 × 1600 PNG. Each
text-mode pixel becomes a 3 × 4 block (close to the 4:3 of the monitor) and
the black is made transparent, so the file goes straight onto a black tee.

## Keys

| Key | POST | Setup |
| --- | --- | --- |
| F1 | Run Setup | |
| F2 | Load defaults and continue | |
| DEL | Enter Setup after the tests | |
| Arrows | | Move between menus and items |
| Enter | Accept at the disk failure prompt | Open a page, a list, or accept |
| Esc | | Back, or Exit Without Saving from the main menu |
| + / - / PgUp / PgDn | | Change the selected value |
| F5 / F6 / F7 | | Previous values / Fail-Safe / Optimized |
| F10 | | Save & Exit |
| Y / N | | Answer the question in the dialog |
| Ctrl+Alt+Del | Restart | Restart |

On a laptop without function keys, or on a phone, the blue keypad under the
screen sends the same keys. On a Mac you may need **fn** with F1, F2 and F10.

The front panel under the screen: **Power**, **Reset**, **Pull battery**,
**Sound** (fan, drive and speaker on or off), **CRT** (scan lines and glow on
or off) and **Print the shirt**. A switch that is on shows in yellow. With the
keyboard: **Alt+P**, **Alt+R**, **Alt+B**, **Alt+S**, **Alt+C** and **Alt+T**
(Option on a Mac).

## Install it

PRESS F1 is an app: install it from the browser menu ("Install", or "Add to Home Screen" on a phone) and it opens in its own window, also without internet. `sw.js` lists the files it keeps; it is generated, and needs a rebuild when a file is added, renamed or removed.

## Run it locally

Any static server will do:

```bash
python3 -m http.server 9103 --directory press-f1
```

Then open http://localhost:9103. Add `?power=on` to the address to skip the
power button (the sound starts on your first click).

## How it is made

- **One canvas, one text mode.** An 80 × 25 character buffer with an attribute
  byte per cell (16 foreground and 16 background colours), drawn at 720 × 400
  and shown stretched to 4:3, with nearest-neighbour scaling so the pixels
  stay square-edged.
- **Our own font.** Each letter is a 5 × 7 design (`src/glyphs.js`) scaled to
  the 9 × 16 cell with uneven column and row widths, so stems come out two
  pixels thick and bars one, the way VGA text looks. Box lines, shades and
  triangles are drawn pixel by pixel so frames join cell to cell.
- **Logos as bitmaps.** The logo and badge are drawn with vector paths,
  squashed for the tall pixels of the 720 × 400 mode, then thresholded to one
  flat colour so they read like firmware bitmaps.
- **A CMOS with a checksum.** Settings, clock offset and password live in
  `localStorage` under `pressf1.cmos.v1` with a simple sum over the settings.
  No entry, or a wrong sum, is a flat battery.
- **Scripts that can be pulled out mid-run.** The POST and boot are async
  scripts. Every power cycle bumps a generation number; an older script dies
  quietly at its next pause, so Reset works at any moment.
- **Setup is a small state machine.** Every key redraws the whole screen, and
  a half-second timer keeps the clock and the health readings moving.
- **Sound is synthesized** with Web Audio: a square-wave PC speaker, filtered
  noise clicks for the drive heads, a low sine for the spindle and looped
  noise for the fan.
- **The front panel and keypad** under the screen are drawn in text-mode
  cells by [Cellframe](https://github.com/saulofilho/cellframe), our own TUI
  kit, in its PRESS F1 theme (the same EGA attributes as Setup). It is copied
  into `vendor/cellframe/`; the buttons stay real buttons.
- No outside libraries, no build step: vanilla ES modules, about 1,100 lines.

## Files

```
index.html        page, layout, front panel and keypad, share tags
favicon.svg       the icon
src/main.js       power, reset, keys, buttons, print export
src/screen.js     80x25 text mode and renderer
src/font.js       9x16 cell builder, box lines and shades
src/glyphs.js     the 5x7 letter designs
src/art.js        logo and low-power badge
src/post.js       power-on self test
src/boot.js       summary, PCI listing, boot order, password at boot
src/setup.js      CMOS Setup Utility
src/cmos.js       settings, defaults, checksum, clock
src/machine.js    run generations, waits, key input
src/sound.js      speaker, drive, spindle and fan
media/            screenshots, GIFs, share card, icon
vendor/cellframe/ the TUI kit that draws the front panel and keypad
```

## Names and marks

Every name on screen is made up: *Allied Megabits*, *MEGABIOS*, the *Pentode
III*, the drive models, the PCI vendor IDs. The red half-sun and the
*low watt* badge are our own marks. This is a tribute to how those screens
looked and felt, not a copy of any company's firmware or logos.
