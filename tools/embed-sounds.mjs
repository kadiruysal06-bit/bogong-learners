// Put recorded sounds into index.html for good (so every device has them, offline).
// Usage:  node tools/embed-sounds.mjs reading-sounds.json [index.html]
// The file comes from record.html ("Save file") or review.html. Only snd_* and word_* audio is taken.
// Keys listed in "bad" (words marked Kötü in review.html) are taken out of index.html.
import fs from 'node:fs';
const [,, soundsPath, htmlPath='index.html'] = process.argv;
if(!soundsPath){ console.error('Usage: node tools/embed-sounds.mjs reading-sounds.json [index.html]'); process.exit(1); }
const raw = JSON.parse(fs.readFileSync(soundsPath, 'utf8'));
const src = raw && raw.sounds ? raw.sounds : raw;
const ok = {};
for (const [k, v] of Object.entries(src || {})) {
  if (/^(snd|word)_[a-z0-9]+$/.test(k) && typeof v === 'string' && /^data:audio\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/.test(v)) ok[k] = v;
}
let html = fs.readFileSync(htmlPath, 'utf8');
const re = /\/\*RS-START\*\/const READING_SOUNDS=([\s\S]*?);\/\*RS-END\*\//;
const m = html.match(re);
if (!m) { console.error('Marker /*RS-START*/ not found in ' + htmlPath); process.exit(1); }
const current = JSON.parse(m[1] === '{}' ? '{}' : m[1]);
const merged = Object.assign(current, ok);
const bad = Array.isArray(raw && raw.bad) ? raw.bad.filter(k => typeof k === 'string' && !ok[k]) : [];
for (const k of bad) delete merged[k];
html = html.replace(re, '/*RS-START*/const READING_SOUNDS=' + JSON.stringify(merged) + ';/*RS-END*/');
fs.writeFileSync(htmlPath, html);
console.log(`Embedded ${Object.keys(ok).length} recordings${bad.length ? `, removed ${bad.length} marked bad` : ''} (${Object.keys(merged).length} in total). ${htmlPath} is now ${(Buffer.byteLength(html)/1024/1024).toFixed(2)} MB.`);
