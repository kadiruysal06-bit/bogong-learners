// Automatic tests for the Reading section. Run:  node --test tests/reading.test.mjs
// No packages needed. They read the data and helpers straight out of index.html and record.html.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b); assert.ok(i >= 0 && j > i, 'markers ' + a); return s.slice(i, j); };
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(between(html, '/*RD-DATA-START*/', '/*RD-DATA-END*/') + between(html, '/*RD-PICS-START*/', '/*RD-PICS-END*/') + between(html, 'const RD_FONT={', '/* Draw a string as an inline SVG') +
  ';this.R={RD_GRAPHEMES,RD_G,RD_WORDS,RD_WORD,RD_TRICKY,RD_BOOKS,RD_FONT,RD_PICS,RD_PIC_FROM_LETTER,RD_PIC_WORDS,RD_CLAP,RD_SAME,rdText,rdWordStep,rdTaught,rdSameSound,rdPickWord,rdPicDistractors,rdSoundDistractors,rdTileDistractors,rdPosBag,rdBookStep,rdBookTokens,rdTrickyTaught,RD_SCENES,rdLooksAlike};', ctx);
const R = ctx.R;
const plain = (x) => JSON.parse(JSON.stringify(x)); // values from the sandbox, as ordinary arrays
// a seeded random number generator so the tests always run the same way
const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const STEPS = [...Array(13).keys()].map(i => i + 1);

test('steps follow the 13-set order (s a t p i n / m d g o c f / ...)', () => {
  const sets = { 1: 'stapni', 2: 'mdgocf', 3: 'keru', 4: 'bhl', 5: 'jwv', 6: 'yz', 7: 'x qu', 8: 'ck th th2 wh', 9: 'll ss ff zz', 10: 'ch sh ng' };
  for (const [st, list] of Object.entries(sets)) {
    const ids = list.includes(' ') ? list.split(' ') : [...list];
    for (const id of ids) assert.equal(R.RD_G[id].step, +st, id);
  }
  assert.equal(R.RD_GRAPHEMES.length, 37);
});

test('every word uses only sounds already taught at its step', () => {
  for (const w of R.RD_WORDS) {
    for (const g of w.g) assert.ok(R.RD_G[g] && R.RD_G[g].step <= w.step, `${w.w}: ${g}`);
    const p = w.g.map(g => 'aeiou'.includes(g) && g.length === 1 ? 'V' : 'C').join('');
    if (/^CC/.test(p) && /CC$/.test(p)) assert.ok(w.step >= 13, w.w + ' CCVCC');
    else if (/^CC/.test(p)) assert.ok(w.step >= 11, w.w + ' CCVC');
    else if (/CC$/.test(p)) assert.ok(w.step >= 12, w.w + ' CVCC');
    assert.ok(!/CCC/.test(p), w.w + ' has three consonants together');
  }
  // and every game only ever picks words that are taught
  const rng = seeded(7);
  for (const step of STEPS) for (const filter of [null, x => x.pic]) {
    const hist = [];
    for (let i = 0; i < 400; i++) { const w = R.rdPickWord(step, hist, filter, rng); if (!w) continue; assert.ok(w.step <= step, `${w.w} at step ${step}`); hist.push(w.w); }
  }
});

