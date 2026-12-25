// Plays review.html end to end in a simulated browser (needs `npm install jsdom`).
// Run:  node tests/review-jsdom.cjs [path/to/review.html]
// Use it on a review.html that has sounds in it (for example from `node tools/make-voices.mjs --fake`).
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const { JSDOM } = require('jsdom');

const file = process.argv[2] || path.join(__dirname, '..', 'review.html');
const html = fs.readFileSync(file, 'utf8');
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const blobText = (win, blob) => new Promise((ok, no) => { const f = new win.FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsText(blob); });

function open(storage) {
  const plays = [], downloads = [], shared = [];
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://review.local/review.html',
    beforeParse(win) {
      if (storage) for (const [k, v] of Object.entries(storage)) win.localStorage.setItem(k, v);
      // Web Audio stand-in: records what is played
      win.AudioContext = class { constructor() { this.state = 'running'; this.destination = {}; }
        createBuffer() { return {}; }
        decodeAudioData(ab, ok) { const b = { duration: 0.01, bytes: ab.byteLength }; setTimeout(() => ok && ok(b), 1); return Promise.resolve(b); }
        createBufferSource() { const n = { connect() {}, stop() {}, start: () => { if (n.buffer && n.buffer.bytes) plays.push(n.buffer.bytes); setTimeout(() => n.onended && n.onended(), 5); } }; return n; }
        resume() { return Promise.resolve(); } };
      win.URL.createObjectURL = (blob) => { downloads.push(blob); return 'blob:x'; };
      win.HTMLAnchorElement.prototype.click = function () {};
      win.HTMLElement.prototype.scrollIntoView = function () {};
      win.navigator.canShare = () => true;
      win.navigator.share = (d) => { shared.push(d); return Promise.resolve(); };
    } });
  return { dom, win: dom.window, doc: dom.window.document, plays, downloads, shared };
}

