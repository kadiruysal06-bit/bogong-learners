#!/usr/bin/env node
// Little Learners: makes four opening songs (30 seconds each) with Google Lyria. node tools/muzik-uret.mjs   Finished songs are kept, a second run only makes what is missing.
// The key is read from .env in the older Little-Learners-Sesler folder and is sent only to Google. It is never printed.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), GL = process.env.GL_BASE || 'https://generativelanguage.googleapis.com/v1beta', MODEL = 'lyria-3-clip-preview', PRICE = .04;
const say = (...a) => console.log(...a), sleep = ms => new Promise(r => setTimeout(r, ms));
function findKey() { if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim(); const dirs = [ROOT];
  for (const up of ['..', '../..']) { const b = path.resolve(ROOT, up); let n = []; try { n = fs.readdirSync(b); } catch {} for (const d of n.filter(x => /^Little-Learners-/.test(x))) dirs.push(path.join(b, d), path.join(b, d, 'Little-Learners-Sesler')); }
  for (const d of dirs) try { const m = fs.readFileSync(path.join(d, '.env'), 'utf8').match(/^\s*GEMINI_API_KEY\s*=\s*["']?([^"'\s]+)/m); if (m) return m[1]; } catch {} return ''; }
const WORDS = 'Lyrics:\n[Verse]\nHello, hello, come and play!\nLittle Learners, every day!\nA, B, C and one, two, three,\nSing and clap along with me!\n[Chorus]\nLa la la, hooray, hooray!\nLittle Learners, time to play!';
const BASE = 'A 30-second opening song for a learning game for five-year-old children. Original melody, major key, easy to sing, sunny and playful, clean and gentle mix, nothing loud or sudden. It starts at once with music and has a clear, happy ending. ';
const SONGS = [
  ['1-cocuk-korosu', BASE + 'A small group of happy young children sing together, with clear words. Ukulele, glockenspiel, hand claps and light drums, 116 BPM. Joyful children giggling and laughing at the beginning and at the end.\n\n' + WORDS],
  ['2-ogretmen-ve-cocuklar', BASE + 'A warm, friendly female singer leads and children answer her in chorus. Acoustic guitar, xylophone, tambourine and whistling, 108 BPM. Children laughing softly between the lines and cheering at the end.\n\n' + WORDS],
  ['3-neseli-bando', BASE + 'A cheerful toy marching band: piccolo, tuba, toy piano, snare drum and glockenspiel, 122 BPM. Children sing the words and shout hooray, with giggles in the background.\n\n' + WORDS],
  ['4-sozsuz-gulusmeli', BASE + 'No singing and no words: a bouncy tune on glockenspiel, pizzicato strings, ukulele and whistling, 112 BPM, with playful children giggling and laughing in the background from time to time.']];
const KEY = findKey(); if (!KEY) { say('Google anahtarı bulunamadı. Bu klasör "Little-Learners-Sesler" klasörünün yanında durmalı.'); process.exit(1); }
async function make(text) { for (let n = 1; ; n++) { let r, t;
    try { r = await fetch(`${GL}/models/${MODEL}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text }] }] }), signal: AbortSignal.timeout(240000) }); t = await r.text(); }
    catch { if (n < 2) { say('  (cevap gelmedi, bir kez daha deneniyor)'); await sleep(3000); continue; } throw new Error('İnternetten cevap gelmedi'); }
    if (r.ok) { const j = JSON.parse(t), c = j.candidates?.[0], a = (c?.content?.parts || []).find(p => p.inlineData?.data); if (a) return a.inlineData; throw new Error('Cevapta müzik yok' + (c?.finishReason ? ` (${c.finishReason})` : '') + (j.promptFeedback?.blockReason ? ` (${j.promptFeedback.blockReason})` : '')); }
    if (r.status === 429 && /per[\s_-]*day/i.test(t)) throw Object.assign(new Error('Google günlük istek hakkı doldu, yarın yeniden dene'), { stop: 1 });
    if ((r.status === 429 || r.status >= 500) && n < 5) { const d = t.match(/"retryDelay":\s*"([\d.]+)s"/), ms = Math.min(120000, d ? +d[1] * 1000 + 500 : 4000 * n); say(`  (Google meşgul, ${Math.round(ms / 1000)} sn bekleniyor)`); await sleep(ms); continue; }
    throw Object.assign(new Error(`Google ${r.status}: ` + t.split(KEY).join('[anahtar]').slice(0, 400)), { stop: r.status === 401 || r.status === 403 || r.status === 404 }); } }
let made = 0, log = []; say(`Little Learners giriş müziği: ${SONGS.length} deneme, toplam en çok yaklaşık US$${(SONGS.length * PRICE).toFixed(2)}\n`);
for (const [name, text] of SONGS) { const f = path.join(ROOT, name + '.mp3'); if (fs.existsSync(f)) { say(`✓ ${name} zaten hazır`); continue; }
  say(`♪ ${name} hazırlanıyor (bir dakika sürebilir)...`); try { const a = await make(text); const b = Buffer.from(a.data, 'base64'); fs.writeFileSync(f, b); made++; say(`✓ ${name} hazır (${Math.round(b.length / 1024)} KB)`); log.push(`${name}: ok ${a.mimeType} ${b.length}`); }
  catch (e) { say(`✗ ${name}: ${e.message}`); log.push(`${name}: ${e.message}`); if (e.stop) break; } }
const ok = SONGS.filter(s => fs.existsSync(path.join(ROOT, s[0] + '.mp3'))).length; fs.writeFileSync(path.join(ROOT, 'BITTI.txt'), `${ok}/${SONGS.length}\n${log.join('\n')}\n`);
say(`\n${ok}/${SONGS.length} şarkı hazır. Bu sefer harcanan yaklaşık US$${(made * PRICE).toFixed(2)}.\nŞarkılar bu klasörde, çift tıklayıp dinleyebilirsin.`);
