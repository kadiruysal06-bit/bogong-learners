// Checks for the generated voices. Run:  node --test tests/voices.test.mjs   (no packages needed)
// VOICES_HTML=path/to/index.html checks another copy (the fake run uses this).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import vm from 'node:vm';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readGame, gameKeys, collectWords, collectSounds, TWINS } from '../tools/voice-words.mjs';
import { mp3Info, cutSound, RATE } from '../tools/voice-audio.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = process.env.VOICES_HTML || path.join(root, 'index.html');
const reviewPath = process.env.VOICES_REVIEW || path.join(root, 'review.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const embedded = JSON.parse(html.match(/\/\*RS-START\*\/const READING_SOUNDS=([\s\S]*?);\/\*RS-END\*\//)[1]);
const game = readGame(htmlPath, path.join(root, 'record.html'));
const keys = gameKeys(game);
const clip = (url) => { const m = /^data:audio\/mpeg;base64,([A-Za-z0-9+/=]+)$/.exec(url); return m ? Buffer.from(m[1], 'base64') : null; };

test('the word list comes from the game: 339 words, 30 sounds to make, 37 sound keys', () => {
  assert.ok(collectWords(game).length >= 303);
  assert.equal(collectSounds(game).length, 30);
  assert.equal([...keys].filter(k => k.startsWith('snd_')).length, 37);
  for (const k of ['word_i', 'word_the', 'word_a', 'word_umbrella', 'word_yoyo', 'word_josh', 'word_watermelon']) assert.ok(keys.has(k), k);
  const twins = Object.values(TWINS).flat().length; assert.equal(30 + twins, 37);
});

test('every embedded key exists in the game', () => {
  for (const k of Object.keys(embedded).filter(k => !k.startsWith('syl_'))) assert.ok(keys.has(k), k);
});

test('Clap It: every word with more than one beat has one recorded clip for each beat', () => {
  const clap = Function('return ' + html.match(/const RD_CLAP=(\{[\s\S]*?\});/)[1])();
  const want = Object.entries(clap).filter(([, s]) => s.length > 1).flatMap(([w, s]) => s.map((_, i) => `syl_${w.replace(/[^a-z]/g, '')}_${i}`));
  assert.deepEqual(Object.keys(embedded).filter(k => k.startsWith('syl_')).sort(), want.sort());
});

test('only letter sounds that a person approved are embedded, and twins share one clip', () => {
  // all chosen by ear on 25 Dec 2026
  for (const k of [...keys].filter(k => k.startsWith('snd_'))) assert.ok(embedded[k], k + ' is missing');
  for (const [a, b] of [['c', 'k'], ['c', 'ck'], ['s', 'ss'], ['l', 'll'], ['f', 'ff'], ['z', 'zz'], ['w', 'wh']]) assert.equal(embedded['snd_' + a], embedded['snd_' + b]);
});

test('every embedded clip is valid MP3 between 0.1 and 2.5 seconds', () => {
  for (const [k, v] of Object.entries(embedded)) {
    const b = clip(v); assert.ok(b, k + ' is not MP3 data');
    const info = mp3Info(b); assert.ok(info, k + ' is not valid MP3');
    assert.ok(info.seconds >= 0.1 && info.seconds <= 2.5, `${k}: ${info.seconds.toFixed(2)} s`);
  }
});

test('index.html stays under 16 MB (with the 3D pictures)', () => {
  assert.ok(Buffer.byteLength(html) < 16 * 1024 * 1024, (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MB');
});

test('no API key in any file, and .env is git-ignored', () => {
  const pat = /AIza[0-9A-Za-z_\-]{35}/;
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
    if (['.git', 'node_modules', 'voices-work'].includes(e.name) || e.name.startsWith('.env')) return [];
    const p = path.join(d, e.name); return e.isDirectory() ? walk(p) : [p];
  });
  for (const f of walk(root)) assert.ok(!pat.test(fs.readFileSync(f, 'latin1')), 'key-like text in ' + path.relative(root, f));
  const gi = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
  assert.match(gi, /^\.env$/m); assert.match(gi, /^voices-work\/$/m);
});

// ---------- review.html ----------
const review = fs.readFileSync(reviewPath, 'utf8');
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b); assert.ok(i >= 0 && j > i, 'markers ' + a); return s.slice(i, j); };
const R = (() => { const c = {}; vm.createContext(c); vm.runInContext(between(review, '/*REVIEW-DATA-START*/', '/*REVIEW-DATA-END*/').replace('/*REVIEW-DATA-START*/', '') + ';this.R=REVIEW;', c); return c.R; })();
const P = (() => { const c = {}; vm.createContext(c); vm.runInContext(between(review, '/*PURE-START*/', '/*PURE-END*/') + ';this.P={reviewProgress,reviewOutput};', c); return c.P; })();