test('every sound count matches its carriages (sh is ONE carriage)', () => {
  const digraphs = ['sh', 'ch', 'th', 'wh', 'ng', 'ck', 'll', 'ss', 'ff', 'zz', 'qu'];
  for (const w of R.RD_WORDS) {
    assert.equal(w.g.map(R.rdText).join(''), w.w, w.w + ' spelling');
    // the train draws one carriage per sound (w.g); a two-letter sound is one carriage
    const twoLetter = w.g.filter(g => R.rdText(g).length > 1).length;
    assert.equal(w.g.length + twoLetter, w.w.length, w.w + ' letters');
    for (const g of w.g) if (R.rdText(g).length > 1) assert.ok(digraphs.includes(R.rdText(g)), g);
  }
  assert.deepEqual(plain(R.RD_WORD['ship'].g), ['sh', 'i', 'p']);
  assert.deepEqual(plain(R.RD_WORD['duck'].g), ['d', 'u', 'ck']);
  assert.deepEqual(plain(R.RD_WORD['this'].g), ['th2', 'i', 's']);
  assert.deepEqual(plain(R.RD_WORD['thin'].g), ['th', 'i', 'n']);
  assert.deepEqual(plain(R.RD_WORD['quiz'].g), ['qu', 'i', 'z']);
  // no split digraph letters: s + h written as two sounds would be wrong
  for (const w of R.RD_WORDS) for (let i = 0; i + 1 < w.g.length; i++) {
    const pair = w.g[i] + w.g[i + 1];
    assert.ok(!['sh', 'ch', 'th', 'wh', 'ck', 'qu'].includes(pair), `${w.w}: ${w.g[i]}+${w.g[i + 1]} should be one sound`);
  }
});

test('picture choices: three different answers, wrong ones change one sound where possible', () => {
  const rng = seeded(11);
  let oneSound = 0, total = 0;
  for (const step of STEPS) for (const w of R.RD_WORDS.filter(x => x.pic && x.step <= step)) {
    const d = R.rdPicDistractors(w, step, rng);
    assert.equal(d.length, 2, w.w);
    const names = [w.w, ...d.map(x => x.w)];
    assert.equal(new Set(names).size, 3, names.join(','));
    for (const x of d) assert.ok(x.pic, x.w + ' has a picture');
    total++; if (d.some(x => x.g.length === w.g.length && x.g.filter((g, i) => g !== w.g[i]).length === 1)) oneSound++;
  }
  assert.ok(oneSound / total > 0.6, `only ${oneSound}/${total} had a one-sound change`);
});

test('sound choices: three different letters, never two that make the same sound', () => {
  const rng = seeded(3);
  for (const step of STEPS) for (const id of R.rdTaught(step)) for (let k = 0; k < 20; k++) {
    const d = R.rdSoundDistractors(id, step, 2, rng);
    assert.equal(d.length, 2, id + ' step ' + step);
    const all = [id, ...d];
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
      assert.ok(!R.rdSameSound(all[i], all[j]), all.join(','));
      assert.notEqual(R.rdText(all[i]), R.rdText(all[j]), all.join(','));
    }
    for (const g of d) assert.ok(R.RD_G[g].step <= step, g + ' not taught yet');
  }
});

test('word builder: extra tiles are taught and never sound like a letter in the word', () => {
  const rng = seeded(5);
  for (const step of STEPS) for (const w of R.RD_WORDS.filter(x => x.pic && x.step <= step)) {
    const d = R.rdTileDistractors(w, step, rng);
    assert.equal(d.length, 2); assert.notEqual(d[0], d[1]);
    for (const g of d) { assert.ok(R.RD_G[g].step <= step); assert.ok(!w.g.some(x => R.rdSameSound(x, g)), `${w.w}: ${g}`); }
  }
});

test('correct answer position is evenly spread, with no long runs', () => {
  const next = R.rdPosBag(3, seeded(99)); const n = 6000; const count = [0, 0, 0]; let run = 1, maxRun = 1, last = -1;
  for (let i = 0; i < n; i++) { const p = next(); count[p]++; run = p === last ? run + 1 : 1; maxRun = Math.max(maxRun, run); last = p; }
  for (const c of count) assert.ok(Math.abs(c / n - 1 / 3) < 0.01, count.join(','));
  assert.ok(maxRun <= 4, 'run of ' + maxRun);
});

test('the last 4 words are not repeated', () => {
  const rng = seeded(21);
  for (const step of STEPS) { const hist = [];
    for (let i = 0; i < 200; i++) { const w = R.rdPickWord(step, hist, x => x.pic, rng); assert.ok(!hist.slice(-4).includes(w.w) || R.RD_WORDS.filter(x => x.pic && x.step <= step).length <= 4, `${w.w} repeated at step ${step}`); hist.push(w.w); } }
});

