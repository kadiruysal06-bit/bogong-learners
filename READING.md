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

# Voices (branch `voices`)

Audio is made **once** by a script and embedded. The game never calls an API while a child plays.

## Status (25 Dec 2026)
- The tools, `review.html` and the tests are ready and were tested end to end with **fake** sounds (`--fake`).
- **No real audio has been made yet**: the cloud session that built this had no Google key. So nothing is
  embedded yet: every word still uses the device voice and every single sound is still missing.

## Files
- `tools/make-voices.mjs`: makes everything. `tools/voice-words.mjs` reads the words and sounds from the game code
  (339 words: `RD_WORDS`, tricky words, book words, `RD_CUE`, `RD_CUE_END`, Clap It words; 30 letter sounds, the other
  7 are copies: c = k = ck, s = ss, l = ll, f = ff, z = zz, w = wh). `tools/voice-audio.mjs`: trim, level, cut, MP3.
- `review.html`: the listening page (Turkish). The script puts the sounds inside it. Choices are kept in the browser;
  "Bitti, dosyayı kaydet" saves `reading-sounds.json` with only the chosen letter sounds (copied to their twins)
  and the words not marked "Kötü". Words marked Kötü are listed under `"bad"` and `embed-sounds.mjs` removes them.
- `record.html` now keeps that `"bad"` list when it opens and saves a file, so: review.html → record.html
  ("Open file", record only the gaps, "Save file") → `node tools/embed-sounds.mjs reading-sounds.json`.

## Voice and models
- Words: `--voice auto` uses **Google Cloud Text-to-Speech, en-AU Chirp3-HD female** (Aoede first) when the key's
  Google project has "Cloud Text-to-Speech API" turned on. Otherwise **Gemini TTS** (`gemini-3.8-flash-tts`,
  voice Leda) with a "warm Australian teacher" style. Gemini TTS has no en-AU setting, so the accent is not
  guaranteed there. Override with `--voice cloud:<name>` or `--voice gemini:<name>`, or `TTS_MODEL` in `.env`.
- Check: every word is transcribed back with a Gemini Flash model (picked from the key's model list, or
  `TRANSCRIBE_MODEL`). A mismatch is made again up to 3 times, then flagged for a person. Homophones count as right.
  "a", "I", "the", "was" and "said" are always shown first in review.html with how they should sound.
- Letter sounds: up to 4 candidates each. A = Cloud TTS voice reading IPA (SSML phoneme, Neural2), B = Gemini TTS told
  to say the pure sound, C = cut from the example word, D = cut from a stretched word ("Ssssun") or a second word.
  Obviously bad ones are dropped by measurement (t p k longer than 0.25 s or with a voiced tail, and so on).
  **Nobody has listened to them. None is approved by default and none is embedded.**

## How to run
Needs Node 18+, ffmpeg, and `GEMINI_API_KEY` in the environment or in a `.env` file here (git-ignored).
1. `node tools/make-voices.mjs --trial`: 10 words, then the estimated total. It stops if that is over US$5 (`--budget`).
2. `node tools/make-voices.mjs`: the whole run. Every Google answer is cached in `voices-work/`, so if it stops
   halfway, run it again and it carries on without paying twice. It also stops if real spending passes the budget.
3. It embeds the words that passed into `index.html`, fills `review.html`, and copies the candidates to
   `voices/candidates/` (only if under 15 MB). Details: `voices-work/out/report.json`.
4. `node --test tests/reading.test.mjs tests/voices.test.mjs`, then commit `index.html`, `review.html`, `voices/`.
- Test without a key: `node tools/make-voices.mjs --fake --out voices-work/fake --html /tmp/index.html --review /tmp/review.html`
  (copy index.html and review.html there first), then `node tests/review-jsdom.cjs /tmp/review.html` (needs jsdom).
- Prices in the script are from Google's pricing page on 25 Dec 2026, free allowances ignored; check them before a big run.

## Game changes on this branch
- Sound Hunt: the instruction stays on the device voice, then the cue word ("sun") plays from its recording if there is one.
- Clap It: the whole word plays from its recording if there is one. The syllables stay on the device voice.

## Still on the device voice
- "What sound is at the start of" / "What sound is at the end of" (Sound Hunt), Clap It syllables (air, oh, plane ...).

## Tests
- `tests/voices.test.mjs` (no packages): embedded keys exist in the game, every clip is MP3 of 0.1-2.5 s, no `snd_`
  key embedded, no API key pattern in any file, `index.html` under 4 MB, review.html output rules, record.html and
  embed-sounds with MP3. `VOICES_HTML=... VOICES_REVIEW=...` checks other copies.
- `tests/review-jsdom.cjs` (needs jsdom): plays review.html end to end with fake sounds.

## The easy way on Windows
Double-click `Sesleri-Uret.cmd`: it installs Node and ffmpeg if needed, asks for the key, checks Google, runs the trial,
asks, makes everything and leaves `SONUC-review.html`. That one file holds every clip, so it is all that has to be sent back.
review.html is in English and Turkish (button at the top), because the person who approves the sounds speaks Australian English.

The TTS model allows 100 requests a day (Tier 1), so words are asked for ten at a time and cut apart at the pauses (`splitWords`).
If the day is used up the script stops, says when it opens again, and carries on from the cache next time.

**One key is enough** (AI Studio, `GEMINI_API_KEY`). Words then use an en-AU voice from Gemini's own voice library
(`GET /v1beta/voices?language_code=en-AU`); `GEMINI_VOICE` in `.env` picks another one. Optional `TTS_API_KEY`: a standard Google
Cloud key for Cloud Text-to-Speech (adds IPA candidates); Cloud TTS refuses AI Studio keys with a 401.
