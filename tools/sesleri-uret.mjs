#!/usr/bin/env node
// Kadir icin kolay yol: Sesleri-Uret.cmd bunu calistirir. Anahtari sorar, Google'i yoklar, dener, onay alir, hepsini uretir.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENV = path.join(ROOT, '.env'), RESULT = path.join(ROOT, 'SONUC-review.html');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const say = (...a) => console.log(...a);
const ask = async (q) => (await rl.question(q)).trim();
const yes = async (q) => /^(e|y)/i.test(await ask(q + ' (E = evet, H = hayır): '));
const readKey = (name) => { try { return (fs.readFileSync(ENV, 'utf8').match(new RegExp('^\\s*' + name + '\\s*=\\s*["\']?([^"\'\\s]+)', 'm')) || [])[1] || ''; } catch { return ''; } };
// The key saved by an earlier copy of this package (next to this folder), so it does not have to be pasted again
// Clips already made (and paid for) by an earlier copy of this package
function oldClips() {
  const here = path.join(ROOT, 'voices-work'); if (fs.existsSync(path.join(here, 'ledger.json'))) return;
  for (const up of ['..', '../..']) { const base = path.resolve(ROOT, up); let names = []; try { names = fs.readdirSync(base); } catch { continue; }
    for (const n of names.filter(n => /^Little-Learners-Sesler/.test(n))) for (const d of [path.join(base, n, 'voices-work'), path.join(base, n, 'Little-Learners-Sesler', 'voices-work')])
      if (d !== here && fs.existsSync(path.join(d, 'cache', 'gemini-tts')) && fs.existsSync(path.join(d, 'ledger.json'))) { fs.cpSync(d, here, { recursive: true }); say('Daha önce üretilen sesler bulundu, onlar yeniden üretilmeyecek.'); return; } }
}
function oldKey() {
  for (const up of ['..', '../..']) { const base = path.resolve(ROOT, up); let names = []; try { names = fs.readdirSync(base); } catch { continue; }
    for (const n of names.filter(n => /^Little-Learners-Sesler/.test(n))) for (const f of [path.join(base, n, '.env'), path.join(base, n, 'Little-Learners-Sesler', '.env')])
      try { const m = fs.readFileSync(f, 'utf8').match(/^\s*GEMINI_API_KEY\s*=\s*([^"'\s]+)/m); if (m) return m[1]; } catch {} }
  return '';
}
async function get(url, key) {
  try { const r = await fetch(url, { headers: { 'x-goog-api-key': key } }); const t = await r.text(); let m = ''; try { m = JSON.parse(t).error?.message || ''; } catch {} return { ok: r.ok, status: r.status, msg: m.split(key).join('[anahtar]') }; }
  catch (e) { return { ok: false, status: 0, msg: 'İnternete ulaşılamadı' }; }
}
const run = (...a) => spawnSync(process.execPath, [path.join(ROOT, 'tools', 'make-voices.mjs'), ...a], { cwd: ROOT, stdio: 'inherit' }).status;

async function main() {
  say('\nLittle Learners: sesleri üretme\n');
  let key = readKey('GEMINI_API_KEY') || oldKey();
  if (key) say('Kayıtlı anahtar bulundu.');
  for (;;) {
    if (!key) { key = await ask('Google AI Studio anahtarını yapıştır (sağ tıkla) ve Enter\'a bas: '); if (!key) continue; }
    const r = await get('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', key);
    if (r.ok) break;
    say(`\nGoogle bu anahtarı kabul etmedi (${r.status}): ${r.msg}`);
    if (r.status === 0) { if (!await yes('Yeniden deneyeyim mi?')) return; continue; }
    key = '';
  }
  fs.writeFileSync(ENV, `GEMINI_API_KEY=${key}\n`);
  say('Anahtar çalışıyor. Başka anahtar gerekmiyor.');
  oldClips();
  say('\n10 kelimeyle deneme yapılıyor...\n');
  const full = () => { say('\nGoogle\'ın bugünkü sınırı doldu. Yukarıda yazan saatten sonra bu dosyayı yeniden aç, kaldığı yerden devam eder.'); };
  const t = run('--trial'); if (t === 4) return full();
  if (t !== 0) { say('\nDeneme bitmedi. Bu pencerenin ekran görüntüsünü Claude\'a gönder.'); return; }
  if (!await yes('\nYukarıda "Estimated cost" tahmini ücreti gösteriyor. Hepsini üreteyim mi?')) return;
  say('\nBaşlıyor. Yarıda kalırsa bu dosyayı yeniden aç, kaldığı yerden devam eder.\n');
  const r = run(); if (r === 4) return full();
  if (r !== 0) { say('\nYarıda kaldı. Yeniden açarsan kaldığı yerden devam eder. Yine olmazsa ekran görüntüsünü Claude\'a gönder.'); return; }
  fs.copyFileSync(path.join(ROOT, 'review.html'), RESULT);
  say('\nBİTTİ. Claude\'a tek dosya gönder: SONUC-review.html');
  say('Anahtarın bu klasördeki .env dosyasında. O dosyayı kimseye gönderme.');
  if (process.platform === 'win32') spawnSync('explorer', ['/select,' + RESULT]);
}
main().catch(e => say('\nHata: ' + e.message)).finally(() => rl.close());