test('every step has enough words and pictures', () => {
  for (const step of STEPS) {
    assert.ok(R.RD_WORDS.filter(x => x.step <= step).length >= 15, 'words at step ' + step);
    assert.ok(R.RD_WORDS.filter(x => x.pic && x.step <= step).length >= 4, 'pictures at step ' + step);
  }
});

test('every picture word has an original drawing', () => {
  for (const w of R.RD_PIC_WORDS) assert.ok(R.RD_PICS[w] || R.RD_PIC_FROM_LETTER[w], w);
  for (const w of R.RD_WORDS.filter(x => x.pic)) assert.ok(R.RD_PIC_WORDS.includes(w.w));
  for (const w of Object.keys(R.RD_CLAP)) assert.ok(R.RD_CLAP[w].length >= 1 && R.RD_CLAP[w].length <= 4, w);
  assert.ok(Object.values(R.RD_CLAP).some(s => s.length === 4), 'a 4-beat word');
});

test('tricky words: 2 per step for steps 1-7, hearts inside the word', () => {
  const want = ['the', 'I', 'to', 'is', 'was', 'said', 'he', 'she', 'we', 'my', 'you', 'are', 'go', 'no'];
  assert.deepEqual(plain(R.RD_TRICKY.map(t => t.w).sort()), want.sort());
  for (let s = 1; s <= 7; s++) assert.equal(R.RD_TRICKY.filter(t => t.step === s).length, 2, 'step ' + s);
  for (const t of R.RD_TRICKY) for (const h of t.heart) assert.ok(h >= 0 && h < t.w.length, t.w);
});

test('little books use only words already taught', () => {
  for (const b of R.RD_BOOKS) {
    const need = R.rdBookStep(b);
    assert.ok(need <= 13, `${b.title} has a word that is never taught`);
    assert.equal(b.pages.length, 4);
    for (const p of b.pages) { assert.ok(p.text.split(/[.!?]/).filter(x => x.trim()).length <= (need < 2 ? 1 : 2), 'too many sentences: ' + p.text);
      for (const ch of p.text + b.title) assert.ok(R.RD_FONT[ch], `no letter shape for "${ch}" in ${p.text}`); }
    const titleStep = R.rdBookStep({ pages: [{ text: b.title }] });
    assert.ok(titleStep <= need, b.title + ' title');
  }
  assert.deepEqual(plain(R.RD_BOOKS.map(R.rdBookStep)), [1, 1, 2, 2, 3, 4, 4, 5, 6, 7, 8, 9, 10, 10, 11, 12, 13]);
});

test('nothing falls back to the computer voice: a missing sound or word stays silent and still finishes', async () => {
  const src = html.slice(html.indexOf('function playSound('), html.indexOf('function speak('));
  const spoken = [];
  const c = { soundOn: true, _cache: {}, EMBED: {}, AUDIO: {}, AUDIO_BASE: 'audio/', Promise, setTimeout, isFinite,
    Audio: function () { this.play = () => Promise.reject(new Error('missing')); }, speak: t => spoken.push(t),
    fallbackText: k => k.startsWith('word_') ? k.slice(5) : '', rdMissing: () => {} };
  vm.createContext(c); vm.runInContext(src + ';this.playSound=playSound;', c);
  for (const g of R.RD_GRAPHEMES) assert.equal(await c.playSound('snd_' + g.id), false);
  assert.deepEqual(spoken, []);
  assert.equal(await c.playSound('word_cat', 'cat'), false);
  assert.deepEqual(spoken, []);   // since Jan 2027 the device voice is off for good
});

