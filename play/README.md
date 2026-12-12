# First Movement — Browser Prototype

A self-contained, original browser-game slice for the Ren Rhapsody concept. It needs no build step, framework, network asset, account, or downloaded audio.

## Run it

Open `index.html` directly in a modern browser, or serve the repository root:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/play/`.

## Controls

- **Move:** left/right arrow keys or A/D
- **Jump:** Space, W, or Up Arrow
- **Touch:** on-screen left/right and jump buttons
- **Sound:** toggle from the upper-right control
- **Pause / Resume:** the upper-right control; switching away pauses and clears held controls. Resume explicitly to continue.
- **Focus:** Start/Restart focus the game area; Tab reaches ordinary controls. Space activates focused buttons normally.
- **Restart:** available and focused on the ending screen

The jump gets a little extra lift on the beat. A forgiving mid-air jump and rooftop recovery make this a short, no-fail prototype rather than a precision challenge. Collect five light fragments and reach the last stage; the ending records fragments, on-beat jumps, and time. A best on-beat-jump count is stored locally in that browser only.

## October 31 verification / showcase status

Current summary: [First Movement development record](https://ibloud.github.io/ren-rhapsody/#play-submission), updated November 3. PR #13 is merged; optional Quiet Beat remains on `review/quiet-beat`, outside main and not verified live.

The existing one-scene prototype has automated keyboard/touch-emulation and native synthesized-signal checks. [Dated verification, reproducible steps and remaining acceptance gates](../docs/FIRST-MOVEMENT-VERIFICATION-2026-10-31.md) distinguish these from independent playtests and physical iPad Safari acceptance. The latter remain unmet; the prepared Halloween outcome is a clearly labeled development showcase, not an accepted public release or a new deadline.

Optional maintainer regression check, with Playwright and Chromium already installed externally:

```bash
PLAYWRIGHT_MODULE=/path/to/playwright CHROMIUM_PATH=/path/to/chromium node play/tests/browser.cjs
```

Serve the repository first as above. Set `FIRST_MOVEMENT_URL` for another reviewed origin. No runtime dependency or artist audio is added. The test measures a native Web Audio signal; it does not establish human listening quality.

## Scope and provenance

- Original, procedural canvas scenery and locally synthesized tones; no artist recordings, external game assets, third-party libraries, or asset downloads.
- Fan-made concept; not affiliated with, sponsored by, or endorsed by Ren or Epic Games.
- This is an experimental browser prototype, **not** a published Fortnite island or an independently validated playtest. Touch, accessibility, and cross-browser acceptance still need human testing on target devices.

## Break This Build 2027 input experiment

Goal: start, play, recover and finish. **Click-to-move** is optional and off by default: click a direction to latch it, again to stop, then click Jump independently. Pause, restart, leaving the page and switching modes clear movement. **Timing assist**, also off by default, grants the beat boost without rhythm timing. Assisted runs are labeled and do not update the best-run record. Neither option maps voice input.

The ordinary Linux Chromium proxy reaches the five-fragment ending and tests missed-ledge recovery. Physical MouthPad, VOX, iPad Safari and VoiceOver remain blocked/unverified. See the existing [status and evidence tracks](../index.html#hands-free-2027) and [shared test packet](https://github.com/Loptr-Lab/duet-solo-hackathon/blob/review/ren-development-record/docs/PRODUCTION_PLAYTEST.md). The existing browser regression now also covers the optional input path. Quiet Beat remains its own review branch, not part of this release candidate.

## Optional asset resources — 31 October 2026

The [existing training game-development track](https://github.com/Loptr-Lab/training/blob/main/docs/tracks/game-development.md#polyfork-asset-resources--reviewed-31-october-2026)
records the reviewed shortlist and license/provenance exercise. The published track does not alter this prototype's no-external-assets runtime.

For [existing storyboard/tool study #11](https://github.com/ibloud/ren-rhapsody/issues/11),
the candidate props are:
- [Meeting Chair](https://polyfork.dev/asset/meeting-chair-731ce0), ID `meeting-chair-731ce0`.
- [Field Console](https://polyfork.dev/asset/field-console-a92adc), ID `field-console-a92adc`.
- [Meeting Room Display](https://polyfork.dev/asset/meeting-room-display-fddfc3), ID `meeting-room-display-fddfc3`.

The reviewed catalogue lists free low-poly editions. Recheck
[licensing](https://polyfork.dev/licensing) and actual file access before use.
No files were downloaded, imported or approved as final project art by adding
these references. The proposed chair/rescuer composition remains separate from
the implemented rooftop game, and its narrative placement needs Dominique's
review. Preserve the existing three-shot scope, anonymous figure and original
placeholder material; no artist likeness, recording or new story event is
authorized here.

For Halloween, complete the [existing release acceptance](../docs/HALLOWEEN-2026-FIRST-MOVEMENT.md)
first: a complete run, blocker fixes, actual iPad/input observations, independent
completion and an honest release record. Polyfork is optional later production
learning; it is not a reason to convert the current slice to 3D or create another
storyboard assignment.

[Three proposed original blocking diagrams, editable source, text descriptions and current Polyfork licensing/access findings](../assets/storyboard-issue-11/README.md) continue existing issue #11. These are review artifacts, not imported vendor geometry, accepted canon or game integration.