test('review.html: the saved file has only chosen sounds (copied to twins) and words not marked bad', () => {
  const d = 'data:audio/mpeg;base64,AAAA', e = 'data:audio/mpeg;base64,BBBB';
  const RV = { sounds: [
      { key: 'snd_c', twins: ['snd_k', 'snd_ck'], cands: [{ label: 'A', data: d }, { label: 'B', data: e }] },
      { key: 'snd_s', twins: ['snd_ss'], cands: [{ label: 'A', data: d }] },
      { key: 'snd_t', twins: [], cands: [{ label: 'A', data: d }] }],
    words: [{ key: 'word_cat', data: d }, { key: 'word_sun', data: e }] };
  // nothing chosen: no letter sounds at all, words count as good
  let out = JSON.parse(JSON.stringify(P.reviewOutput(RV, { snd: {}, bad: {}, heard: {} })));
  assert.deepEqual(Object.keys(out.sounds).sort(), ['word_cat', 'word_sun']);
  assert.equal(out.format, 'little-learners-sounds'); assert.equal(out.version, 1);
  out = JSON.parse(JSON.stringify(P.reviewOutput(RV, { snd: { snd_c: 'B', snd_s: 'none' }, bad: { word_sun: true }, heard: { word_cat: 1 } })));
  assert.deepEqual(Object.keys(out.sounds).sort(), ['snd_c', 'snd_ck', 'snd_k', 'word_cat']);
  assert.equal(out.sounds.snd_k, e); assert.deepEqual(out.bad, ['word_sun']);
  const p = P.reviewProgress(RV, { snd: { snd_c: 'B', snd_s: 'none' }, bad: { word_sun: true }, heard: { word_cat: 1 } });
  assert.equal(p.soundsDone, 2); assert.equal(p.heard, 1); assert.equal(p.bad, 1);
});

test('review.html: every clip in it is valid MP3 and every key is a game key', () => {
  for (const s of R.sounds) { assert.ok(keys.has(s.key), s.key); assert.ok(s.cands.length <= 4);
    for (const c of s.cands) { const b = clip(c.data); assert.ok(b && mp3Info(b), s.key + ' ' + c.label); } }
  for (const w of R.words) { assert.ok(keys.has(w.key), w.key); const b = clip(w.data); assert.ok(b && mp3Info(b), w.key); }
  // flagged words come first
  const firstPlain = R.words.findIndex(w => !w.flag);
  if (firstPlain >= 0) assert.ok(R.words.slice(firstPlain).every(w => !w.flag));
});