test('record.html: trims silence, writes a WAV, and reads back only sound keys', () => {
  const rec = fs.readFileSync(path.join(root, 'record.html'), 'utf8');
  const c = { btoa: s => Buffer.from(s, 'binary').toString('base64'), Float32Array, Uint8Array, ArrayBuffer, DataView, Math, JSON, Object, String };
  vm.createContext(c);
  vm.runInContext(between(rec, '/*PURE-START*/', '/*PURE-END*/') + ';this.P={trimSilence,encodeWav,normalize,resample,readSoundsFile,soundsFile,toBase64};', c);
  const rate = 22050, x = new Float32Array(rate * 2);
  for (let i = Math.round(rate * 0.8); i < Math.round(rate * 1.1); i++) x[i] = 0.5 * Math.sin(i / 5);
  for (let i = 0; i < x.length; i++) x[i] += (i % 7 - 3) * 0.0004; // a little room noise
  const t = c.P.trimSilence(x, rate);
  const sec = t.length / rate;
  assert.ok(sec > 0.3 && sec < 0.5, 'trimmed to ' + sec.toFixed(2) + ' s');
  const wav = c.P.encodeWav(t, rate);
  assert.equal(Buffer.from(wav.slice(0, 4)).toString(), 'RIFF');
  assert.equal(Buffer.from(wav.slice(8, 12)).toString(), 'WAVE');
  assert.equal(wav.length, 44 + t.length * 2);
  const file = c.P.soundsFile({ snd_s: 'data:audio/wav;base64,AAAA', bad_key: 'data:audio/wav;base64,AAAA', snd_t: 'javascript:alert(1)' });
  assert.deepEqual(plain(Object.keys(c.P.readSoundsFile(file))), ['snd_s']);
  // every sound in the game is in the recorder list
  const lists = JSON.parse(rec.match(/const LISTS=(\{.*?\});/s)[1]);
  assert.deepEqual(lists.sounds.map(s => s.key).sort(), plain(R.RD_GRAPHEMES.map(g => 'snd_' + g.id)).sort());
});

test('no words with the long Australian "a" (bath, plant ...): a short-a reader cannot sound them out', () => {
  const longA = ['bath','path','fast','last','past','mask','ask','task','plant','grass','glass','class','pass','raft','calf','half','staff','branch','grasp','clasp'];
  const rec = fs.readFileSync(path.join(root, 'record.html'), 'utf8');
  for (const w of longA) { assert.ok(!R.RD_WORD[w], w); assert.ok(!rec.includes('"word_' + w + '"'), w + ' in record.html'); }
});

test('pictures that look alike are never offered together', () => {
  const rng = seeded(11);
  for (const w of R.RD_WORDS.filter(x => x.pic)) for (let i = 0; i < 60; i++) {
    const d = R.rdPicDistractors(w, w.step, rng); assert.equal(d.length, 2, w.w);
    for (const [a, b] of [[w, d[0]], [w, d[1]], [d[0], d[1]]]) assert.ok(!R.rdLooksAlike(a.w, b.w), `${a.w} / ${b.w}`);
  }
});

test('the end-of-round screen has no fixed id (several games keep one in the page at once)', () => {
  assert.ok(!html.includes('id="rdDone"'));
});

test('a step opens after four good rounds in two different games', () => {
  const src = html.slice(html.indexOf('const RD_PROG_KEY'), html.indexOf('function rdSetStep('));
  const add = new Function(src + ';return rdProgAdd')();
  let p = null, up;
  const play = (step, game, slips) => { ({ prog: p, up } = add(p, step, game, slips)); return up; };
  for (let i = 0; i < 6; i++) assert.equal(play(1, 'hunt', 0), false, 'one game alone is not enough');
  assert.equal(play(1, 'build', 3), false, 'a hard round does not count');
  assert.equal(play(1, 'clap', 0), false);
  assert.equal(play(1, 'build', 1), true);
  p = null; assert.equal(play(3, 'hunt', 0), false); assert.equal(play(3, 'read', 0), false); assert.equal(play(3, 'hunt', 0), false); assert.equal(play(3, 'read', 0), true);
  assert.equal(play(4, 'read', 0), false, 'a new step starts from zero');
  p = null; for (let i = 0; i < 4; i++) { play(13, 'hunt', 0); play(13, 'read', 0); } assert.equal(up, false, 'there is no step 14');
});

test('the picture prompts and the books tell the same stories', () => {
  const src = fs.readFileSync(path.join(root, 'art/books.py'), 'utf8');
  for (const b of R.RD_BOOKS) if (!['pip', 'bus', 'fish'].includes(b.id)) for (const p of b.pages) assert.ok(src.includes(`('${p.text}',`), b.id + ': ' + p.text);
});
