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

## Not tested yet
- Real browsers and touch: layout on the SMART Board, iPad and phones, drag in Word Builder, the train slide.
- Real audio: no sounds are recorded yet, so every single sound is silent (Sound Hunt needs the teacher
  to say the sound until then). record.html has not been tried on a phone.