(async () => {
  let p = open();
  const { doc, win } = p;
  const R = win.eval('REVIEW');
  assert.ok(R.sounds.length && R.words.length, 'this review.html has no sounds in it; make one with --fake first');
  const cards = doc.querySelectorAll('#listS .card'), rows = doc.querySelectorAll('#listW .row');
  assert.equal(cards.length, R.sounds.length); assert.equal(rows.length, R.words.length);
  console.log(`page opened: ${cards.length} sounds, ${rows.length} words, ${doc.querySelectorAll('#listW .row.flag').length} flagged`);
  // nothing is approved at the start
  assert.equal(doc.querySelectorAll('#listS .card.done').length, 0);
  assert.equal(doc.getElementById('pS').textContent, `0 / ${R.sounds.length}`);
  // flagged words are first
  const flags = [...rows].map(r => r.classList.contains('flag')); assert.deepEqual(flags, [...flags].sort((a, b) => b - a));

  // Sounds: play every candidate of the first card, choose B (or A), say "Hiçbiri olmadı" on the second
  const first = R.sounds.find(s => s.cands.length >= 2) || R.sounds.find(s => s.cands.length);
  let card = doc.querySelector(`.card[data-key="${first.key}"]`);
  for (const b of card.querySelectorAll('.cand .play:not([disabled])')) { b.click(); await wait(40); }
  assert.equal(p.plays.length, first.cands.length, 'every candidate plays');
  const pickLabel = first.cands[first.cands.length > 1 ? 1 : 0].label;
  [...card.querySelectorAll('.cand')].find(c => c.querySelector('.play').textContent.includes(pickLabel)).querySelector('.pick').click();
  card = doc.querySelector(`.card[data-key="${first.key}"]`);
  assert.ok(card.classList.contains('done')); assert.equal(card.querySelector('.pick.on').textContent, 'Seçildi');
  const second = R.sounds.find(s => s.key !== first.key);
  doc.querySelector(`.card[data-key="${second.key}"] .nonebtn`).click();
  assert.ok(doc.querySelector(`.card[data-key="${second.key}"]`).classList.contains('none'));
  assert.equal(doc.getElementById('pS').textContent, `2 / ${R.sounds.length}`);
  console.log(`sounds: played ${first.cands.length} candidates of ${first.key}, chose ${pickLabel}; ${second.key} = none`);

  // Words: open the tab, play one, mark two bad, play the flagged ones in a row and stop
  doc.getElementById('tabW').click();
  assert.ok(!doc.getElementById('secW').classList.contains('hidden'));
  const w0 = R.words[0], w1 = R.words[1], w2 = R.words[R.words.length - 1];
  doc.querySelector(`.row[data-key="${w0.key}"] .play`).click(); await wait(60);
  assert.equal(doc.querySelector(`.row[data-key="${w0.key}"] .heard`).textContent, '✓');
  doc.querySelector(`.row[data-key="${w1.key}"] .badbtn`).click();
  doc.querySelector(`.row[data-key="${w2.key}"] .badbtn`).click();
  assert.ok(doc.querySelector(`.row[data-key="${w1.key}"]`).classList.contains('bad'));
  assert.equal(doc.getElementById('pB').textContent, '2');
  const before = p.plays.length;
  doc.getElementById('playFlag').click(); await wait(900); doc.getElementById('stopAll').click(); await wait(500);
  const played = p.plays.length - before;
  assert.ok(played >= 2, 'play in a row played ' + played);
  assert.ok(!doc.getElementById('playAll').classList.contains('hidden'));
  console.log(`words: played ${played} in a row then stopped; heard ${doc.getElementById('pW').textContent}; 2 marked bad`);

  // Save choices, then the file
  doc.getElementById('saveSel').click();
  assert.match(doc.getElementById('toast').textContent, /kaydedildi/);
  doc.getElementById('finish').click();
  assert.equal(p.downloads.length, 1);
  const out = JSON.parse(await blobText(win, p.downloads[0]));
  assert.equal(out.format, 'little-learners-sounds');
  const snd = Object.keys(out.sounds).filter(k => k.startsWith('snd_')).sort();
  assert.deepEqual(snd, [first.key, ...first.twins].sort(), 'only the chosen sound and its twins');
  assert.equal(out.sounds[first.key], first.cands.find(c => c.label === pickLabel).data);
  const words = Object.keys(out.sounds).filter(k => k.startsWith('word_'));
  assert.equal(words.length, R.words.length - 2); assert.ok(!out.sounds[w1.key] && !out.sounds[w2.key]);
  assert.deepEqual(out.bad.sort(), [w1.key, w2.key].sort());
  assert.match(doc.getElementById('toast').textContent, /reading-sounds\.json kaydedildi/);
  console.log(`file: ${snd.length} letter sound keys (${snd.join(', ')}), ${words.length} words, bad: ${out.bad.join(', ')}`);
  // share button
  assert.ok(!doc.getElementById('share').classList.contains('hidden'));
  doc.getElementById('share').click(); await wait(20);
  assert.equal(p.shared.length, 1); assert.equal(p.shared[0].files[0].name, 'reading-sounds.json');

  // Close and open again: choices are still there
  const store = {}; for (let i = 0; i < win.localStorage.length; i++) { const k = win.localStorage.key(i); store[k] = win.localStorage.getItem(k); }
  p.dom.window.close();
  p = open(store);
  assert.ok(p.doc.querySelector(`.card[data-key="${first.key}"]`).classList.contains('done'));
  assert.ok(p.doc.querySelector(`.row[data-key="${w1.key}"]`).classList.contains('bad'));
  assert.equal(p.doc.getElementById('pS').textContent, `2 / ${R.sounds.length}`);
  console.log('reopened: choices kept');
  // localStorage broken (private mode): the page still works
  const q = open(); Object.defineProperty(q.win, 'localStorage', { get() { throw new Error('blocked'); } });
  q.doc.getElementById('saveSel').click(); assert.ok(q.doc.getElementById('toast').textContent.length > 0);
  console.log('\nreview.html: all checks passed');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
