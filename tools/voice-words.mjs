// Reads, straight from the game code, every word the Reading games can say and the single sounds.
// Used by tools/make-voices.mjs and by the tests, so the lists never have to be typed by hand.
import fs from 'node:fs';
import vm from 'node:vm';

const between = (s, a, b) => {
  const i = s.indexOf(a), j = s.indexOf(b, i + 1);
  if (i < 0 || j < 0) throw new Error('Marker not found: ' + a);
  return s.slice(i, j);
};

// Turn a word into its key: word_<lowercase letters only> ("I" -> word_i, "yo-yo" -> word_yoyo)
export const wordKey = (w) => 'word_' + String(w).toLowerCase().replace(/[^a-z]/g, '');

// Sounds that are the same as another one. Only the first of each set is generated; the rest are copies.
export const TWINS = { c: ['k', 'ck'], s: ['ss'], l: ['ll'], f: ['ff'], z: ['zz'], w: ['wh'] };
export const TWIN_OF = Object.fromEntries(Object.entries(TWINS).flatMap(([a, list]) => list.map(b => [b, a])));

export function readGame(indexPath, recordPath) {
  const html = fs.readFileSync(indexPath, 'utf8');
  const ctx = {};
  vm.createContext(ctx);
  const cue = html.match(/const RD_CUE=\{[\s\S]*?\};\s*const RD_CUE_END=\{[\s\S]*?\};/);
  if (!cue) throw new Error('RD_CUE / RD_CUE_END not found in ' + indexPath);
  vm.runInContext(between(html, '/*RD-DATA-START*/', '/*RD-DATA-END*/') + cue[0] +
    ';this.R={RD_WORDS,RD_TRICKY,RD_BOOKS,RD_CLAP,RD_GRAPHEMES,RD_CUE,RD_CUE_END};', ctx);
  const R = JSON.parse(JSON.stringify(ctx.R));
  // The recording list (examples and "how to say it") lives in record.html
  let lists = { sounds: [], words: [] };
  if (recordPath && fs.existsSync(recordPath)) {
    const rec = fs.readFileSync(recordPath, 'utf8');
    const m = rec.match(/const LISTS=(\{[\s\S]*?\});\n/);
    if (m) lists = JSON.parse(m[1]);
  }
  return { html, R, lists };
}

// Every word the Reading games can say, with where it comes from.
// say = the text given to the voice (usually the word itself).
export function collectWords(game) {
  const { R, lists } = game;
  const out = new Map();
  const add = (w, from, extra = {}) => {
    const key = wordKey(w);
    if (key === 'word_') return;
    const cur = out.get(key);
    if (cur) { if (!cur.from.includes(from)) cur.from.push(from); return; }
    out.set(key, { key, text: String(w), from: [from], ...extra });
  };
  for (const w of lists.words || []) add(w.text, 'LISTS.words');
  for (const w of R.RD_WORDS) add(w.w, 'RD_WORDS');
  for (const t of R.RD_TRICKY) add(t.w, 'RD_TRICKY');
  for (const v of Object.values(R.RD_CUE)) add(v, 'RD_CUE');
  for (const v of Object.values(R.RD_CUE_END)) add(v, 'RD_CUE_END');
  for (const k of Object.keys(R.RD_CLAP)) add(k, 'RD_CLAP');
  for (const b of R.RD_BOOKS) for (const p of b.pages) for (const tok of p.text.split(/\s+/)) {
    const bare = tok.replace(/[^A-Za-z']/g, '');
    if (bare) add(bare, 'RD_BOOKS');
  }
  const SPECIAL = {
    // Words a voice can easily say wrongly, and words that always need a person to listen.
    word_a: { say: 'a', ipa: 'ə', check: ['a', 'uh', 'ah', 'er'], listen: 'Said as "uh", as in "a cat".' },
    word_i: { say: 'I', check: ['i', 'eye', 'aye'], listen: 'The word "I" (me), not a letter.' },
    word_the: { say: 'the', ipa: 'ðə', check: ['the', 'thuh'], listen: 'Said "thuh", as in "the cat".' },
    word_was: { listen: 'Said "woz".' },
    word_said: { listen: 'Said "sed".' },
    word_josh: { say: 'Josh' }, word_pip: { say: 'Pip' }, word_mum: { say: 'Mum' },
    word_yoyo: { say: 'yo-yo', check: ['yoyo', 'yo-yo'] },
  };
  for (const [k, v] of Object.entries(SPECIAL)) if (out.has(k)) Object.assign(out.get(k), v);
  for (const w of out.values()) {
    if (!w.say) w.say = w.text === w.text.toUpperCase() && w.text.length > 1 ? w.text.toLowerCase() : w.text;
    if (!w.check) w.check = [w.text.toLowerCase().replace(/[^a-z]/g, '')];
  }
  return [...out.values()];
}

// The 30 sounds to make (twins left out), with example word and how to say them.
export function collectSounds(game) {
  const { R, lists } = game;
  const info = Object.fromEntries((lists.sounds || []).map(s => [s.key, s]));
  return R.RD_GRAPHEMES.filter(g => !TWIN_OF[g.id]).map(g => {
    const i = info['snd_' + g.id] || {};
    return { id: g.id, key: 'snd_' + g.id, text: i.text || g.id.replace(/2$/, ''), ex: i.ex || '', tip: i.tip || '', step: g.step,
      twins: (TWINS[g.id] || []).map(t => 'snd_' + t) };
  });
}

// Keys the game knows: snd_<id> for all 37 sounds and word_<w> for every word it can say.
export function gameKeys(game) {
  return new Set([...game.R.RD_GRAPHEMES.map(g => 'snd_' + g.id), ...collectWords(game).map(w => w.key)]);
}