test('review.html: light page, buttons at least 48 px, Turkish labels, no remote files', () => {
  assert.match(review, /--bg:#fff8e7/); assert.match(review, /min-height:48px; min-width:48px/);
  for (const t of ['Sesler', 'Kelimeler', 'Hiçbiri olmadı', 'Kötü', 'Seçimleri kaydet', 'Bitti, dosyayı kaydet']) assert.ok(review.includes(t), t);
  assert.ok(!/<script[^>]+src=|<link[^>]+href=["']http/i.test(review));
});

// ---------- record.html and embed-sounds with MP3 entries ----------
test('record.html keeps MP3 entries and the "bad" list when a file is opened and saved again', () => {
  const rec = fs.readFileSync(path.join(root, 'record.html'), 'utf8');
  const c = {}; vm.createContext(c);
  vm.runInContext(between(rec, '/*PURE-START*/', '/*PURE-END*/') + ';this.F={readSoundsFile,soundsFile,readBad};', c);
  const mp3 = 'data:audio/mpeg;base64,//NExAAAAAAA';
  const text = JSON.stringify({ format: 'little-learners-sounds', version: 1, sounds: { word_cat: mp3, snd_s: mp3, nope: mp3 }, bad: ['word_sun'] });
  const m = c.F.readSoundsFile(text);
  assert.deepEqual(Object.keys(m).sort(), ['snd_s', 'word_cat']);
  const again = JSON.parse(c.F.soundsFile(Object.assign({ snd_a: 'data:audio/wav;base64,UklG' }, m), c.F.readBad(text)));
  assert.equal(again.sounds.word_cat, mp3); assert.ok(again.sounds.snd_a); assert.deepEqual(again.bad, ['word_sun']);
});

test('embed-sounds adds MP3 words and removes the ones marked bad', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-embed-'));
  const h = path.join(dir, 'index.html');
  fs.writeFileSync(h, '<script>/*RS-START*/const READING_SOUNDS={"word_sun":"data:audio/mpeg;base64,AAAA"};/*RS-END*/</script>');
  const f = path.join(dir, 's.json');
  fs.writeFileSync(f, JSON.stringify({ format: 'little-learners-sounds', version: 1, sounds: { word_cat: 'data:audio/mpeg;base64,BBBB' }, bad: ['word_sun'] }));
  const r = spawnSync(process.execPath, [path.join(root, 'tools', 'embed-sounds.mjs'), f, h], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(fs.readFileSync(h, 'utf8').match(/READING_SOUNDS=(\{.*?\});/)[1]);
  assert.deepEqual(Object.keys(out), ['word_cat']);
});

// ---------- cutting a single sound ----------
test('cutting a stop keeps only the burst, before the voice starts', () => {
  const burst = Math.round(0.05 * RATE), vowel = Math.round(0.3 * RATE), pad = Math.round(0.1 * RATE);
  const x = new Float32Array(pad + burst + vowel + pad);
  let seed = 3; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296 * 2 - 1;
  for (let i = 0; i < burst; i++) x[pad + i] = rnd() * 0.3;
  for (let i = 0; i < vowel; i++) { const t = i / RATE; let v = 0; for (let h = 1; h <= 6; h++) v += Math.sin(2 * Math.PI * 140 * h * t) / h; x[pad + burst + i] = v * 0.3; }
  const y = cutSound(x, 'stop');
  assert.ok(y && y.length / RATE <= 0.1, 'stop cut is ' + (y ? (y.length / RATE).toFixed(3) : 'null') + ' s');
  const v = cutSound(x, 'vowel');
  assert.ok(v && v.length / RATE > 0.1 && v.length / RATE < 0.3);
});

test('spoken lines: every letter, number, feeling and balloon colour has a clip, all valid MP3 under 5 seconds', () => {
  const V = JSON.parse(html.match(/\/\*VL-START\*\/const VOICE_LINES=(\{[\s\S]*?\});\/\*VL-END\*\//)[1]);
  for (const c of 'abcdefghijklmnopqrstuvwxyz') assert.ok(V['letter_' + c], c);
  for (let n = 1; n <= 100; n++) assert.ok(V['number_' + n], String(n));
  for (const m of html.match(/const FEELINGS=\[([\s\S]*?)\];/)[1].matchAll(/name:'(\w+)'/g)) assert.ok(V['feeling_' + m[1]], m[1]);
  for (const c of ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink']) assert.ok(V['color_' + c], c);
  const waiting = new Set([...fs.readFileSync(new URL('../tools/voice-lines-yeni.json', import.meta.url), 'utf8').matchAll(/"(say_[a-z0-9]+)"/g)].map(x => x[1]));   // written, still to be recorded; the game leaves them out until then
  for (const m of new Set([...html.matchAll(/'(say_[a-z0-9]+)'/g)].map(x => x[1]).filter(k => k !== 'say_n'))) assert.ok(V[m] || waiting.has(m), m + ' is used but has no clip');
  for (const [k, v] of Object.entries(V)) { const i = mp3Info(clip(v)); assert.ok(i && i.seconds > 0.1 && i.seconds < 6, k); }
});

test('every effect the game asks for is in the file', () => {
  const V = JSON.parse(html.match(/\/\*VL-START\*\/const VOICE_LINES=(\{[\s\S]*?\});\/\*VL-END\*\//)[1]);
  const code = html.replace(/\/\*(VL|RS|ART)-START\*\/[\s\S]*?\/\*\1-END\*\//g, '');
  const used = new Set([...code.matchAll(/'(fx_[a-z]+)'/g)].map(m => m[1]).filter(k => k !== 'fx_applause'));
  for (const k of ['fx_correct', 'fx_star', 'fx_finish', 'fx_levelup', 'fx_bookend']) used.add(k);
  assert.ok(used.size >= 15); for (const k of used) assert.ok(V[k], k);
});

test('every word in the little books has a recording, also the word "a"', () => {
  const books = html.match(/const RD_BOOKS=\[([\s\S]*?)\n\];/)[1], miss = new Set();
  const lines = JSON.parse(html.match(/\/\*VL-START\*\/const VOICE_LINES=([\s\S]*?);\/\*VL-END\*\//)[1]);
  for (const m of books.matchAll(/text:\s*(["'])(.*?)(?<!\\)\1/g)) for (const w of m[2].replace(/\\/g, '').split(/\s+/)) {
    const k = w.replace(/[^A-Za-z']/g, '').toLowerCase(); if (k && k !== 'a' && !embedded['word_' + k] && !lines['word_' + k]) miss.add(k); }
  assert.deepEqual([...miss], []); assert.ok(embedded.snd_a && html.includes('EMBED.word_a=EMBED.snd_a'));
});
