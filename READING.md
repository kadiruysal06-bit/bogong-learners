# Reading section (branch `reading`)

Everything is inside `index.html` (single file, works offline). Search for `Reading:` in the script.

- **Data** (`/*RD-DATA-START*/ … /*RD-DATA-END*/`): 37 sounds in 13 steps, ~300 words written as
  sounds (`sh-i-p`), tricky words, the 3 Little Books, Clap It syllables, and the pure helpers the games use.
  A word's step is worked out from its sounds (and CCVC / CVCC / CCVCC from its shape).
- **Pictures** (`/*RD-PICS-START*/ … /*RD-PICS-END*/`): original SVG drawings; fox and nest reuse the
  existing alphabet photos. Only words in `RD_PIC_WORDS` get a picture; others are Sound Train only.
- **Letters**: own stroke font `RD_FONT` (single-storey a and g on every device).
- **Sounds**: `playSound()` now returns a promise. Keys `snd_*` never fall back to the computer voice.
  Recordings: `record.html` → `reading-sounds.json` → teacher screen "Add sounds file" (kept on that
  device), or for good: `node tools/embed-sounds.mjs reading-sounds.json`.
- **Teacher screen**: Reading → hold 🍎 for 3 seconds. Only the chosen step is remembered
  (localStorage `ll_reading_step`); added sounds are kept in IndexedDB on that device.

## Tests
- `node --test tests/reading.test.mjs` (no packages needed)
- `node tests/smoke-jsdom.cjs` (needs `npm install jsdom`): plays 5 rounds of every game at steps 1, 4, 8, 10, 13.

## Tested in Chrome
- Every game played to the end at steps 1, 4, 10 and 13, with and without a sounds file.
- Layout at 1920x1080, 1024x768, 768x1024, 390x664 and 844x390.
- record.html with a simulated microphone: record, save, then load the file in the game.

## Not tested yet
- Real devices: SMART Board, iPad and phones (touch, Safari audio, a real microphone).
- Real audio: no sounds are recorded yet, so single sounds are silent. Until they are, Sound Hunt says
  whole words instead ("What sound is at the start of ... sun").

## Word rules
- No words with the long Australian "a" (bath, path, fast, mask, plant). A child sounding out a short a gets the wrong word.
- Pictures that look alike (cup/mug, hat/cap, pot/pan) are never offered together; see RD_LOOKALIKE.
